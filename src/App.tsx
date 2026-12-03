import { useCallback, useEffect, useMemo, useState } from 'react';
import { LightingMood, OFFICE_ZONES, ZoneId } from './scene/constants/officeData';
import { OfficeScene } from './scene/OfficeScene';
import { OfficeHUD } from './components/OfficeHUD';
import {
  AiStudioTab,
  AiStudioWorkspaceModal,
} from './components/ai/AiStudioWorkspaceModal';
import {
  OrganizationTab,
  OrganizationWorkspaceModal,
} from './components/organization/OrganizationWorkspaceModal';
import {
  OperationsTab,
  OperationsWorkspaceModal,
} from './components/workflow/OperationsWorkspaceModal';
import {
  addCompanyKnowledgeItem,
  addWorkingMemoryItem,
  deleteCompanyKnowledgeItem,
  deleteWorkingMemoryItem,
  executeTaskWithAi,
  processAiQueueBatch,
  runDirectorPlanWithAi,
  runManagerBreakdownWithAi,
  runManagerReviewDraftWithAi,
  toggleVerifyCompanyKnowledge,
} from './ai/logic/aiWorkflowExecutor';
import {
  pauseAiProcessing,
  resumeAiProcessing,
  updateAiConfiguration,
} from './ai/logic/quotaManager';
import { fetchServerAiHealth, GeminiFreeTierProvider } from './ai/providers/geminiProvider';
import { MockAiProvider } from './ai/providers/mockAiProvider';
import {
  hydrateAiStateDurable,
  loadAiStateSync,
  persistAiState,
  resetAiStorage,
} from './ai/storage/aiStorage';
import {
  AiConfiguration,
  AiEmployeeStatus,
  AiExecutionActionType,
  AiSystemState,
  EmployeeWorkingMemoryItem,
} from './ai/types';
import {
  createDivision,
  createEmployee,
  DivisionInput,
  EmployeeInput,
  moveEmployeeDivision,
  toggleDivisionActive,
  toggleEmployeeActive,
  updateCompanyAndOwner,
  updateDivision,
  updateEmployee,
} from './organization/logic/organizationService';
import {
  hydrateOrganizationDurable,
  loadOrganizationSync,
  persistOrganizationState,
  resetOrganizationStorage,
} from './organization/storage/orgStorage';
import { OrganizationMutationResult, OrganizationState } from './organization/types';
import {
  acceptAssignedTask,
  assignTask,
  attemptPublishTask,
  cancelTask,
  createTask,
  CreateTaskInput,
  decideApproval,
  postTaskMessage,
  rejectAssignedTask,
  requestApproval,
  reviewTaskSubmission,
  submitTaskProgress,
  submitTaskResult,
  transitionTaskStatus,
  updateTaskDetails,
  UpdateTaskPatch,
} from './workflow/logic/workflowService';
import {
  hydrateWorkflowDurable,
  loadWorkflowSync,
  persistWorkflowState,
  resetWorkflowStorage,
} from './workflow/storage/workflowStorage';
import {
  ApprovalStatus,
  ApprovalType,
  TaskAttachmentMeta,
  TaskMessageKind,
  TaskStatus,
  WorkflowMutationResult,
  WorkflowState,
} from './workflow/types';
import { OfficeSimulationEngine } from './simulation/engine/simulationEngine';
import { BubbleDisplayMode, CharacterSnapshot } from './simulation/types';
import { fetchLocalWeather, LiveWeatherData } from './services/weatherService';

function getComputerClockInfo(): { time: string; period: string; dateLabel: string } {
  const now = new Date();
  const h = now.getHours();
  const period =
    h >= 5 && h < 12 ? 'Morning' : h >= 12 && h < 17 ? 'Afternoon' : h >= 17 && h < 21 ? 'Evening' : 'Night';
  return {
    time: now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
    period,
    dateLabel: now.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' }),
  };
}

