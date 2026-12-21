import type { AppState, ISODateKey } from '@/types/domain';
import {
  calculateDailyProgress,
  createEmptyDailyRecord,
  getScheduledRoutinesForDate,
  getTasksForDate,
} from '@/lib/calculations';
import { calculateSleepDuration } from '@/lib/schedule';
import { ResetWidgets, isNativeAndroid } from '@/services/native/bridge';

function shortNonSensitiveHash(uid: string): string {
  let h = 2166136261;
  for (let i = 0; i < uid.length; i += 1) {
    h ^= uid.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(16);
}

/**
 * Sends a sanitized, credential-free daily snapshot to the native Jetpack Glance
 * Android home-screen widgets via Capacitor bridge.
 * Never includes auth tokens, passwords, emails, or demo data.
 */
export async function syncAndroidWidgetsSnapshot(
  uid: string,
  state: AppState,
  todayKey: ISODateKey
): Promise<void> {
  if (!isNativeAndroid()) return;
  if (state.dataOrigin === 'sample') {
    await ResetWidgets.clearSnapshot();
    return;
  }

  const record =
    state.dailyRecords[todayKey] ??
    createEmptyDailyRecord(todayKey, state.preferences);
  const progress = calculateDailyProgress(state, todayKey);
  const remainingCount = Math.max(0, progress.totalCount - progress.completedCount);

  const standaloneTasks = getTasksForDate(state.tasks, todayKey).map((t) => ({
    id: t.id,
    kind: 'task' as const,
    title: t.title,
    completed: t.completed,
    timeLabel: t.dueTime,
  }));

  const scheduledRoutines = getScheduledRoutinesForDate(state.routines, todayKey);
  const routineSteps = scheduledRoutines.flatMap((r) =>
    r.steps
      .filter((s) => s.enabled !== false && !s.isSleepTracking)
      .map((s) => ({
        id: s.id,
        kind: 'step' as const,
        title: s.title,
        completed: record.completedRoutineStepIds.includes(s.id),
        timeLabel: s.startTime,
      }))
  );

  // Show today's tasks first (so completing any task immediately reflects with a green check),
  // followed by scheduled routine anchors.
  const todayTasks = [...standaloneTasks, ...routineSteps].slice(0, 6);

  const sleep = record.sleep;
  const sleepLabel =
    sleep?.intendedBedtime && sleep?.intendedWakeTime
      ? calculateSleepDuration(sleep.intendedBedtime, sleep.intendedWakeTime).label
      : null;

  try {
    await ResetWidgets.updateSnapshot({
      userIdHash: shortNonSensitiveHash(uid),
      dateKey: todayKey,
      percentage: progress.percentage,
      completedCount: progress.completedCount,
      remainingCount,
      totalCount: progress.totalCount,
      waterMl: record.waterMl,
      waterGoalMl: record.waterGoalMl,
      stepsCount: record.stepsCount > 0 ? record.stepsCount : null,
      stepsGoal: record.stepsGoal,
      workoutCompleted: record.workout.completed,
      workoutLabel: record.workout.completed ? record.workout.type : 'Pending',
      sleepLabel,
      todayTasks,
      updatedAt: new Date().toISOString(),
    });
  } catch (err) {
    console.warn('[RE:SET] Widget snapshot sync skipped:', err);
  }
}

/** Clears cached widget data immediately on explicit logout for account privacy. */
export async function clearAndroidWidgetsSnapshot(): Promise<void> {
  if (!isNativeAndroid()) return;
  try {
    await ResetWidgets.clearSnapshot();
  } catch {
    // Ignore on non-widget builds
  }
}
