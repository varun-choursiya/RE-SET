import type {
  AppState,
  DailyProgressSummary,
  DailyRecord,
  GrowthProject,
  ISODateKey,
  RoutineBlock,
  StreakInfo,
  StudySession,
  TaskItem,
  UserPreferences,
} from '@/types/domain';
import { addDays, getRecentDateKeys, getWeekdayIndex } from '@/lib/date';

export function createEmptyDailyRecord(
  date: ISODateKey,
  preferences: UserPreferences
): DailyRecord {
  return {
    date,
    completedRoutineStepIds: [],
    completedHabitIds: [],
    waterMl: 0,
    waterGoalMl: preferences.waterGoalMl,
    stepsCount: 0,
    stepsGoal: preferences.stepsGoal,
    walkingMinutes: 0,
    walkingGoalMinutes: preferences.walkingGoalMinutes ?? 40,
    sleep: {
      intendedBedtime: preferences.intendedBedtime ?? '22:30',
      intendedWakeTime: preferences.intendedWakeTime ?? '06:30',
    },
    workout: {
      completed: false,
      type: 'Strength & Mobility',
      durationMinutes: 40,
      intensity: 'moderate',
    },
    meditation: {
      completed: false,
      durationMinutes: 12,
      style: 'Breath awareness',
    },
    reflection: {
      mood: null,
      gratitude: '',
      highlight: '',
      tomorrowIntent: '',
    },
  };
}

export function isRoutineScheduledForDate(
  routine: RoutineBlock,
  dateKey: ISODateKey
): boolean {
  const day = getWeekdayIndex(dateKey);
  switch (routine.recurrence) {
    case 'daily':
      return true;
    case 'weekdays':
      return day >= 1 && day <= 5;
    case 'weekends':
      return day === 0 || day === 6;
    case 'custom':
      return (routine.customDays ?? []).includes(day);
    default:
      return true;
  }
}

export function getScheduledRoutinesForDate(
  routines: RoutineBlock[],
  dateKey: ISODateKey
): RoutineBlock[] {
  return routines
    .filter((r) => isRoutineScheduledForDate(r, dateKey))
    .sort((a, b) => a.startTime.localeCompare(b.startTime));
}

export function getTasksForDate(tasks: TaskItem[], dateKey: ISODateKey): TaskItem[] {
  return tasks.filter((t) => t.date === dateKey);
}

export function calculateDailyProgress(
  state: AppState,
  dateKey: ISODateKey
): DailyProgressSummary {
  const record =
    state.dailyRecords[dateKey] ??
    createEmptyDailyRecord(dateKey, state.preferences);
  const activeHabits = state.habits.filter((h) => !h.archived);
  const dateTasks = getTasksForDate(state.tasks, dateKey);
  const scheduledRoutines = getScheduledRoutinesForDate(state.routines, dateKey);

  const scheduledStepIds = scheduledRoutines.flatMap((r) =>
    r.steps
      .filter((s) => s.enabled !== false && !s.isSleepTracking)
      .map((s) => s.id)
  );
  const routineCompleted = scheduledStepIds.filter((id) =>
    record.completedRoutineStepIds.includes(id)
  ).length;

  const habitsCompleted = activeHabits.filter((h) =>
    record.completedHabitIds.includes(h.id)
  ).length;

  const tasksCompleted = dateTasks.filter((t) => t.completed).length;

  // Wellness checkpoints: hydration goal, steps goal, workout, meditation
  const hydrationMet = record.waterGoalMl > 0 && record.waterMl >= record.waterGoalMl;
  const stepsMet = record.stepsGoal > 0 && record.stepsCount >= record.stepsGoal;
  const wellnessCompleted =
    (hydrationMet ? 1 : 0) +
    (stepsMet ? 1 : 0) +
    (record.workout.completed ? 1 : 0) +
    (record.meditation.completed ? 1 : 0);
  const wellnessTotal = 4;

  const totalCount =
    dateTasks.length +
    scheduledStepIds.length +
    activeHabits.length +
    wellnessTotal;
  const completedCount =
    tasksCompleted + routineCompleted + habitsCompleted + wellnessCompleted;

  const percentage =
    totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

  return {
    completedCount,
    totalCount,
    percentage,
    breakdown: {
      tasks: { completed: tasksCompleted, total: dateTasks.length },
      routines: { completed: routineCompleted, total: scheduledStepIds.length },
      habits: { completed: habitsCompleted, total: activeHabits.length },
      wellness: { completed: wellnessCompleted, total: wellnessTotal },
    },
  };
}

