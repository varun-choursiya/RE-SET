import type {
  AppState,
  DailyRecord,
  GrowthProject,
  GrowthTrack,
  HabitDefinition,
  ISODateKey,
  RoutineBlock,
  StudySession,
  TaskItem,
  UserPreferences,
  WorkoutPlan,
  WorkoutSessionLog,
} from '@/types/domain';
import type { AppRepository } from '@/services/storage/types';
import {
  CURRENT_SCHEMA_VERSION,
  createSampleWorkspaceState,
  createStarterWorkspaceState,
  mergePreferencesWithDefaults,
} from '@/services/seed/sampleData';
import { toDateKey } from '@/lib/date';
import { createEmptyDailyRecord } from '@/lib/calculations';

const DB_NAME = 'reset_db';
const DB_VERSION = 2;
const LEGACY_STORAGE_KEY = 'reset.workspace.v1';

export const IDB_STORES = {
  meta: 'meta',
  tasks: 'tasks',
  routines: 'routines',
  habits: 'habits',
  dailyRecords: 'dailyRecords',
  growthTracks: 'growthTracks',
  studySessions: 'studySessions',
  projects: 'projects',
  workoutPlans: 'workoutPlans',
  workoutSessions: 'workoutSessions',
  syncOutbox: 'syncOutbox',
} as const;

export interface WorkspaceMetaRecord {
  key: 'workspace';
  schemaVersion: number;
  dataOrigin: AppState['dataOrigin'];
  lastActiveDate: ISODateKey;
  onboarding?: AppState['onboarding'];
  preferences: UserPreferences;
  updatedAt: string;
  ownerUid: string; // 'local' or Firebase UID
  migratedFromLocalStorage: boolean;
}

export interface LegacyBackupRecord {
  key: 'legacyBackup';
  sourceKey: string;
  rawJson: string;
  backedUpAt: string;
}

export interface OutboxEntry {
  id: string;
  ownerUid: string;
  collection:
    | 'profile'
    | 'tasks'
    | 'routines'
    | 'habits'
    | 'dailyRecords'
    | 'growthTracks'
    | 'studySessions'
    | 'projects'
    | 'workoutPlans'
    | 'workoutSessions';
  docId: string;
  op: 'upsert' | 'delete';
  payload: Record<string, unknown>;
  clientUpdatedAt: string;
}

export function isIndexedDbSupported(): boolean {
  return typeof window !== 'undefined' && typeof window.indexedDB !== 'undefined';
}

function isValidStateShape(value: unknown): value is AppState {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as Partial<AppState>;
  return (
    typeof candidate.schemaVersion === 'number' &&
    Array.isArray(candidate.tasks) &&
    Array.isArray(candidate.routines) &&
    Array.isArray(candidate.habits) &&
    typeof candidate.dailyRecords === 'object' &&
    candidate.dailyRecords !== null &&
    Array.isArray(candidate.growthTracks) &&
    Array.isArray(candidate.studySessions) &&
    Array.isArray(candidate.projects) &&
    typeof candidate.preferences === 'object' &&
    candidate.preferences !== null
  );
}

function ensureTodayRecord(state: AppState): AppState {
  const todayKey = toDateKey();
  const hasToday = Boolean(state.dailyRecords[todayKey]);
  if (hasToday && state.lastActiveDate === todayKey) {
    return state;
  }
  return {
    ...state,
    lastActiveDate: todayKey,
    dailyRecords: {
      ...state.dailyRecords,
      [todayKey]:
        state.dailyRecords[todayKey] ??
        createEmptyDailyRecord(todayKey, state.preferences),
    },
    updatedAt: new Date().toISOString(),
  };
}

function normalizeState(state: AppState): AppState {
  return ensureTodayRecord({
    ...state,
    preferences: mergePreferencesWithDefaults(state.preferences),
    schemaVersion: CURRENT_SCHEMA_VERSION,
  });
}

function requestToPromise<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () =>
      reject(request.error ?? new Error('IndexedDB request failed.'));
  });
}

function txDone(tx: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () =>
      reject(tx.error ?? new Error('IndexedDB transaction failed.'));
    tx.onabort = () =>
      reject(tx.error ?? new Error('IndexedDB transaction aborted.'));
  });
}

let dbPromise: Promise<IDBDatabase> | null = null;

