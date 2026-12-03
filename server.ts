import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { GoogleGenAI, ThinkingLevel } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;
const FREE_TIER_MODELS = new Set(['gemini-4-hydrogen', 'gemini-3.1-flash-lite']);
const DEFAULT_MODEL = 'gemini-4-hydrogen';

function resolveThinkingLevel(level: unknown): ThinkingLevel {
  if (level === 'LOW') return ThinkingLevel.LOW;
  if (level === 'MEDIUM') return ThinkingLevel.MEDIUM;
  if (level === 'HIGH') return ThinkingLevel.HIGH;
  return ThinkingLevel.LOW;
}

function getConfiguredApiKey(): string | null {
  const key = process.env.GEMINI_API_KEY?.trim();
  if (!key || key === 'MY_GEMINI_API_KEY') return null;
  return key;
}

function createServerGeminiClient(apiKey: string): GoogleGenAI {
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function classifyGeminiError(err: unknown): {
  status: number;
  code: string;
  message: string;
} {
  const rawMessage = err instanceof Error ? err.message : String(err);
  const lower = rawMessage.toLowerCase();

  if (lower.includes('timeout') || lower.includes('aborted')) {
    return {
      status: 504,
      code: 'TIMEOUT',
      message: 'Gemini request timed out. Try again or increase request timeout.',
    };
  }
  if (lower.includes('resource_exhausted') || lower.includes('429') || lower.includes('quota')) {
    return {
      status: 429,
      code: 'QUOTA_EXHAUSTED',
      message:
        'Google Gemini Free Tier quota or rate limit reached. AI processing is paused to keep costs at Rp0.',
    };
  }
  if (
    lower.includes('api_key_invalid') ||
    lower.includes('permission_denied') ||
    lower.includes('401') ||
    lower.includes('403')
  ) {
    return {
      status: 403,
      code: 'INVALID_API_KEY',
      message:
        'Gemini API key was rejected or lacks permission. Please verify GEMINI_API_KEY in local configuration or Secrets.',
    };
  }
  if (lower.includes('not_found') || lower.includes('404')) {
    return {
      status: 404,
      code: 'MODEL_NOT_FOUND',
      message: 'Selected Gemini model was not found. Switch to gemini-4-hydrogen or gemini-3.1-flash-lite.',
    };
  }

  return {
    status: 502,
    code: 'PROVIDER_ERROR',
    message: 'Gemini API request failed upstream.',
  };
}

async function withTimeout<T>(promise: Promise<T>, timeoutMs: number): Promise<T> {
  const safeTimeout = Math.max(2000, Math.min(60_000, timeoutMs));
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeoutPromise = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error('Request timeout exceeded')), safeTimeout);
  });
  try {
    return await Promise.race([promise, timeoutPromise]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

async function startServer(): Promise<void> {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  // Health & safe configuration metadata (NEVER returns the API key)
  app.get('/api/ai/health', (_req, res) => {
    const hasApiKey = Boolean(getConfiguredApiKey());
    res.json({
      ok: true,
      provider: 'gemini_free',
      hasApiKey,
      supportedFreeModels: Array.from(FREE_TIER_MODELS),
      defaultModel: DEFAULT_MODEL,
    });
  });

  // Connection verification endpoint
  app.post('/api/ai/check-connection', async (req, res) => {
    const apiKey = getConfiguredApiKey();
    const requestedModel = typeof req.body?.model === 'string' ? req.body.model : DEFAULT_MODEL;
    if (!FREE_TIER_MODELS.has(requestedModel)) {
      res.status(400).json({
        connected: false,
        hasApiKey: Boolean(apiKey),
        code: 'PAID_MODEL_BLOCKED',
        message: `Model "${requestedModel}" is not allowed under the Rp0 Free Tier policy.`,
      });
      return;
    }

    if (!apiKey) {
      res.json({
        connected: false,
        hasApiKey: false,
        code: 'MISSING_API_KEY',
        message:
          'GEMINI_API_KEY is not configured in local environment / Secrets. You can use Local Mock Provider for Rp0 offline testing.',
      });
      return;
    }

    try {
      const ai = createServerGeminiClient(apiKey);
      const started = Date.now();
      const response = await withTimeout(
        ai.models.generateContent({
          model: requestedModel,
          contents: 'Reply concisely with OK.',
          config: {
            thinkingConfig: {
              thinkingLevel: ThinkingLevel.LOW,
            },
          },
        }),
        12_000,
      );
      const latencyMs = Date.now() - started;
      res.json({
        connected: Boolean(response.text !== undefined),
        hasApiKey: true,
        modelId: requestedModel,
        latencyMs,
        message: `Connected to Google Gemini Free Tier (${requestedModel}) in ${latencyMs}ms.`,
      });
    } catch (err) {
      const classified = classifyGeminiError(err);
      res.status(classified.status).json({
        connected: false,
        hasApiKey: true,
        code: classified.code,
        message: classified.message,
      });
    }
  });

  // Server-side Gemini execution endpoint (strictly Free-Tier models only)
  app.post('/api/ai/generate', async (req, res) => {
    const apiKey = getConfiguredApiKey();
    if (!apiKey) {
      res.status(503).json({
        ok: false,
        code: 'MISSING_API_KEY',
        message:
          'GEMINI_API_KEY is not configured on the server. Set GEMINI_API_KEY in local .env or switch to Mock Provider.',
      });
      return;
    }

    const model = typeof req.body?.model === 'string' ? req.body.model : DEFAULT_MODEL;
    if (!FREE_TIER_MODELS.has(model)) {
      res.status(400).json({
        ok: false,
        code: 'PAID_MODEL_BLOCKED',
        message: `Model "${model}" is blocked. Only Rp0 Free Tier Gemini models are permitted.`,
      });
      return;
    }

    const systemInstruction =
      typeof req.body?.systemInstruction === 'string' ? req.body.systemInstruction.slice(0, 12_000) : '';
    const prompt = typeof req.body?.prompt === 'string' ? req.body.prompt.slice(0, 24_000) : '';
    if (!prompt.trim()) {
      res.status(400).json({
        ok: false,
        code: 'INVALID_INPUT',
        message: 'Prompt payload is required.',
      });
      return;
    }

    const timeoutMs = typeof req.body?.timeoutMs === 'number' ? req.body.timeoutMs : 25_000;
    const thinkingLevel = resolveThinkingLevel(req.body?.thinkingLevel);
    const jsonMode = req.body?.jsonMode === true;

    try {
      const ai = createServerGeminiClient(apiKey);
      const started = Date.now();
      const response = await withTimeout(
        ai.models.generateContent({
          model,
          contents: prompt,
          config: {
            systemInstruction: systemInstruction || undefined,
            responseMimeType: jsonMode ? 'application/json' : undefined,
            thinkingConfig: {
              thinkingLevel,
            },
          },
        }),
        timeoutMs,
      );

      const text = (response.text ?? '').trim();
      const usage = response.usageMetadata;
      res.json({
        ok: true,
        modelId: model,
        text,
        durationMs: Date.now() - started,
        usage: {
          promptTokens: usage?.promptTokenCount ?? 0,
          outputTokens: usage?.candidatesTokenCount ?? 0,
          totalTokens: usage?.totalTokenCount ?? 0,
        },
      });
    } catch (err) {
      const classified = classifyGeminiError(err);
      res.status(classified.status).json({
        ok: false,
        code: classified.code,
        message: classified.message,
      });
    }
  });

  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    const distNotice = fs.existsSync(path.resolve(__dirname, 'dist')) ? ' (dist present)' : '';
    console.log(`Virtual Office server running at http://localhost:${PORT}${distNotice}`);
  });
}

void startServer();
