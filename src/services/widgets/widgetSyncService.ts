import type { AppState, ISODateKey, RoutinePeriod } from '@/types/domain';
import {
  calculateDailyProgress,
  createEmptyDailyRecord,
  getScheduledRoutinesForDate,
} from '@/lib/calculations';
import { calculateSleepDuration } from '@/lib/schedule';
import {
  ResetWidgets,
  isNativeAndroid,
  type WidgetRoutinePeriod,
  type WidgetSnapshotTask,
} from '@/services/native/bridge';

function shortNonSensitiveHash(uid: string): string {
  let h = 2166136261;
  for (let i = 0; i < uid.length; i += 1) {
    h ^= uid.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(16);
}

/**
 * Maps an HH:mm custom time into the exact RE:SET widget window:
 * - 07:00 – 11:59 -> morning
 * - 12:00 – 16:59 -> afternoon
 * - 17:00 – 20:59 -> evening
 * - 21:00 – 06:59 -> night
 */
export function resolveWidgetPeriodFromTime(timeLabel?: string): WidgetRoutinePeriod | null {
  if (!timeLabel) return null;
  const m = /^(\d{1,2}):(\d{2})$/.exec(timeLabel.trim());
  if (!m) return null;
  const hour = Number(m[1]);
  if (Number.isNaN(hour) || hour < 0 || hour > 23) return null;
  if (hour >= 7 && hour <= 11) return 'morning';
  if (hour >= 12 && hour <= 16) return 'afternoon';
  if (hour >= 17 && hour <= 20) return 'evening';
  return 'night';
}

function mapRoutinePeriodToWidgetPeriod(period: RoutinePeriod): WidgetRoutinePeriod {
  switch (period) {
    case 'morning':
      return 'morning';
    case 'learning-productivity':
    case 'afternoon':
      return 'afternoon';
    case 'evening':
      return 'evening';
    case 'sleep-recovery':
      return 'night';
    default:
      return 'morning';
  }
}

/**
 * Sends a sanitized, credential-free daily snapshot with ALL scheduled routine
 * items bucketed by the user's customized local timings (or routine period).
 * The native Glance widget dynamically picks Morning / Afternoon / Evening / Night
 * using the device's current local time.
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

  const scheduledRoutines = getScheduledRoutinesForDate(state.routines, todayKey);
  const routineItems: WidgetSnapshotTask[] = scheduledRoutines.flatMap((r) =>
    r.steps
      .filter((s) => s.enabled !== false && !s.isSleepTracking)
      .map((s) => {
        const effectiveTime = s.startTime?.trim() || r.startTime?.trim() || undefined;
        const resolvedPeriod =
          resolveWidgetPeriodFromTime(s.startTime) ??
          mapRoutinePeriodToWidgetPeriod(r.period);
        return {
          id: s.id,
          kind: 'step' as const,
          title: s.title,
          completed: record.completedRoutineStepIds.includes(s.id),
          timeLabel: effectiveTime,
          period: resolvedPeriod,
        };
      })
  );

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
      sleepLabel,
      todayTasks: routineItems,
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