export default function App() {
  const [orgState, setOrgState] = useState<OrganizationState>(() => loadOrganizationSync());
  const [workflowState, setWorkflowState] = useState<WorkflowState>(() => loadWorkflowSync());
  const [aiState, setAiState] = useState<AiSystemState>(() => loadAiStateSync());
  const [workflowStorageWarning, setWorkflowStorageWarning] = useState<string | null>(null);
  const [aiStorageWarning, setAiStorageWarning] = useState<string | null>(null);

  const engine = useMemo(() => {
    const sim = new OfficeSimulationEngine(orgState);
    sim.syncWithTasks(workflowState.tasks);
    sim.syncWithAiStatuses(aiState.employeeStatuses);
    return sim;
  }, []);

  const [orgModalOpen, setOrgModalOpen] = useState(false);
  const [orgActiveTab, setOrgActiveTab] = useState<OrganizationTab>('overview');
  const [orgSelectedEmployeeId, setOrgSelectedEmployeeId] = useState<string | null>(
    () => orgState.employees[0]?.id ?? null,
  );

  const [opsModalOpen, setOpsModalOpen] = useState(false);
  const [opsActiveTab, setOpsActiveTab] = useState<OperationsTab>('dashboard');
  const [opsSelectedTaskId, setOpsSelectedTaskId] = useState<string | null>(
    () => workflowState.tasks[0]?.taskId ?? null,
  );
  const [opsActiveActorId, setOpsActiveActorId] = useState<string>(() => orgState.owner.id);

  const [aiModalOpen, setAiModalOpen] = useState(false);
  const [aiActiveTab, setAiActiveTab] = useState<AiStudioTab>('monitor');
  const [aiSelectedEmployeeId, setAiSelectedEmployeeId] = useState<string | null>(
    () => orgState.employees[0]?.id ?? null,
  );
  const [aiSelectedExecutionId, setAiSelectedExecutionId] = useState<string | null>(null);
  const [isCheckingAiConnection, setIsCheckingAiConnection] = useState(false);
  const [isRunningAiAction, setIsRunningAiAction] = useState(false);
  const [aiActionFeedback, setAiActionFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  const [selectedZone, setSelectedZone] = useState<ZoneId | null>(null);
  const [hoveredZone, setHoveredZone] = useState<ZoneId | null>(null);
  const [selectedCharacterId, setSelectedCharacterId] = useState<string | null>(null);
  const [hoveredCharacterId, setHoveredCharacterId] = useState<string | null>(null);
  const [characterFocusTarget, setCharacterFocusTarget] = useState<{
    pos: [number, number, number];
    trigger: number;
  } | null>(null);

  const [snapshots, setSnapshots] = useState<CharacterSnapshot[]>(() => engine.getSnapshots());
  const [clockInfo, setClockInfo] = useState<{ time: string; period: string; dateLabel: string }>(() =>
    getComputerClockInfo(),
  );
  const [weather, setWeather] = useState<LiveWeatherData | null>(null);
  const [isWeatherLoading, setIsWeatherLoading] = useState(true);

  const [simSpeed, setSimSpeed] = useState<1 | 2 | 4>(1);
  const [isPaused, setIsPaused] = useState(false);
  const [bubbleMode, setBubbleMode] = useState<BubbleDisplayMode>('all');

  const [lightingMood, setLightingMood] = useState<LightingMood>('morning');
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [resetTrigger, setResetTrigger] = useState(0);

  // Reconcile durable IndexedDB storage on startup for Organization, Workflow & AI State
  useEffect(() => {
    let active = true;
    void hydrateOrganizationDurable(orgState).then((hydrated) => {
      if (!active) return;
      if (hydrated.lastSavedAt !== orgState.lastSavedAt) {
        setOrgState(hydrated);
        engine.syncWithOrganization(hydrated);
        setSnapshots(engine.getSnapshots());
      }
    });
    void hydrateWorkflowDurable(workflowState).then(({ state: hydrated, storageWarning }) => {
      if (!active) return;
      if (storageWarning) {
        setWorkflowStorageWarning(storageWarning);
      }
      if (hydrated.lastSavedAt !== workflowState.lastSavedAt) {
        setWorkflowState(hydrated);
        engine.syncWithTasks(hydrated.tasks);
        setSnapshots(engine.getSnapshots());
      }
    });
    void hydrateAiStateDurable(aiState).then(({ state: hydrated, warning }) => {
      if (!active) return;
      if (warning) {
        setAiStorageWarning(warning);
      }
      if (hydrated.lastSavedAt !== aiState.lastSavedAt) {
        setAiState(hydrated);
        engine.syncWithAiStatuses(hydrated.employeeStatuses);
        setSnapshots(engine.getSnapshots());
      }
    });
    void fetchServerAiHealth().then((health) => {
      if (!active) return;
      setAiState((prev) => ({
        ...prev,
        connectionStatus: {
          ...prev.connectionStatus,
          hasApiKey: health.hasApiKey,
        },
      }));
    });
    return () => {
      active = false;
    };
  }, [engine]);

  const commitAiState = useCallback(
    (next: AiSystemState): AiSystemState => {
      const persisted = persistAiState(next, (err) => setAiStorageWarning(err));
      setAiState(persisted);
      engine.syncWithAiStatuses(persisted.employeeStatuses);
      setSnapshots(engine.getSnapshots());
      return persisted;
    },
    [engine],
  );

  const getAiProvider = useCallback((providerKind: AiSystemState['config']['providerKind']) => {
    return providerKind === 'mock_local' ? new MockAiProvider() : new GeminiFreeTierProvider();
  }, []);

  // Apply and persist any OrganizationState mutation + live-sync 3D office
  const applyMutation = useCallback(
    (result: OrganizationMutationResult): { ok: boolean; error?: string } => {
      if (!result.ok) {
        return { ok: false, error: result.error };
      }
      const persisted = persistOrganizationState(result.state);
      setOrgState(persisted);
      engine.syncWithOrganization(persisted);
      engine.syncWithTasks(workflowState.tasks);
      engine.syncWithAiStatuses(aiState.employeeStatuses);
      setSnapshots(engine.getSnapshots());
      return { ok: true };
    },
    [aiState.employeeStatuses, engine, workflowState.tasks],
  );

  // Apply and persist any WorkflowState mutation + live-sync 3D office
  const applyWorkflowMutation = useCallback(
    (result: WorkflowMutationResult): { ok: boolean; error?: string; createdId?: string } => {
      // Notice: blocked publication attempts still log to activityLogs even when ok === false
      if (result.state !== workflowState) {
        const persisted = persistWorkflowState(result.state, (err) => setWorkflowStorageWarning(err));
        setWorkflowState(persisted);
        engine.syncWithTasks(persisted.tasks);
        setSnapshots(engine.getSnapshots());
      }
      if (!result.ok) {
        return { ok: false, error: result.error };
      }
      return { ok: true, createdId: result.createdId };
    },
    [engine, workflowState],
  );

  // Sync top-left clock strictly to user's computer local time
  useEffect(() => {
    setClockInfo(getComputerClockInfo());
    const timer = window.setInterval(() => {
      setClockInfo(getComputerClockInfo());
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const refreshWeather = useCallback(async () => {
    setIsWeatherLoading(true);
    try {
      const next = await fetchLocalWeather();
      setWeather(next);
    } finally {
      setIsWeatherLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshWeather();
    const timer = window.setInterval(() => {
      void refreshWeather();
    }, 600_000);
    return () => window.clearInterval(timer);
  }, [refreshWeather]);

  const handleSnapshotsUpdate = useCallback((nextSnapshots: CharacterSnapshot[]) => {
    setSnapshots(nextSnapshots);
  }, []);

  const handleSelectZone = useCallback((id: ZoneId | null) => {
    setCharacterFocusTarget(null);
    setSelectedZone(id);
  }, []);

  const handleFocusCharacter = useCallback(
    (id: string) => {
      const char = engine.characters.find((c) => c.profile.id === id);
      if (char) {
        setSelectedZone(null);
        setSelectedCharacterId(id);
        setCharacterFocusTarget((prev) => ({
          pos: [char.x, char.y, char.z],
          trigger: (prev?.trigger ?? 0) + 1,
        }));
      }
    },
    [engine],
  );

  const handleOpenOrganization = useCallback((tab: OrganizationTab = 'overview', employeeId?: string | null) => {
    setOpsModalOpen(false);
    setAiModalOpen(false);
    if (employeeId !== undefined) {
      setOrgSelectedEmployeeId(employeeId);
    }
    setOrgActiveTab(tab);
    setOrgModalOpen(true);
  }, []);

  const handleOpenOperations = useCallback(
    (tab: OperationsTab = 'dashboard', taskId?: string | null, actorId?: string) => {
      setOrgModalOpen(false);
      setAiModalOpen(false);
      if (taskId !== undefined) {
        setOpsSelectedTaskId(taskId);
      }
      if (actorId) {
        setOpsActiveActorId(actorId);
      }
      setOpsActiveTab(tab);
      setOpsModalOpen(true);
    },
    [],
  );

  const handleOpenAiStudio = useCallback(
    (tab: AiStudioTab = 'monitor', employeeId?: string | null) => {
      setOrgModalOpen(false);
      setOpsModalOpen(false);
      if (employeeId !== undefined) {
        setAiSelectedEmployeeId(employeeId);
      }
      setAiActiveTab(tab);
      setAiModalOpen(true);
    },
    [],
  );

  const handleCheckAiConnection = useCallback(async () => {
    setIsCheckingAiConnection(true);
    try {
      const provider = getAiProvider(aiState.config.providerKind);
      const status = await provider.checkConnection(aiState.config);
      commitAiState({
        ...aiState,
        connectionStatus: status,
      });
    } finally {
      setIsCheckingAiConnection(false);
    }
  }, [aiState, commitAiState, getAiProvider]);

  const handleRunAiAction = useCallback(
    async (input: {
      actionType: AiExecutionActionType;
      taskId: string;
      customInstruction?: string;
    }): Promise<{ ok: boolean; error?: string }> => {
      setIsRunningAiAction(true);
      setAiActionFeedback(null);
      try {
        const provider = getAiProvider(aiState.config.providerKind);
        const onStatus = (empId: string, status: AiEmployeeStatus) => {
          const updatedStatuses = { ...aiState.employeeStatuses, [empId]: status };
          engine.syncWithAiStatuses(updatedStatuses);
          setSnapshots(engine.getSnapshots());
        };
        const runner =
          input.actionType === 'director_plan'
            ? runDirectorPlanWithAi
            : input.actionType === 'manager_breakdown'
              ? runManagerBreakdownWithAi
              : input.actionType === 'manager_review_draft'
                ? runManagerReviewDraftWithAi
                : executeTaskWithAi;

        const outcome = await runner({
          orgState,
          workflowState,
          aiState,
          provider,
          triggeredByActorId: opsActiveActorId,
          taskId: input.taskId,
          customInstruction: input.customInstruction,
          onAiStatusChange: onStatus,
        });

        if (outcome.workflowState !== workflowState) {
          const persistedWf = persistWorkflowState(outcome.workflowState, (err) =>
            setWorkflowStorageWarning(err),
          );
          setWorkflowState(persistedWf);
          engine.syncWithTasks(persistedWf.tasks);
        }
        commitAiState(outcome.aiState);
        if (outcome.executionRecord) {
          setAiSelectedExecutionId(outcome.executionRecord.id);
        }

        if (outcome.ok) {
          const text =
            input.actionType === 'execute_task'
              ? 'AI execution succeeded and submitted deliverable to Under Review.'
              : input.actionType === 'director_plan'
                ? `AI Director plan created ${outcome.createdTaskIds?.length ?? 0} division task(s).`
                : input.actionType === 'manager_breakdown'
                  ? `AI Manager created ${outcome.createdTaskIds?.length ?? 0} division subtask(s).`
                  : 'AI Supervisor drafted a pre-review note (human approval still required).';
          setAiActionFeedback({ ok: true, text });
          return { ok: true };
        }

        const errText = outcome.error ?? 'AI execution could not complete.';
        setAiActionFeedback({ ok: false, text: errText });
        return { ok: false, error: errText };
      } finally {
        setIsRunningAiAction(false);
      }
    },
    [aiState, commitAiState, engine, getAiProvider, opsActiveActorId, orgState, workflowState],
  );

  const handleProcessAiQueue = useCallback(async () => {
    setIsRunningAiAction(true);
    try {
      const provider = getAiProvider(aiState.config.providerKind);
      const res = await processAiQueueBatch({
        orgState,
        workflowState,
        aiState,
        provider,
        maxItems: 3,
      });
      if (res.workflowState !== workflowState) {
        const persistedWf = persistWorkflowState(res.workflowState, (err) =>
          setWorkflowStorageWarning(err),
        );
        setWorkflowState(persistedWf);
        engine.syncWithTasks(persistedWf.tasks);
      }
      commitAiState(res.aiState);
      setAiActionFeedback({
        ok: res.processedCount > 0 && !res.lastError,
        text: res.lastError
          ? `Processed ${res.processedCount} queued item(s); stopped: ${res.lastError}`
          : `Processed ${res.processedCount} queued AI request(s).`,
      });
    } finally {
      setIsRunningAiAction(false);
    }
  }, [aiState, commitAiState, engine, getAiProvider, orgState, workflowState]);

  const handleResetView = useCallback(() => {
    setSelectedZone(null);
    setSelectedCharacterId(null);
    setCharacterFocusTarget(null);
    setResetTrigger((prev) => prev + 1);
  }, []);

  const handleResetSimulation = useCallback(() => {
    engine.resetSimulation(orgState);
    engine.syncWithTasks(workflowState.tasks);
    engine.syncWithAiStatuses(aiState.employeeStatuses);
    setSnapshots(engine.getSnapshots());
    setCharacterFocusTarget(null);
    setIsPaused(false);
  }, [aiState.employeeStatuses, engine, orgState, workflowState.tasks]);

  const handleResetOrganization = useCallback(() => {
    const fresh = resetOrganizationStorage();
    setOrgState(fresh);
    setOrgSelectedEmployeeId(fresh.employees[0]?.id ?? null);
    engine.syncWithOrganization(fresh);
    engine.syncWithTasks(workflowState.tasks);
    engine.syncWithAiStatuses(aiState.employeeStatuses);
    setSnapshots(engine.getSnapshots());
  }, [aiState.employeeStatuses, engine, workflowState.tasks]);

  const handleResetWorkflow = useCallback(() => {
    const fresh = resetWorkflowStorage();
    setWorkflowState(fresh);
    setOpsSelectedTaskId(fresh.tasks[0]?.taskId ?? null);
    engine.syncWithTasks(fresh.tasks);
    setSnapshots(engine.getSnapshots());
  }, [engine]);

  const handleResetAiState = useCallback(() => {
    const fresh = resetAiStorage();
    setAiState(fresh);
    setAiSelectedExecutionId(null);
    setAiActionFeedback(null);
    engine.syncWithAiStatuses(fresh.employeeStatuses);
    setSnapshots(engine.getSnapshots());
  }, [engine]);

  useEffect(() => {
    const anyModalOpen = orgModalOpen || opsModalOpen || aiModalOpen;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && aiModalOpen) {
        setAiModalOpen(false);
        return;
      }
      if (e.key === 'Escape' && opsModalOpen) {
        setOpsModalOpen(false);
        return;
      }
      if (e.key === 'Escape' && orgModalOpen) {
        setOrgModalOpen(false);
        return;
      }
      if (anyModalOpen) return;
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLSelectElement
      ) {
        return;
      }
      if (e.key === 'h' || e.key === 'H') {
        setDockCollapsed((prev) => !prev);
      } else if (e.key === ' ') {
        e.preventDefault();
        setIsPaused((p) => !p);
      } else if (e.key === 'Escape') {
        setSelectedZone(null);
        setSelectedCharacterId(null);
        setCharacterFocusTarget(null);
      } else if (e.key >= '1' && e.key <= '8') {
        const idx = Number(e.key) - 1;
        const zone = OFFICE_ZONES[idx];
        if (zone) {
          setSelectedCharacterId(null);
          setCharacterFocusTarget(null);
          setSelectedZone(zone.id);
        }
      } else if (e.key === '0') {
        handleResetView();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [aiModalOpen, handleResetView, opsModalOpen, orgModalOpen]);

  const activeDivisionCount = orgState.divisions.filter((d) => d.isActive).length;
  const pendingApprovalCount = workflowState.approvals.filter((a) => a.status === 'Pending').length;

  return (
    <main className="relative h-screen w-screen overflow-hidden">
      <OfficeScene
        engine={engine}
        simSpeed={simSpeed}
        isPaused={isPaused}
        bubbleMode={bubbleMode}
        selectedZone={selectedZone}
        hoveredZone={hoveredZone}
        selectedCharacterId={selectedCharacterId}
        hoveredCharacterId={hoveredCharacterId}
        characterFocusTarget={characterFocusTarget}
        lightingMood={lightingMood}
        weather={weather}
        resetTrigger={resetTrigger}
        onSelectZone={handleSelectZone}
        onHoverZone={setHoveredZone}
        onSelectCharacter={setSelectedCharacterId}
        onHoverCharacter={setHoveredCharacterId}
        onSnapshotsUpdate={handleSnapshotsUpdate}
      />

      <OfficeHUD
        selectedZone={selectedZone}
        hoveredZone={hoveredZone}
        selectedCharacterId={selectedCharacterId}
        hoveredCharacterId={hoveredCharacterId}
        snapshots={snapshots}
        clockInfo={clockInfo}
        weather={weather}
        isWeatherLoading={isWeatherLoading}
        simSpeed={simSpeed}
        isPaused={isPaused}
        bubbleMode={bubbleMode}
        lightingMood={lightingMood}
        dockCollapsed={dockCollapsed}
        companyName={orgState.company.name}
        activeDivisionCount={activeDivisionCount}
        pendingApprovalCount={pendingApprovalCount}
        aiPaused={aiState.config.isPaused}
        aiQueueCount={aiState.queue.length}
        onSelectZone={handleSelectZone}
        onSelectCharacter={(id) => {
          setSelectedCharacterId(id);
          if (!id) setCharacterFocusTarget(null);
        }}
        onFocusCharacter={handleFocusCharacter}
        onOpenOrganization={handleOpenOrganization}
        onOpenOperations={handleOpenOperations}
        onOpenAiStudio={handleOpenAiStudio}
        onTogglePause={() => setIsPaused((p) => !p)}
        onSetSpeed={(speed) => setSimSpeed(speed)}
        onSetBubbleMode={(mode) => setBubbleMode(mode)}
        onRefreshWeather={() => {
          void refreshWeather();
        }}
        onResetSimulation={handleResetSimulation}
        onToggleMood={() => setLightingMood((m) => (m === 'morning' ? 'golden' : 'morning'))}
        onResetView={handleResetView}
        onToggleDock={() => setDockCollapsed((c) => !c)}
      />

      <OrganizationWorkspaceModal
        isOpen={orgModalOpen}
        activeTab={orgActiveTab}
        selectedEmployeeId={orgSelectedEmployeeId}
        orgState={orgState}
        onClose={() => setOrgModalOpen(false)}
        onChangeTab={setOrgActiveTab}
        onSelectEmployee={setOrgSelectedEmployeeId}
        onUpdateCompanyAndOwner={(companyPatch, ownerPatch) =>
          applyMutation(updateCompanyAndOwner(orgState, companyPatch, ownerPatch))
        }
        onCreateDivision={(input: DivisionInput) => applyMutation(createDivision(orgState, input))}
        onUpdateDivision={(divId: string, patch: Partial<DivisionInput>) =>
          applyMutation(updateDivision(orgState, divId, patch))
        }
        onToggleDivisionActive={(divId: string) =>
          applyMutation(toggleDivisionActive(orgState, divId))
        }
        onCreateEmployee={(input: EmployeeInput) => applyMutation(createEmployee(orgState, input))}
        onUpdateEmployee={(empId: string, input: EmployeeInput) =>
          applyMutation(updateEmployee(orgState, empId, input))
        }
        onMoveDivision={(empId: string, targetDivId: string) =>
          applyMutation(moveEmployeeDivision(orgState, empId, targetDivId))
        }
        onToggleEmployeeActive={(empId: string) =>
          applyMutation(toggleEmployeeActive(orgState, empId))
        }
        onResetOrganization={handleResetOrganization}
        onFocusCharacterIn3D={handleFocusCharacter}
      />

      <OperationsWorkspaceModal
        isOpen={opsModalOpen}
        activeTab={opsActiveTab}
        selectedTaskId={opsSelectedTaskId}
        activeActorId={opsActiveActorId}
        orgState={orgState}
        workflowState={workflowState}
        storageWarning={workflowStorageWarning}
        onClose={() => setOpsModalOpen(false)}
        onChangeTab={setOpsActiveTab}
        onSelectTask={setOpsSelectedTaskId}
        onChangeActor={setOpsActiveActorId}
        onCreateTask={(input: CreateTaskInput) =>
          applyWorkflowMutation(createTask(workflowState, orgState, opsActiveActorId, input))
        }
        onUpdateDetails={(taskId: string, patch: UpdateTaskPatch) =>
          applyWorkflowMutation(updateTaskDetails(workflowState, orgState, opsActiveActorId, taskId, patch))
        }
        onAssignTask={(taskId: string, targetAssigneeId: string, note?: string) =>
          applyWorkflowMutation(assignTask(workflowState, orgState, opsActiveActorId, taskId, targetAssigneeId, note))
        }
        onAcceptTask={(taskId: string, note?: string) =>
          applyWorkflowMutation(acceptAssignedTask(workflowState, orgState, opsActiveActorId, taskId, note))
        }
        onRejectTask={(taskId: string, reason: string) =>
          applyWorkflowMutation(rejectAssignedTask(workflowState, orgState, opsActiveActorId, taskId, reason))
        }
        onTransitionStatus={(taskId: string, toStatus: TaskStatus, note?: string) =>
          applyWorkflowMutation(transitionTaskStatus(workflowState, orgState, opsActiveActorId, taskId, toStatus, note))
        }
        onSubmitProgress={(taskId: string, progress: number, message: string) =>
          applyWorkflowMutation(submitTaskProgress(workflowState, orgState, opsActiveActorId, taskId, progress, message))
        }
        onSubmitResult={(
          taskId: string,
          resultText: string,
          attachment?: Omit<TaskAttachmentMeta, 'id' | 'addedBy' | 'addedAt'> | null,
          note?: string,
        ) =>
          applyWorkflowMutation(submitTaskResult(workflowState, orgState, opsActiveActorId, taskId, resultText, attachment, note))
        }
        onReviewTask={(
          taskId: string,
          decision: 'Approved' | 'Revision' | 'Awaiting Approval' | 'Rejected' | 'Completed',
          reviewNotes: string,
          escalateApprovalType?: ApprovalType,
        ) =>
          applyWorkflowMutation(
            reviewTaskSubmission(workflowState, orgState, opsActiveActorId, taskId, decision, reviewNotes, escalateApprovalType),
          )
        }
        onCancelTask={(taskId: string, reason: string) =>
          applyWorkflowMutation(cancelTask(workflowState, orgState, opsActiveActorId, taskId, reason))
        }
        onPostMessage={(taskId: string, kind: TaskMessageKind, content: string) =>
          applyWorkflowMutation(postTaskMessage(workflowState, orgState, opsActiveActorId, taskId, kind, content))
        }
        onRequestApproval={(input: { taskId: string; type: ApprovalType; summary: string }) =>
          applyWorkflowMutation(requestApproval(workflowState, orgState, opsActiveActorId, input))
        }
        onDecideApproval={(
          approvalId: string,
          decision: Exclude<ApprovalStatus, 'Pending'>,
          decisionNotes: string,
        ) =>
          applyWorkflowMutation(decideApproval(workflowState, orgState, opsActiveActorId, approvalId, decision, decisionNotes))
        }
        onAttemptPublish={(taskId: string) =>
          applyWorkflowMutation(attemptPublishTask(workflowState, orgState, opsActiveActorId, taskId))
        }
        onRunAiAction={(actionType, taskId) => handleRunAiAction({ actionType, taskId })}
        isRunningAiAction={isRunningAiAction}
        onResetWorkflow={handleResetWorkflow}
      />

      <AiStudioWorkspaceModal
        isOpen={aiModalOpen}
        activeTab={aiActiveTab}
        selectedEmployeeId={aiSelectedEmployeeId}
        selectedExecutionId={aiSelectedExecutionId}
        activeActorId={opsActiveActorId}
        orgState={orgState}
        workflowState={workflowState}
        aiState={aiState}
        storageWarning={aiStorageWarning}
        isCheckingConnection={isCheckingAiConnection}
        isRunningAction={isRunningAiAction}
        lastFeedback={aiActionFeedback}
        onClose={() => setAiModalOpen(false)}
        onChangeTab={setAiActiveTab}
        onSelectEmployee={setAiSelectedEmployeeId}
        onSelectExecution={setAiSelectedExecutionId}
        onChangeActor={setOpsActiveActorId}
        onUpdateConfig={(patch: Partial<AiConfiguration>) =>
          commitAiState(updateAiConfiguration(aiState, patch))
        }
        onCheckConnection={() => {
          void handleCheckAiConnection();
        }}
        onPauseAi={(reason: string) => commitAiState(pauseAiProcessing(aiState, reason))}
        onResumeAi={() => commitAiState(resumeAiProcessing(aiState))}
        onRunAiAction={(input) => {
          void handleRunAiAction(input);
        }}
        onProcessQueue={() => {
          void handleProcessAiQueue();
        }}
        onAddMemory={(input: {
          employeeId: string;
          kind: EmployeeWorkingMemoryItem['kind'];
          content: string;
        }) => commitAiState(addWorkingMemoryItem(aiState, input))}
        onDeleteMemory={(memoryId: string) => commitAiState(deleteWorkingMemoryItem(aiState, memoryId))}
        onAddKnowledge={(input: {
          title: string;
          summary: string;
          divisionId: string | null;
          verified: boolean;
        }) =>
          commitAiState(
            addCompanyKnowledgeItem(aiState, {
              ...input,
              verifiedBy: input.verified ? opsActiveActorId : null,
            }),
          )
        }
        onToggleVerifyKnowledge={(knowledgeId: string, verified: boolean) =>
          commitAiState(toggleVerifyCompanyKnowledge(aiState, knowledgeId, opsActiveActorId, verified))
        }
        onDeleteKnowledge={(knowledgeId: string) =>
          commitAiState(deleteCompanyKnowledgeItem(aiState, knowledgeId))
        }
        onOpenWorkflowTask={(taskId: string) => handleOpenOperations('task_detail', taskId)}
        onResetAiState={handleResetAiState}
      />
    </main>
  );
}
