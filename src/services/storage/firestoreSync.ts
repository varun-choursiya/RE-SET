import {
  collection,
  doc,
  getDoc,
  getDocs,
  writeBatch,
  type WriteBatch,
} from 'firebase/firestore';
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
  WorkoutPlan,
  WorkoutSessionLog,
} from '@/types/domain';
import { getFirebaseDb } from '@/services/firebase/client';
import {
  enqueueOutboxEntry,
  listOutboxEntries,
  removeOutboxEntries,
  type OutboxEntry,
} from '@/services/storage/indexedDbAdapter';
import {
  CURRENT_SCHEMA_VERSION,
  mergePreferencesWithDefaults,
} from '@/services/seed/sampleData';
import { createId } from '@/lib/id';

export type SyncStatusKind =
  | 'local-only'
  | 'synced'
  | 'syncing'
  | 'offline'
  | 'error';

const BATCH_LIMIT = 400; // Firestore max is 500 ops/batch

function stripUndefined<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((item) => stripUndefined(item)) as unknown as T;
  }
  if (value && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value)) {
      if (v !== undefined) {
        out[k] = stripUndefined(v);
      }
    }
    return out as T;
  }
  return value;
}

function userDocRef(uid: string) {
  const db = getFirebaseDb();
  if (!db) throw new Error('Firestore is not configured.');
  return doc(db, 'users', uid);
}

function userColRef(uid: string, name: string) {
  const db = getFirebaseDb();
  if (!db) throw new Error('Firestore is not configured.');
  return collection(db, 'users', uid, name);
}

export async function hasRemoteWorkspace(uid: string): Promise<boolean> {
  const snap = await getDoc(userDocRef(uid));
  return snap.exists();
}

export async function pullFullStateFromCloud(uid: string): Promise<AppState | null> {
  const db = getFirebaseDb();
  if (!db) return null;

  const profileSnap = await getDoc(userDocRef(uid));
  if (!profileSnap.exists()) return null;
  const profileData = profileSnap.data() as Partial<AppState>;

  const [
    tasksSnap,
    routinesSnap,
    habitsSnap,
    dailySnap,
    tracksSnap,
    sessionsSnap,
    projectsSnap,
    workoutPlansSnap,
    workoutSessionsSnap,
  ] = await Promise.all([
    getDocs(userColRef(uid, 'tasks')),
    getDocs(userColRef(uid, 'routines')),
    getDocs(userColRef(uid, 'habits')),
    getDocs(userColRef(uid, 'dailyRecords')),
    getDocs(userColRef(uid, 'growthTracks')),
    getDocs(userColRef(uid, 'studySessions')),
    getDocs(userColRef(uid, 'projects')),
    getDocs(userColRef(uid, 'workoutPlans')),
    getDocs(userColRef(uid, 'workoutSessions')),
  ]);

  const dailyRecords: Record<ISODateKey, DailyRecord> = {};
  for (const d of dailySnap.docs) {
    const rec = d.data() as DailyRecord;
    dailyRecords[d.id] = { ...rec, date: d.id };
  }

  return {
    schemaVersion:
      typeof profileData.schemaVersion === 'number'
        ? profileData.schemaVersion
        : CURRENT_SCHEMA_VERSION,
    dataOrigin: profileData.dataOrigin ?? 'user',
    lastActiveDate: profileData.lastActiveDate ?? '',
    onboarding: profileData.onboarding,
    preferences: mergePreferencesWithDefaults(profileData.preferences),
    tasks: tasksSnap.docs.map((d) => d.data() as TaskItem),
    routines: routinesSnap.docs.map((d) => d.data() as RoutineBlock),
    habits: habitsSnap.docs.map((d) => d.data() as HabitDefinition),
    dailyRecords,
    growthTracks: tracksSnap.docs.map((d) => d.data() as GrowthTrack),
    studySessions: sessionsSnap.docs.map((d) => d.data() as StudySession),
    projects: projectsSnap.docs.map((d) => d.data() as GrowthProject),
    workoutPlans: workoutPlansSnap.docs.map((d) => d.data() as WorkoutPlan),
    workoutSessions: workoutSessionsSnap.docs.map((d) => d.data() as WorkoutSessionLog),
    updatedAt: profileData.updatedAt ?? new Date().toISOString(),
  };
}

async function commitBatches(ops: ((batch: WriteBatch) => void)[]): Promise<void> {
  const db = getFirebaseDb();
  if (!db) throw new Error('Firestore is not configured.');
  for (let i = 0; i < ops.length; i += BATCH_LIMIT) {
    const batch = writeBatch(db);
    for (const apply of ops.slice(i, i + BATCH_LIMIT)) {
      apply(batch);
    }
    await batch.commit();
  }
}

