export const VIRTUAL_OFFICE_DB_NAME = 'virtual_office_pc_db';
export const VIRTUAL_OFFICE_DB_VERSION = 3;

export const IDB_STORES = {
  ORGANIZATION: 'organization_store',
  TASKS: 'tasks_store',
  MESSAGES: 'task_messages_store',
  APPROVALS: 'approvals_store',
  ACTIVITY_LOGS: 'activity_logs_store',
  WORKFLOW_META: 'workflow_meta_store',
  AI_STATE: 'ai_state_store',
} as const;

export interface DbOpenResult {
  db: IDBDatabase | null;
  error?: string;
}

/**
 * Opens the single shared Virtual Office IndexedDB instance (schema v2).
 * Safe upgrade from Phase 3.1 (v1): preserves existing organization_store data untouched
 * while adding structured relational stores for tasks, messages, approvals, and activity logs.
 */
export function openVirtualOfficeDb(): Promise<DbOpenResult> {
  if (typeof indexedDB === 'undefined') {
    return Promise.resolve({ db: null, error: 'IndexedDB is unavailable in this environment.' });
  }

  return new Promise((resolve) => {
    try {
      const req = indexedDB.open(VIRTUAL_OFFICE_DB_NAME, VIRTUAL_OFFICE_DB_VERSION);

      req.onupgradeneeded = () => {
        const db = req.result;

        if (!db.objectStoreNames.contains(IDB_STORES.ORGANIZATION)) {
          db.createObjectStore(IDB_STORES.ORGANIZATION);
        }

        if (!db.objectStoreNames.contains(IDB_STORES.TASKS)) {
          const taskStore = db.createObjectStore(IDB_STORES.TASKS, { keyPath: 'taskId' });
          taskStore.createIndex('divisionId', 'divisionId', { unique: false });
          taskStore.createIndex('assignedTo', 'assignedTo', { unique: false });
          taskStore.createIndex('status', 'status', { unique: false });
          taskStore.createIndex('parentTaskId', 'parentTaskId', { unique: false });
        }

        if (!db.objectStoreNames.contains(IDB_STORES.MESSAGES)) {
          const msgStore = db.createObjectStore(IDB_STORES.MESSAGES, { keyPath: 'id' });
          msgStore.createIndex('taskId', 'taskId', { unique: false });
          msgStore.createIndex('createdAt', 'createdAt', { unique: false });
        }

        if (!db.objectStoreNames.contains(IDB_STORES.APPROVALS)) {
          const appStore = db.createObjectStore(IDB_STORES.APPROVALS, { keyPath: 'id' });
          appStore.createIndex('taskId', 'taskId', { unique: false });
          appStore.createIndex('type', 'type', { unique: false });
          appStore.createIndex('status', 'status', { unique: false });
        }

        if (!db.objectStoreNames.contains(IDB_STORES.ACTIVITY_LOGS)) {
          const logStore = db.createObjectStore(IDB_STORES.ACTIVITY_LOGS, { keyPath: 'id' });
          logStore.createIndex('timestamp', 'timestamp', { unique: false });
          logStore.createIndex('actorId', 'actorId', { unique: false });
          logStore.createIndex('divisionId', 'divisionId', { unique: false });
          logStore.createIndex('activityType', 'activityType', { unique: false });
          logStore.createIndex('taskId', 'taskId', { unique: false });
        }

        if (!db.objectStoreNames.contains(IDB_STORES.WORKFLOW_META)) {
          db.createObjectStore(IDB_STORES.WORKFLOW_META);
        }

        if (!db.objectStoreNames.contains(IDB_STORES.AI_STATE)) {
          db.createObjectStore(IDB_STORES.AI_STATE);
        }
      };

      req.onsuccess = () => resolve({ db: req.result });
      req.onerror = () =>
        resolve({ db: null, error: req.error?.message || 'Failed to open IndexedDB.' });
      req.onblocked = () =>
        resolve({ db: null, error: 'IndexedDB upgrade blocked by another active tab.' });
    } catch (err) {
      resolve({
        db: null,
        error: err instanceof Error ? err.message : 'Unexpected IndexedDB initialization error.',
      });
    }
  });
}
