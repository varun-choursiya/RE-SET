import type { RoutineBlock } from '@/types/domain';
import { formatTimeLabel } from '@/lib/date';
import {
  minutesToTime24,
  parseTimeToMinutes,
} from '@/services/notifications/reminderScheduler';

export interface ScheduleOverlapWarning {
  firstTitle: string;
  firstRange: string;
  secondTitle: string;
  secondRange: string;
  message: string;
}

interface ScheduledSlot {
  id: string;
  title: string;
  start: number;
  end: number;
}

/**
 * Calculates estimated sleep duration between bedtime and wake-up time (handles overnight crossing).
 */
export function calculateSleepDuration(
  bedtime: string,
  wakeTime: string
): { totalMinutes: number; hours: number; minutes: number; label: string } {
  const bed = parseTimeToMinutes(bedtime);
  const wake = parseTimeToMinutes(wakeTime);
  if (bed === null || wake === null) {
    return { totalMinutes: 0, hours: 0, minutes: 0, label: '—' };
  }
  let diff = wake - bed;
  if (diff <= 0) diff += 24 * 60;
  const hours = Math.floor(diff / 60);
  const minutes = diff % 60;
  return {
    totalMinutes: diff,
    hours,
    minutes,
    label: minutes > 0 ? `${hours}h ${minutes}m` : `${hours}h`,
  };
}

/**
 * Detects overlapping enabled activities across all routines that have explicit
 * startTime and durationMinutes > 0. Never silently modifies schedules.
 */
export function detectScheduleOverlaps(
  routines: RoutineBlock[]
): ScheduleOverlapWarning[] {
  const slots: ScheduledSlot[] = [];

  for (const routine of routines) {
    let cursor = parseTimeToMinutes(routine.startTime);
    for (const step of routine.steps) {
      if (step.enabled === false || step.isSleepTracking) continue;
      const stepStart = step.startTime
        ? parseTimeToMinutes(step.startTime)
        : cursor;
      const duration = Math.max(0, step.durationMinutes || 0);
      if (stepStart !== null && duration > 0) {
        slots.push({
          id: `${routine.id}:${step.id}`,
          title: step.title || routine.title,
          start: stepStart,
          end: stepStart + duration,
        });
        cursor = stepStart + duration;
      }
    }
  }

  const sorted = [...slots].sort((a, b) => a.start - b.start);
  const warnings: ScheduleOverlapWarning[] = [];

  for (let i = 0; i < sorted.length; i += 1) {
    const a = sorted[i];
    for (let j = i + 1; j < sorted.length; j += 1) {
      const b = sorted[j];
      if (b.start >= a.end) break;
      const firstRange = `${formatTimeLabel(minutesToTime24(a.start % 1440))}–${formatTimeLabel(minutesToTime24(a.end % 1440))}`;
      const secondRange = `${formatTimeLabel(minutesToTime24(b.start % 1440))}–${formatTimeLabel(minutesToTime24(b.end % 1440))}`;
      warnings.push({
        firstTitle: a.title,
        firstRange,
        secondTitle: b.title,
        secondRange,
        message: `${a.title} (${firstRange}) overlaps with ${b.title} (${secondRange}).`,
      });
    }
  }

  return warnings;
}
