import {
  AiConfiguration,
  AiConnectionStatus,
  AiProviderErrorCode,
} from '../types';
import {
  AiProvider,
  AiProviderGenerateRequest,
  AiProviderGenerateResponse,
  assertFreeTierModel,
} from './aiProvider';

interface ServerHealthPayload {
  ok?: boolean;
  hasApiKey?: boolean;
  defaultModel?: string;
}

interface ServerConnectionPayload {
  connected?: boolean;
  hasApiKey?: boolean;
  latencyMs?: number;
  message?: string;
  code?: string;
}

interface ServerGeneratePayload {
  ok?: boolean;
  text?: string;
  durationMs?: number;
  usage?: {
    promptTokens?: number;
    outputTokens?: number;
    totalTokens?: number;
  };
  code?: string;
  message?: string;
}

function toProviderErrorCode(code: unknown): AiProviderErrorCode {
  switch (code) {
    case 'MISSING_API_KEY':
    case 'INVALID_API_KEY':
    case 'RATE_LIMITED':
    case 'QUOTA_EXHAUSTED':
    case 'TIMEOUT':
    case 'MODEL_NOT_FOUND':
    case 'PAID_MODEL_BLOCKED':
    case 'PAUSED':
    case 'NETWORK_ERROR':
      return code;
    default:
      return 'PROVIDER_ERROR';
  }
}

export async function fetchServerAiHealth(): Promise<{
  reachable: boolean;
  hasApiKey: boolean;
}> {
  try {
    const res = await fetch('/api/ai/health');
    if (!res.ok) return { reachable: false, hasApiKey: false };
    const data = (await res.json()) as ServerHealthPayload;
    return {
      reachable: Boolean(data.ok),
      hasApiKey: Boolean(data.hasApiKey),
    };
  } catch {
    return { reachable: false, hasApiKey: false };
  }
}

/**
 * Browser-side adapter that communicates strictly with our server-side /api/ai/* proxy.
 * Never receives, stores, or logs GEMINI_API_KEY.
 */
export class GeminiFreeTierProvider implements AiProvider {
  public readonly id = 'gemini_free' as const;
  public readonly label = 'Google Gemini Free Tier (Server Proxy)';

  public async checkConnection(config: AiConfiguration): Promise<AiConnectionStatus> {
    const modelId = assertFreeTierModel(config.modelId);
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), Math.min(config.timeoutMs, 15_000));

    try {
      const res = await fetch('/api/ai/check-connection', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ model: modelId }),
        signal: controller.signal,
      });

      const payload = (await res.json()) as ServerConnectionPayload;
      return {
        checkedAt: Date.now(),
        connected: Boolean(payload.connected),
        hasApiKey: Boolean(payload.hasApiKey),
        providerKind: 'gemini_free',
        modelId,
        latencyMs: payload.latencyMs,
        message: payload.message ?? 'Connection check completed.',
      };
    } catch (err) {
      const isTimeout = err instanceof Error && err.name === 'AbortError';
      return {
        checkedAt: Date.now(),
        connected: false,
        hasApiKey: false,
        providerKind: 'gemini_free',
        modelId,
        message: isTimeout
          ? 'Connection check timed out reaching local server.'
          : 'Could not reach local AI server endpoint.',
      };
    } finally {
      clearTimeout(timer);
    }
  }

  public async generate(request: AiProviderGenerateRequest): Promise<AiProviderGenerateResponse> {
    const modelId = assertFreeTierModel(request.modelId);
    const started = Date.now();
    const controller = new AbortController();
    const timeoutMs = Math.max(3000, request.timeoutMs);
    const timer = setTimeout(() => controller.abort(), timeoutMs + 1500);

    try {
      const res = await fetch('/api/ai/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: modelId,
          thinkingLevel: request.thinkingLevel,
          timeoutMs,
          systemInstruction: request.systemInstruction,
          prompt: request.prompt,
          jsonMode: Boolean(request.jsonMode),
        }),
        signal: controller.signal,
      });

      const payload = (await res.json()) as ServerGeneratePayload;
      if (!res.ok || !payload.ok) {
        const errorCode =
          res.status === 429
            ? 'QUOTA_EXHAUSTED'
            : toProviderErrorCode(payload.code);
        return {
          ok: false,
          text: '',
          durationMs: Date.now() - started,
          tokenUsage: { promptTokens: 0, outputTokens: 0, totalTokens: 0 },
          errorCode,
          errorMessage: payload.message ?? `Gemini API failed with status ${res.status}.`,
        };
      }

      const usage = payload.usage ?? {};
      const promptTokens = usage.promptTokens ?? 0;
      const outputTokens = usage.outputTokens ?? 0;
      return {
        ok: true,
        text: (payload.text ?? '').trim(),
        durationMs: payload.durationMs ?? Date.now() - started,
        tokenUsage: {
          promptTokens,
          outputTokens,
          totalTokens: usage.totalTokens ?? promptTokens + outputTokens,
        },
      };
    } catch (err) {
      const isTimeout = err instanceof Error && err.name === 'AbortError';
      return {
        ok: false,
        text: '',
        durationMs: Date.now() - started,
        tokenUsage: { promptTokens: 0, outputTokens: 0, totalTokens: 0 },
        errorCode: isTimeout ? 'TIMEOUT' : 'NETWORK_ERROR',
        errorMessage: isTimeout
          ? 'AI request timed out waiting for Gemini Free Tier response.'
          : 'Network error communicating with local AI server endpoint.',
      };
    } finally {
      clearTimeout(timer);
    }
  }
}