export function calculateHabitStreak(
  habitId: string,
  dailyRecords: Record<ISODateKey, DailyRecord>,
  todayKey: ISODateKey
): StreakInfo {
  // Current streak: count backwards from today (or yesterday if today isn't checked yet)
  let current = 0;
  let cursor = todayKey;

  if (!dailyRecords[cursor]?.completedHabitIds.includes(habitId)) {
    cursor = addDays(cursor, -1);
  }

  for (let i = 0; i < 365; i += 1) {
    if (dailyRecords[cursor]?.completedHabitIds.includes(habitId)) {
      current += 1;
      cursor = addDays(cursor, -1);
    } else {
      break;
    }
  }

  // Longest streak across all stored historical dates
  const sortedDates = Object.keys(dailyRecords)
    .filter((date) => dailyRecords[date]?.completedHabitIds.includes(habitId))
    .sort();

  let longest = 0;
  let run = 0;
  let prevDate: ISODateKey | null = null;

  for (const date of sortedDates) {
    if (prevDate && addDays(prevDate, 1) === date) {
      run += 1;
    } else {
      run = 1;
    }
    if (run > longest) longest = run;
    prevDate = date;
  }

  return { current, longest };
}

export function calculateHabitCompletionRate(
  habitId: string,
  dailyRecords: Record<ISODateKey, DailyRecord>,
  endDateKey: ISODateKey,
  days: number
): { completed: number; total: number; rate: number } {
  const keys = getRecentDateKeys(endDateKey, days);
  const completed = keys.filter((key) =>
    dailyRecords[key]?.completedHabitIds.includes(habitId)
  ).length;
  return {
    completed,
    total: days,
    rate: days > 0 ? Math.round((completed / days) * 100) : 0,
  };
}

export function calculateRoutineProgress(
  routine: RoutineBlock,
  completedStepIds: string[]
): { completed: number; total: number; percentage: number } {
  const countableSteps = routine.steps.filter(
    (step) => step.enabled !== false && !step.isSleepTracking
  );
  const total = countableSteps.length;
  const completed = countableSteps.filter((step) =>
    completedStepIds.includes(step.id)
  ).length;
  return {
    completed,
    total,
    percentage: total > 0 ? Math.round((completed / total) * 100) : 0,
  };
}

export function calculateOverallHabitConsistency(
  state: AppState,
  endDateKey: ISODateKey,
  days: number
): number {
  const activeHabits = state.habits.filter((h) => !h.archived);
  if (activeHabits.length === 0 || days <= 0) return 0;
  const keys = getRecentDateKeys(endDateKey, days);
  const possible = activeHabits.length * keys.length;
  let completed = 0;
  for (const key of keys) {
    const rec = state.dailyRecords[key];
    if (!rec) continue;
    for (const habit of activeHabits) {
      if (rec.completedHabitIds.includes(habit.id)) {
        completed += 1;
      }
    }
  }
  return possible > 0 ? Math.round((completed / possible) * 100) : 0;
}

export function calculateStudyHoursInRange(
  sessions: StudySession[],
  endDateKey: ISODateKey,
  days: number,
  trackId?: string
): number {
  const keySet = new Set(getRecentDateKeys(endDateKey, days));
  const totalMinutes = sessions
    .filter((s) => keySet.has(s.date) && (!trackId || s.trackId === trackId))
    .reduce((sum, s) => sum + s.durationMinutes, 0);
  return Math.round((totalMinutes / 60) * 10) / 10;
}