export async function pushFullStateToCloud(
  uid: string,
  state: AppState
): Promise<void> {
  const db = getFirebaseDb();
  if (!db) throw new Error('Firestore is not configured.');
  const nowIso = new Date().toISOString();
  const ops: ((batch: WriteBatch) => void)[] = [];

  ops.push((batch) => {
    batch.set(
      userDocRef(uid),
      stripUndefined({
        schemaVersion: CURRENT_SCHEMA_VERSION,
        dataOrigin: state.dataOrigin,
        lastActiveDate: state.lastActiveDate,
        onboarding: state.onboarding,
        preferences: state.preferences,
        updatedAt: state.updatedAt || nowIso,
      }),
      { merge: true }
    );
  });

  const enqueueCol = <T extends { id: string }>(name: string, items: T[]) => {
    for (const item of items) {
      ops.push((batch) => {
        batch.set(doc(db, 'users', uid, name, item.id), stripUndefined(item));
      });
    }
  };

  enqueueCol('tasks', state.tasks);
  enqueueCol('routines', state.routines);
  enqueueCol('habits', state.habits);
  enqueueCol('growthTracks', state.growthTracks);
  enqueueCol('studySessions', state.studySessions);
  enqueueCol('projects', state.projects);
  enqueueCol('workoutPlans', state.workoutPlans ?? []);
  enqueueCol('workoutSessions', state.workoutSessions ?? []);

  for (const rec of Object.values(state.dailyRecords)) {
    ops.push((batch) => {
      batch.set(doc(db, 'users', uid, 'dailyRecords', rec.date), stripUndefined(rec));
    });
  }

  await commitBatches(ops);
}

/** Last-Write-Wins helper comparing ISO timestamps. */
function newerOf<T extends { id: string }>(
  a: T,
  b: T,
  getTs: (item: T) => string | undefined
): T {
  const tsA = getTs(a) ?? '';
  const tsB = getTs(b) ?? '';
  return tsB.localeCompare(tsA) > 0 ? b : a;
}

function mergeById<T extends { id: string }>(
  local: T[],
  remote: T[],
  getTs: (item: T) => string | undefined
): T[] {
  const map = new Map<string, T>();
  for (const item of remote) map.set(item.id, item);
  for (const item of local) {
    const existing = map.get(item.id);
    map.set(item.id, existing ? newerOf(existing, item, getTs) : item);
  }
  return Array.from(map.values());
}

function mergeDailyRecord(local: DailyRecord, remote: DailyRecord): DailyRecord {
  // Union merge prevents offline multi-device habit/routine check-ins from overwriting each other
  const mergedHabits = Array.from(
    new Set([...remote.completedHabitIds, ...local.completedHabitIds])
  );
  const mergedSteps = Array.from(
    new Set([...remote.completedRoutineStepIds, ...local.completedRoutineStepIds])
  );
  const reflLocalTs = local.reflection.updatedAt ?? '';
  const reflRemoteTs = remote.reflection.updatedAt ?? '';
  const reflection =
    reflLocalTs.localeCompare(reflRemoteTs) >= 0
      ? local.reflection
      : remote.reflection;

  const workout =
    (local.workout.completedAt ?? '').localeCompare(
      remote.workout.completedAt ?? ''
    ) >= 0
      ? { ...remote.workout, ...local.workout, completed: local.workout.completed || remote.workout.completed }
      : { ...local.workout, ...remote.workout, completed: local.workout.completed || remote.workout.completed };

  const meditation =
    (local.meditation.completedAt ?? '').localeCompare(
      remote.meditation.completedAt ?? ''
    ) >= 0
      ? { ...remote.meditation, ...local.meditation, completed: local.meditation.completed || remote.meditation.completed }
      : { ...local.meditation, ...remote.meditation, completed: local.meditation.completed || remote.meditation.completed };

  return {
    date: local.date,
    completedHabitIds: mergedHabits,
    completedRoutineStepIds: mergedSteps,
    waterMl: Math.max(local.waterMl, remote.waterMl),
    waterGoalMl: local.waterGoalMl || remote.waterGoalMl,
    stepsCount: Math.max(local.stepsCount, remote.stepsCount),
    stepsGoal: local.stepsGoal || remote.stepsGoal,
    workout,
    meditation,
    reflection,
  };
}

/** Non-destructive merge combining local & cloud workspaces safely. */
export function mergeWorkspaces(local: AppState, remote: AppState): AppState {
  const dailyRecords: Record<ISODateKey, DailyRecord> = { ...remote.dailyRecords };
  for (const [dateKey, localRec] of Object.entries(local.dailyRecords)) {
    const remoteRec = dailyRecords[dateKey];
    dailyRecords[dateKey] = remoteRec
      ? mergeDailyRecord(localRec, remoteRec)
      : localRec;
  }

  const useLocalMeta = local.updatedAt.localeCompare(remote.updatedAt) >= 0;

  return {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    dataOrigin:
      local.dataOrigin === 'user' || remote.dataOrigin === 'user'
        ? 'user'
        : 'sample',
    lastActiveDate:
      local.lastActiveDate >= remote.lastActiveDate
        ? local.lastActiveDate
        : remote.lastActiveDate,
    onboarding:
      local.onboarding?.completed ? local.onboarding : remote.onboarding ?? local.onboarding,
    preferences: useLocalMeta ? local.preferences : remote.preferences,
    tasks: mergeById(local.tasks, remote.tasks, (t) => t.completedAt ?? t.createdAt),
    routines: mergeById(local.routines, remote.routines, (r) => r.updatedAt),
    habits: mergeById(local.habits, remote.habits, (h) => h.createdAt),
    dailyRecords,
    growthTracks: mergeById(local.growthTracks, remote.growthTracks, () => undefined),
    studySessions: mergeById(
      local.studySessions,
      remote.studySessions,
      (s) => s.createdAt
    ),
    projects: mergeById(local.projects, remote.projects, (p) => p.updatedAt),
    workoutPlans: mergeById(
      local.workoutPlans ?? [],
      remote.workoutPlans ?? [],
      (p) => p.updatedAt
    ),
    workoutSessions: mergeById(
      local.workoutSessions ?? [],
      remote.workoutSessions ?? [],
      (s) => s.finishedAt
    ),
    updatedAt: new Date().toISOString(),
  };
}

