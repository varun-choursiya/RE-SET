import type { AppState, ISODateKey } from '@/types/domain';
import {
  createEmptyDailyRecord,
  getScheduledRoutinesForDate,
  getTasksForDate,
} from '@/lib/calculations';
import { hasReminderFired } from '@/services/notifications/notificationService';
import { getScheduledWorkoutForDate } from '@/lib/workoutAnalytics';

export type ReminderCategory =
  | 'routine'
  | 'habit'
  | 'water'
  | 'workout'
  | 'meditation'
  | 'task';

export interface ScheduledReminder {
  dedupKey: string;
  category: ReminderCategory;
  title: string;
  body: string;
  triggerMinutes: number; // minutes from midnight (0..1439)
  timeLabel: string; // HH:mm
}

export function parseTimeToMinutes(time24: string): number | null {
  const match = /^(\d{1,2}):(\d{2})$/.exec(time24.trim());
  if (!match) return null;
  const h = Number(match[1]);
  const m = Number(match[2]);
  if (Number.isNaN(h) || Number.isNaN(m) || h < 0 || h > 23 || m < 0 || m > 59) {
    return null;
  }
  return h * 60 + m;
}

export function minutesToTime24(minutes: number): string {
  const clamped = Math.max(0, Math.min(1439, Math.round(minutes)));
  const h = Math.floor(clamped / 60);
  const m = clamped % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function getCurrentMinutesOfDay(now: Date = new Date()): number {
  return now.getHours() * 60 + now.getMinutes();
}

/**
 * Generates every active, uncompleted reminder scheduled for `todayKey`
 * respecting the global toggle and each category's toggle.
 */
export function buildTodayReminderPlan(
  state: AppState,
  todayKey: ISODateKey
): ScheduledReminder[] {
  const settings = state.preferences.notifications;
  if (!settings.globalEnabled) return [];

  const record =
    state.dailyRecords[todayKey] ??
    createEmptyDailyRecord(todayKey, state.preferences);
  const reminders: ScheduledReminder[] = [];

  // 1. Daily Routine Reminders
  if (settings.routineReminders.enabled) {
    const scheduledRoutines = getScheduledRoutinesForDate(state.routines, todayKey);
    for (const routine of scheduledRoutines) {
      if (!routine.reminderEnabled) continue;
      const hasRemainingSteps = routine.steps.some(
        (step) => !record.completedRoutineStepIds.includes(step.id)
      );
      if (!hasRemainingSteps) continue;
      const timeStr = routine.reminderTime ?? routine.startTime;
      const mins = parseTimeToMinutes(timeStr);
      if (mins === null) continue;
      reminders.push({
        dedupKey: `routine:${routine.id}:${timeStr}`,
        category: 'routine',
        title: `Routine · ${routine.title}`,
        body: `Time to begin your ${routine.period} ritual (${routine.steps.length} steps).`,
        triggerMinutes: mins,
        timeLabel: timeStr,
      });
    }
  }

  // 2. Habit Reminders
  if (settings.habitReminders.enabled) {
    const activeHabits = state.habits.filter((h) => !h.archived);
    for (const habit of activeHabits) {
      if (record.completedHabitIds.includes(habit.id)) continue;
      if (habit.reminderEnabled === false) continue;
      const timeStr =
        habit.reminderTime ?? habit.preferredTime ?? settings.habitReminders.defaultTime;
      const mins = parseTimeToMinutes(timeStr);
      if (mins === null) continue;
      reminders.push({
        dedupKey: `habit:${habit.id}:${timeStr}`,
        category: 'habit',
        title: `Habit · ${habit.title}`,
        body: habit.description ?? 'A quiet promise to keep today.',
        triggerMinutes: mins,
        timeLabel: timeStr,
      });
    }
  }

  // 3. Water Intake Reminders (deterministic interval slots within window)
  if (settings.waterReminders.enabled && record.waterMl < record.waterGoalMl) {
    const startMins = parseTimeToMinutes(settings.waterReminders.startTime);
    const endMins = parseTimeToMinutes(settings.waterReminders.endTime);
    const interval = Math.max(30, Math.min(360, settings.waterReminders.intervalMinutes));
    if (startMins !== null && endMins !== null && endMins >= startMins) {
      const remainingMl = Math.max(0, record.waterGoalMl - record.waterMl);
      for (let slot = startMins; slot <= endMins; slot += interval) {
        const slotTime = minutesToTime24(slot);
        reminders.push({
          dedupKey: `water:${slotTime}`,
          category: 'water',
          title: 'Hydration reminder',
          body: `Take a calm sip of water — ${remainingMl} ml left for today's goal.`,
          triggerMinutes: slot,
          timeLabel: slotTime,
        });
      }
    }
  }

  // 4. Workout Reminder (respects active Workout Plan schedule + rest days!)
  if (settings.workoutReminders.enabled && !record.workout.completed) {
    const scheduled = getScheduledWorkoutForDate(state.workoutPlans, todayKey);
    if (scheduled && scheduled.day.isRestDay) {
      // Rest day — skip workout reminder cleanly
    } else if (scheduled && scheduled.plan.reminderEnabled && scheduled.plan.reminderTime) {
      const mins = parseTimeToMinutes(scheduled.plan.reminderTime);
      if (mins !== null) {
        reminders.push({
          dedupKey: `workout:plan:${scheduled.plan.id}:${scheduled.plan.reminderTime}`,
          category: 'workout',
          title: `Workout · ${scheduled.day.label}`,
          body: `${scheduled.plan.name} (${scheduled.day.exercises.length} exercises scheduled today).`,
          triggerMinutes: mins,
          timeLabel: scheduled.plan.reminderTime,
        });
      }
    } else {
      const mins = parseTimeToMinutes(settings.workoutReminders.time);
      if (mins !== null) {
        reminders.push({
          dedupKey: `workout:${settings.workoutReminders.time}`,
          category: 'workout',
          title: 'Movement & workout',
          body: `${record.workout.type} (${record.workout.durationMinutes} min) is still open today.`,
          triggerMinutes: mins,
          timeLabel: settings.workoutReminders.time,
        });
      }
    }
  }

  // 5. Meditation Reminder
  if (settings.meditationReminders.enabled && !record.meditation.completed) {
    const mins = parseTimeToMinutes(settings.meditationReminders.time);
    if (mins !== null) {
      reminders.push({
        dedupKey: `meditation:${settings.meditationReminders.time}`,
        category: 'meditation',
        title: 'Time for stillness',
        body: `Pause for ${record.meditation.durationMinutes} min of ${record.meditation.style.toLowerCase()}.`,
        triggerMinutes: mins,
        timeLabel: settings.meditationReminders.time,
      });
    }
  }

  // 6. Task Deadline Reminders
  if (settings.taskDeadlineReminders.enabled) {
    const lead = Math.max(0, Math.min(180, settings.taskDeadlineReminders.leadMinutes));
    const todayTasks = getTasksForDate(state.tasks, todayKey);
    for (const task of todayTasks) {
      if (task.completed || !task.dueTime) continue;
      const dueMins = parseTimeToMinutes(task.dueTime);
      if (dueMins === null) continue;
      const triggerMins = Math.max(0, dueMins - lead);
      const triggerStr = minutesToTime24(triggerMins);
      reminders.push({
        dedupKey: `task:${task.id}:${task.dueTime}:lead${lead}`,
        category: 'task',
        title:
          lead > 0
            ? `Task due in ${lead} min`
            : 'Task deadline reached',
        body: `${task.title} (due ${task.dueTime})`,
        triggerMinutes: triggerMins,
        timeLabel: triggerStr,
      });
    }
  }

  return reminders.sort((a, b) => a.triggerMinutes - b.triggerMinutes);
}

/**
 * Returns due reminders within a 2-minute trigger window that have NOT already
 * fired on `todayKey` (dedup persisted across reloads).
 */
export function getDueReminders(
  state: AppState,
  todayKey: ISODateKey,
  now: Date = new Date()
): ScheduledReminder[] {
  const nowMins = getCurrentMinutesOfDay(now);
  const plan = buildTodayReminderPlan(state, todayKey);
  return plan.filter((item) => {
    const delta = nowMins - item.triggerMinutes;
    if (delta < 0 || delta > 1) return false;
    return !hasReminderFired(todayKey, item.dedupKey);
  });
}

export function getUpcomingReminders(
  state: AppState,
  todayKey: ISODateKey,
  now: Date = new Date(),
  limit: number = 6
): ScheduledReminder[] {
  const nowMins = getCurrentMinutesOfDay(now);
  return buildTodayReminderPlan(state, todayKey)
    .filter(
      (item) =>
        item.triggerMinutes >= nowMins && !hasReminderFired(todayKey, item.dedupKey)
    )
    .slice(0, limit);
}