export function calculateProjectProgress(project: GrowthProject): {
  completed: number;
  total: number;
  percentage: number;
} {
  const total = project.milestones.length;
  const completed = project.milestones.filter((m) => m.completed).length;
  return {
    completed,
    total,
    percentage: total > 0 ? Math.round((completed / total) * 100) : 0,
  };
}

export interface RangeInsightPoint {
  dateKey: ISODateKey;
  label: string;
  habitRate: number;
  learningHours: number;
  workoutMinutes: number;
  waterLiters: number;
  waterGoalLiters: number;
  stepsCount: number;
  overallCompletion: number;
}

export function buildInsightSeries(
  state: AppState,
  endDateKey: ISODateKey,
  days: number
): RangeInsightPoint[] {
  const activeHabits = state.habits.filter((h) => !h.archived);
  const dateKeys = getRecentDateKeys(endDateKey, days);

  return dateKeys.map((dateKey) => {
    const rec = state.dailyRecords[dateKey];
    const habitsDone = rec
      ? activeHabits.filter((h) => rec.completedHabitIds.includes(h.id)).length
      : 0;
    const habitRate =
      activeHabits.length > 0
        ? Math.round((habitsDone / activeHabits.length) * 100)
        : 0;

    const learningMinutes = state.studySessions
      .filter((s) => s.date === dateKey)
      .reduce((sum, s) => sum + s.durationMinutes, 0);

    const workoutMinutes = rec?.workout.completed ? rec.workout.durationMinutes : 0;
    const waterLiters = rec ? Math.round((rec.waterMl / 1000) * 100) / 100 : 0;
    const waterGoalLiters = rec
      ? Math.round((rec.waterGoalMl / 1000) * 100) / 100
      : Math.round((state.preferences.waterGoalMl / 1000) * 100) / 100;

    const overallCompletion = rec
      ? calculateDailyProgress(state, dateKey).percentage
      : 0;

    const shortLabel =
      days === 1
        ? 'Today'
        : days <= 7
          ? new Date(
              Number(dateKey.slice(0, 4)),
              Number(dateKey.slice(5, 7)) - 1,
              Number(dateKey.slice(8, 10))
            ).toLocaleDateString('en-US', { weekday: 'short' })
          : dateKey.slice(5); // MM-DD

    return {
      dateKey,
      label: shortLabel,
      habitRate,
      learningHours: Math.round((learningMinutes / 60) * 100) / 100,
      workoutMinutes,
      waterLiters,
      waterGoalLiters,
      stepsCount: rec?.stepsCount ?? 0,
      overallCompletion,
    };
  });
}

export function calculateAverageWaterMl(
  state: AppState,
  endDateKey: ISODateKey,
  days: number
): number {
  const keys = getRecentDateKeys(endDateKey, days);
  const recorded = keys
    .map((key) => state.dailyRecords[key]?.waterMl)
    .filter((v): v is number => typeof v === 'number');
  if (recorded.length === 0) return 0;
  return Math.round(recorded.reduce((sum, v) => sum + v, 0) / recorded.length);
}

export function calculateWorkoutStats(
  state: AppState,
  endDateKey: ISODateKey,
  days: number
): { sessions: number; totalMinutes: number; avgMinutes: number } {
  const keys = getRecentDateKeys(endDateKey, days);
  let sessions = 0;
  let totalMinutes = 0;
  for (const key of keys) {
    const workout = state.dailyRecords[key]?.workout;
    if (workout?.completed) {
      sessions += 1;
      totalMinutes += workout.durationMinutes;
    }
  }
  return {
    sessions,
    totalMinutes,
    avgMinutes: sessions > 0 ? Math.round(totalMinutes / sessions) : 0,
  };
}