/**
 * Enqueues incremental entity deltas comparing previous and next AppState
 * so reflection keystrokes never rewrite tasks/habits/routines.
 */
export async function queueIncrementalDiff(
  ownerUid: string,
  prev: AppState,
  next: AppState
): Promise<void> {
  const nowIso = new Date().toISOString();
  const entries: OutboxEntry[] = [];

  if (
    prev.preferences !== next.preferences ||
    prev.lastActiveDate !== next.lastActiveDate ||
    prev.dataOrigin !== next.dataOrigin ||
    prev.onboarding !== next.onboarding
  ) {
    entries.push({
      id: createId('obx'),
      ownerUid,
      collection: 'profile',
      docId: ownerUid,
      op: 'upsert',
      payload: stripUndefined({
        schemaVersion: CURRENT_SCHEMA_VERSION,
        dataOrigin: next.dataOrigin,
        lastActiveDate: next.lastActiveDate,
        onboarding: next.onboarding,
        preferences: next.preferences,
        updatedAt: nowIso,
      }),
      clientUpdatedAt: nowIso,
    });
  }

  const diffArray = <T extends { id: string }>(
    col: OutboxEntry['collection'],
    oldArr: T[],
    newArr: T[]
  ) => {
    const oldMap = new Map(oldArr.map((item) => [item.id, item]));
    const newMap = new Map(newArr.map((item) => [item.id, item]));
    for (const [id, item] of newMap) {
      if (oldMap.get(id) !== item) {
        entries.push({
          id: createId('obx'),
          ownerUid,
          collection: col,
          docId: id,
          op: 'upsert',
          payload: stripUndefined(item) as unknown as Record<string, unknown>,
          clientUpdatedAt: nowIso,
        });
      }
    }
    for (const id of oldMap.keys()) {
      if (!newMap.has(id)) {
        entries.push({
          id: createId('obx'),
          ownerUid,
          collection: col,
          docId: id,
          op: 'delete',
          payload: {},
          clientUpdatedAt: nowIso,
        });
      }
    }
  };

  diffArray('tasks', prev.tasks, next.tasks);
  diffArray('routines', prev.routines, next.routines);
  diffArray('habits', prev.habits, next.habits);
  diffArray('growthTracks', prev.growthTracks, next.growthTracks);
  diffArray('studySessions', prev.studySessions, next.studySessions);
  diffArray('projects', prev.projects, next.projects);
  diffArray('workoutPlans', prev.workoutPlans ?? [], next.workoutPlans ?? []);
  diffArray('workoutSessions', prev.workoutSessions ?? [], next.workoutSessions ?? []);

  for (const [dateKey, rec] of Object.entries(next.dailyRecords)) {
    if (prev.dailyRecords[dateKey] !== rec) {
      entries.push({
        id: createId('obx'),
        ownerUid,
        collection: 'dailyRecords',
        docId: dateKey,
        op: 'upsert',
        payload: stripUndefined(rec) as unknown as Record<string, unknown>,
        clientUpdatedAt: nowIso,
      });
    }
  }

  for (const entry of entries) {
    await enqueueOutboxEntry(entry);
  }
}

export async function flushOutboxToCloud(uid: string): Promise<number> {
  const db = getFirebaseDb();
  if (!db) return 0;

  const pending = await listOutboxEntries(uid);
  if (pending.length === 0) return 0;

  // Deduplicate by (collection, docId) keeping latest entry
  const latestByKey = new Map<string, OutboxEntry>();
  const allIds: string[] = [];
  for (const entry of pending) {
    allIds.push(entry.id);
    latestByKey.set(`${entry.collection}:${entry.docId}`, entry);
  }

  const ops: ((batch: WriteBatch) => void)[] = [];
  for (const entry of latestByKey.values()) {
    if (entry.collection === 'profile') {
      ops.push((batch) => {
        batch.set(userDocRef(uid), entry.payload, { merge: true });
      });
      continue;
    }
    const targetRef = doc(db, 'users', uid, entry.collection, entry.docId);
    if (entry.op === 'delete') {
      ops.push((batch) => batch.delete(targetRef));
    } else {
      ops.push((batch) => batch.set(targetRef, entry.payload, { merge: true }));
    }
  }

  await commitBatches(ops);
  await removeOutboxEntries(allIds);
  return latestByKey.size;
}
