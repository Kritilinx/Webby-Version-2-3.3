import { AiSystemState, FreeGeminiModelId } from '../types';

export const FREE_GEMINI_MODEL_OPTIONS: {
  id: FreeGeminiModelId;
  label: string;
  description: string;
}[] = [
  {
    id: 'gemini-4-hydrogen',
    label: 'Gemini 4 Hydrogen (Free Tier Default)',
    description: 'Primary free-tier model for structured task planning, execution, and manager reviews.',
  },
  {
    id: 'gemini-3.1-flash-lite',
    label: 'Gemini 3.1 Flash Lite (Free Tier Fast)',
    description: 'Lightweight free-tier model optimized for rapid status notes and subtask checklists.',
  },
];

function todayKey(now = Date.now()): string {
  return new Date(now).toISOString().slice(0, 10);
}

const SEED_TS = 1764752000000;

export function createDefaultAiState(now = Date.now()): AiSystemState {
  return {
    schemaVersion: 1,
    config: {
      providerKind: 'gemini_free',
      modelId: 'gemini-4-hydrogen',
      thinkingLevel: 'LOW',
      timeoutMs: 25_000,
      maxRequestsPerDay: 200,
      maxRequestsPerMinute: 10,
      maxRequestsPerEmployeePerDay: 30,
      isPaused: false,
      pauseReason: null,
    },
    connectionStatus: {
      checkedAt: null,
      connected: false,
      hasApiKey: false,
      providerKind: 'gemini_free',
      modelId: 'gemini-4-hydrogen',
      message: 'Click "Check Connection" to verify local server Gemini Free Tier status.',
    },
    usage: {
      totalRequests: 0,
      successfulRequests: 0,
      errorCount: 0,
      rateLimitHits: 0,
      quotaExhaustedHits: 0,
      estimatedPromptTokens: 0,
      estimatedOutputTokens: 0,
      estimatedTotalTokens: 0,
      dailyWindowDate: todayKey(now),
      requestsToday: 0,
      recentRequestTimestamps: [],
      perEmployeeToday: {},
      lastError: null,
      lastRequestAt: null,
    },
    employeeStatuses: {},
    workingMemories: [
      {
        id: 'mem_seed_arjun_1',
        employeeId: 'arjun',
        kind: 'preference',
        content: 'Always list Rp0 tooling assumptions and verification gaps explicitly at the top of feasibility briefs.',
        verified: true,
        createdAt: SEED_TS,
      },
      {
        id: 'mem_seed_noah_1',
        employeeId: 'noah',
        kind: 'correction_lesson',
        content: 'Keep IndexedDB schema upgrades additive on virtual_office_pc_db so Phase 3.1/3.2 stores remain intact.',
        sourceTaskId: 'task_eng_sub_audit_ui',
        verified: true,
        createdAt: SEED_TS,
      },
      {
        id: 'mem_seed_sora_1',
        employeeId: 'sora',
        kind: 'preference',
        content: 'Draft editorial pieces clearly as unpublished drafts pending Owner approval.',
        sourceTaskId: 'task_creative_editorial_draft',
        verified: true,
        createdAt: SEED_TS,
      },
    ],
    companyKnowledge: [
      {
        id: 'know_rp0_policy',
        title: 'Rp0 Zero-Cost Operational Mandate',
        summary:
          'All tools, storage, and AI usage must remain at Rp0 using Google Gemini Free Tier or local browser IndexedDB.',
        divisionId: null,
        verified: true,
        verifiedBy: 'owner_primary',
        updatedAt: SEED_TS,
      },
      {
        id: 'know_owner_gates',
        title: 'Mandatory Owner Product & Publication Approvals',
        summary:
          'Owner must approve every product before content production begins and every written piece prior to publication. Completed status never implies publish permission.',
        divisionId: null,
        verified: true,
        verifiedBy: 'owner_primary',
        updatedAt: SEED_TS,
      },
      {
        id: 'know_unverified_note',
        title: 'Pending Benchmark Hypothesis: Weekend Readership Peak',
        summary:
          'Preliminary hypothesis suggesting weekend release cadence may improve readership; not yet verified by Research.',
        divisionId: 'div_research',
        verified: false,
        verifiedBy: null,
        updatedAt: SEED_TS,
      },
    ],
    executions: [],
    queue: [],
    lastSavedAt: now,
  };
}