export function openResetDatabase(): Promise<IDBDatabase> {
  if (!isIndexedDbSupported()) {
    return Promise.reject(new Error('IndexedDB is unavailable in this browser.'));
  }
  if (!dbPromise) {
    dbPromise = new Promise((resolve, reject) => {
      const req = window.indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(IDB_STORES.meta)) {
          db.createObjectStore(IDB_STORES.meta, { keyPath: 'key' });
        }
        if (!db.objectStoreNames.contains(IDB_STORES.tasks)) {
          const store = db.createObjectStore(IDB_STORES.tasks, { keyPath: 'id' });
          store.createIndex('byDate', 'date', { unique: false });
        }
        if (!db.objectStoreNames.contains(IDB_STORES.routines)) {
          db.createObjectStore(IDB_STORES.routines, { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains(IDB_STORES.habits)) {
          db.createObjectStore(IDB_STORES.habits, { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains(IDB_STORES.dailyRecords)) {
          db.createObjectStore(IDB_STORES.dailyRecords, { keyPath: 'date' });
        }
        if (!db.objectStoreNames.contains(IDB_STORES.growthTracks)) {
          db.createObjectStore(IDB_STORES.growthTracks, { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains(IDB_STORES.studySessions)) {
          const store = db.createObjectStore(IDB_STORES.studySessions, { keyPath: 'id' });
          store.createIndex('byDate', 'date', { unique: false });
          store.createIndex('byTrack', 'trackId', { unique: false });
        }
        if (!db.objectStoreNames.contains(IDB_STORES.projects)) {
          db.createObjectStore(IDB_STORES.projects, { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains(IDB_STORES.workoutPlans)) {
          db.createObjectStore(IDB_STORES.workoutPlans, { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains(IDB_STORES.workoutSessions)) {
          const store = db.createObjectStore(IDB_STORES.workoutSessions, {
            keyPath: 'id',
          });
          store.createIndex('byDate', 'date', { unique: false });
        }
        if (!db.objectStoreNames.contains(IDB_STORES.syncOutbox)) {
          const store = db.createObjectStore(IDB_STORES.syncOutbox, { keyPath: 'id' });
          store.createIndex('byCreatedAt', 'clientUpdatedAt', { unique: false });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => {
        dbPromise = null;
        reject(req.error ?? new Error('Unable to open IndexedDB database.'));
      };
    });
  }
  return dbPromise;
}

/** Outbox helpers for offline-first Firestore synchronization. */
export async function enqueueOutboxEntry(entry: OutboxEntry): Promise<void> {
  if (!isIndexedDbSupported()) return;
  const db = await openResetDatabase();
  const tx = db.transaction(IDB_STORES.syncOutbox, 'readwrite');
  tx.objectStore(IDB_STORES.syncOutbox).put(entry);
  await txDone(tx);
}

export async function listOutboxEntries(ownerUid?: string): Promise<OutboxEntry[]> {
  if (!isIndexedDbSupported()) return [];
  const db = await openResetDatabase();
  const tx = db.transaction(IDB_STORES.syncOutbox, 'readonly');
  const all = (await requestToPromise(
    tx.objectStore(IDB_STORES.syncOutbox).getAll()
  )) as OutboxEntry[];
  const filtered = ownerUid ? all.filter((e) => e.ownerUid === ownerUid) : all;
  return filtered.sort((a, b) => a.clientUpdatedAt.localeCompare(b.clientUpdatedAt));
}

export async function removeOutboxEntries(ids: string[]): Promise<void> {
  if (!isIndexedDbSupported() || ids.length === 0) return;
  const db = await openResetDatabase();
  const tx = db.transaction(IDB_STORES.syncOutbox, 'readwrite');
  const store = tx.objectStore(IDB_STORES.syncOutbox);
  for (const id of ids) store.delete(id);
  await txDone(tx);
}

export async function getWorkspaceMeta(): Promise<WorkspaceMetaRecord | null> {
  if (!isIndexedDbSupported()) return null;
  const db = await openResetDatabase();
  const tx = db.transaction(IDB_STORES.meta, 'readonly');
  const rec = await requestToPromise(tx.objectStore(IDB_STORES.meta).get('workspace'));
  return (rec as WorkspaceMetaRecord | undefined) ?? null;
}

export async function setWorkspaceOwnerUid(ownerUid: string): Promise<void> {
  if (!isIndexedDbSupported()) return;
  const db = await openResetDatabase();
  const tx = db.transaction(IDB_STORES.meta, 'readwrite');
  const store = tx.objectStore(IDB_STORES.meta);
  const existing = (await requestToPromise(store.get('workspace'))) as
    | WorkspaceMetaRecord
    | undefined;
  if (existing) {
    store.put({ ...existing, ownerUid, updatedAt: new Date().toISOString() });
  }
  await txDone(tx);
}

export class IndexedDbRepository implements AppRepository {
  readonly kind = 'indexed-db' as const;
  readonly label = 'IndexedDB (Offline-First)';
  private migratedFlag = false;
  private ownerUid = 'local';

  private async writeFullState(
    state: AppState,
    options?: { migratedFromLocalStorage?: boolean; legacyRawJson?: string }
  ): Promise<void> {
    const db = await openResetDatabase();
    const storeNames = [
      IDB_STORES.meta,
      IDB_STORES.tasks,
      IDB_STORES.routines,
      IDB_STORES.habits,
      IDB_STORES.dailyRecords,
      IDB_STORES.growthTracks,
      IDB_STORES.studySessions,
      IDB_STORES.projects,
      IDB_STORES.workoutPlans,
      IDB_STORES.workoutSessions,
    ];
    const tx = db.transaction(storeNames, 'readwrite');

    const metaStore = tx.objectStore(IDB_STORES.meta);
    const metaRec: WorkspaceMetaRecord = {
      key: 'workspace',
      schemaVersion: CURRENT_SCHEMA_VERSION,
      dataOrigin: state.dataOrigin,
      lastActiveDate: state.lastActiveDate,
      onboarding: state.onboarding,
      preferences: state.preferences,
      updatedAt: new Date().toISOString(),
      ownerUid: this.ownerUid,
      migratedFromLocalStorage:
        options?.migratedFromLocalStorage ?? this.migratedFlag,
    };
    metaStore.put(metaRec);

    if (options?.legacyRawJson) {
      const backup: LegacyBackupRecord = {
        key: 'legacyBackup',
        sourceKey: LEGACY_STORAGE_KEY,
        rawJson: options.legacyRawJson,
        backedUpAt: new Date().toISOString(),
      };
      metaStore.put(backup);
    }

    const replaceAll = <T>(storeName: string, items: T[]) => {
      const store = tx.objectStore(storeName);
      store.clear();
      for (const item of items) store.put(item);
    };

    replaceAll<TaskItem>(IDB_STORES.tasks, state.tasks);
    replaceAll<RoutineBlock>(IDB_STORES.routines, state.routines);
    replaceAll<HabitDefinition>(IDB_STORES.habits, state.habits);
    replaceAll<DailyRecord>(
      IDB_STORES.dailyRecords,
      Object.values(state.dailyRecords)
    );
    replaceAll<GrowthTrack>(IDB_STORES.growthTracks, state.growthTracks);
    replaceAll<StudySession>(IDB_STORES.studySessions, state.studySessions);
    replaceAll<GrowthProject>(IDB_STORES.projects, state.projects);
    replaceAll<WorkoutPlan>(IDB_STORES.workoutPlans, state.workoutPlans ?? []);
    replaceAll<WorkoutSessionLog>(
      IDB_STORES.workoutSessions,
      state.workoutSessions ?? []
    );

    await txDone(tx);
  }

  private async readFullState(): Promise<AppState | null> {
    const db = await openResetDatabase();
    const storeNames = [
      IDB_STORES.meta,
      IDB_STORES.tasks,
      IDB_STORES.routines,
      IDB_STORES.habits,
      IDB_STORES.dailyRecords,
      IDB_STORES.growthTracks,
      IDB_STORES.studySessions,
      IDB_STORES.projects,
      IDB_STORES.workoutPlans,
      IDB_STORES.workoutSessions,
    ];
    const tx = db.transaction(storeNames, 'readonly');

    const [
      meta,
      tasks,
      routines,
      habits,
      recordsArr,
      growthTracks,
      studySessions,
      projects,
      workoutPlans,
      workoutSessions,
    ] = await Promise.all([
      requestToPromise(tx.objectStore(IDB_STORES.meta).get('workspace')),
      requestToPromise(tx.objectStore(IDB_STORES.tasks).getAll()),
      requestToPromise(tx.objectStore(IDB_STORES.routines).getAll()),
      requestToPromise(tx.objectStore(IDB_STORES.habits).getAll()),
      requestToPromise(tx.objectStore(IDB_STORES.dailyRecords).getAll()),
      requestToPromise(tx.objectStore(IDB_STORES.growthTracks).getAll()),
      requestToPromise(tx.objectStore(IDB_STORES.studySessions).getAll()),
      requestToPromise(tx.objectStore(IDB_STORES.projects).getAll()),
      requestToPromise(tx.objectStore(IDB_STORES.workoutPlans).getAll()),
      requestToPromise(tx.objectStore(IDB_STORES.workoutSessions).getAll()),
    ]);

    if (!meta) return null;
    const metaRec = meta as WorkspaceMetaRecord;
    this.migratedFlag = metaRec.migratedFromLocalStorage;
    this.ownerUid = metaRec.ownerUid ?? 'local';

    const dailyRecords: Record<ISODateKey, DailyRecord> = {};
    for (const rec of recordsArr as DailyRecord[]) {
      dailyRecords[rec.date] = rec;
    }

    return normalizeState({
      schemaVersion: metaRec.schemaVersion,
      dataOrigin: metaRec.dataOrigin,
      lastActiveDate: metaRec.lastActiveDate,
      onboarding: metaRec.onboarding,
      preferences: metaRec.preferences,
      tasks: tasks as TaskItem[],
      routines: routines as RoutineBlock[],
      habits: habits as HabitDefinition[],
      dailyRecords,
      growthTracks: growthTracks as GrowthTrack[],
      studySessions: studySessions as StudySession[],
      projects: projects as GrowthProject[],
      workoutPlans: workoutPlans as WorkoutPlan[],
      workoutSessions: workoutSessions as WorkoutSessionLog[],
      updatedAt: metaRec.updatedAt,
    });
  }

  async load(): Promise<AppState> {
    const existing = await this.readFullState();
    if (existing) {
      return existing;
    }

    // One-time safe migration from legacy localStorage (keeps legacy key intact as backup!)
    try {
      const legacyRaw = window.localStorage.getItem(LEGACY_STORAGE_KEY);
      if (legacyRaw) {
        const parsed: unknown = JSON.parse(legacyRaw);
        if (isValidStateShape(parsed)) {
          const normalized = normalizeState(parsed);
          this.migratedFlag = true;
          await this.writeFullState(normalized, {
            migratedFromLocalStorage: true,
            legacyRawJson: legacyRaw,
          });
          return normalized;
        }
      }
    } catch (error) {
      console.error('[RE:SET] Legacy localStorage migration failed:', error);
    }

    // First-time visitor: clean real starter workspace with 12 essential recurring tasks (0% progress, NO fake data)
    const starter = createStarterWorkspaceState();
    await this.writeFullState(starter, { migratedFromLocalStorage: false });
    return starter;
  }

  async save(state: AppState): Promise<void> {
    const nextState: AppState = {
      ...state,
      schemaVersion: CURRENT_SCHEMA_VERSION,
      updatedAt: new Date().toISOString(),
    };
    await this.writeFullState(nextState);
  }

  async reset(mode: 'sample' | 'empty'): Promise<AppState> {
    const fresh =
      mode === 'sample'
        ? createSampleWorkspaceState()
        : createStarterWorkspaceState();
    await this.writeFullState(fresh);
    return fresh;
  }

  exportSnapshot(state: AppState): string {
    return JSON.stringify(state, null, 2);
  }

  async importSnapshot(rawJson: string): Promise<AppState> {
    let parsed: unknown;
    try {
      parsed = JSON.parse(rawJson);
    } catch {
      throw new Error('The selected file is not valid JSON.');
    }
    if (!isValidStateShape(parsed)) {
      throw new Error('This file does not match the RE:SET workspace schema.');
    }
    const normalized = normalizeState({
      ...parsed,
      dataOrigin: 'user',
      schemaVersion: CURRENT_SCHEMA_VERSION,
    });
    await this.writeFullState(normalized);
    return normalized;
  }
}
