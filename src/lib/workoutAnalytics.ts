import type {
  ISODateKey,
  WorkoutDayPlan,
  WorkoutPlan,
  WorkoutSessionLog,
} from '@/types/domain';
import { getWeekdayIndex } from '@/lib/date';

export const FITNESS_GOAL_LABELS: Record<WorkoutPlan['goal'], string> = {
  'muscle-building': 'Muscle Building',
  'fat-loss': 'Fat Loss',
  strength: 'Strength',
  endurance: 'Endurance',
  'general-fitness': 'General Fitness',
  flexibility: 'Flexibility',
};

export const MUSCLE_GROUP_LABELS = {
  chest: 'Chest',
  back: 'Back',
  shoulders: 'Shoulders',
  biceps: 'Biceps',
  triceps: 'Triceps',
  legs: 'Legs',
  'abs-core': 'Abs / Core',
  'full-body': 'Full Body',
  cardio: 'Cardio',
} as const;

export const WEEKDAY_NAMES = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
] as const;

export function getScheduledWorkoutForDate(
  plans: WorkoutPlan[] | undefined,
  dateKey: ISODateKey
): { plan: WorkoutPlan; day: WorkoutDayPlan } | null {
  if (!plans || plans.length === 0) return null;
  const activePlan = plans.find((p) => p.isActive);
  if (!activePlan) return null;
  const weekday = getWeekdayIndex(dateKey);
  const day = activePlan.schedule.find((d) => d.weekday === weekday);
  if (!day) return null;
  return { plan: activePlan, day };
}

export function formatDurationClock(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export interface ExercisePR {
  exerciseName: string;
  type: 'reps' | 'time' | 'distance';
  maxWeightKg: number;
  maxReps: number;
  bestVolumeKg: number;
  bestDurationSeconds: number;
  bestDistanceKm: number;
  lastDate: ISODateKey;
}

export function calculateExercisePRs(
  sessions: WorkoutSessionLog[]
): ExercisePR[] {
  const map = new Map<string, ExercisePR>();
  const sorted = [...sessions].sort((a, b) => a.date.localeCompare(b.date));

  for (const session of sorted) {
    for (const ex of session.exercises) {
      if (ex.skipped) continue;
      const key = ex.name.trim().toLowerCase();
      if (!key) continue;
      const existing =
        map.get(key) ?? {
          exerciseName: ex.name.trim(),
          type: ex.type,
          maxWeightKg: 0,
          maxReps: 0,
          bestVolumeKg: 0,
          bestDurationSeconds: 0,
          bestDistanceKm: 0,
          lastDate: session.date,
        };

      for (const s of ex.sets) {
        if (!s.completed) continue;
        const w = s.weightKg ?? 0;
        const r = s.reps ?? 0;
        const d = s.durationSeconds ?? 0;
        const dist = s.distanceKm ?? 0;
        if (w > existing.maxWeightKg) existing.maxWeightKg = w;
        if (r > existing.maxReps) existing.maxReps = r;
        if (w * r > existing.bestVolumeKg) existing.bestVolumeKg = w * r;
        if (d > existing.bestDurationSeconds) existing.bestDurationSeconds = d;
        if (dist > existing.bestDistanceKm) existing.bestDistanceKm = dist;
      }
      existing.lastDate = session.date;
      map.set(key, existing);
    }
  }

  return Array.from(map.values()).sort((a, b) =>
    a.exerciseName.localeCompare(b.exerciseName)
  );
}

export interface ExerciseHistoryPoint {
  date: ISODateKey;
  label: string;
  maxWeightKg: number;
  totalVolumeKg: number;
  maxReps: number;
  totalDurationMinutes: number;
  totalDistanceKm: number;
}

export function getExerciseHistorySeries(
  sessions: WorkoutSessionLog[],
  exerciseName: string
): ExerciseHistoryPoint[] {
  const target = exerciseName.trim().toLowerCase();
  const points: ExerciseHistoryPoint[] = [];

  const sorted = [...sessions].sort((a, b) => a.date.localeCompare(b.date));
  for (const session of sorted) {
    const matches = session.exercises.filter(
      (ex) => !ex.skipped && ex.name.trim().toLowerCase() === target
    );
    if (matches.length === 0) continue;

    let maxWeightKg = 0;
    let totalVolumeKg = 0;
    let maxReps = 0;
    let totalSeconds = 0;
    let totalDistanceKm = 0;

    for (const ex of matches) {
      for (const s of ex.sets) {
        if (!s.completed) continue;
        const w = s.weightKg ?? 0;
        const r = s.reps ?? 0;
        if (w > maxWeightKg) maxWeightKg = w;
        if (r > maxReps) maxReps = r;
        totalVolumeKg += w * r;
        totalSeconds += s.durationSeconds ?? 0;
        totalDistanceKm += s.distanceKm ?? 0;
      }
    }

    points.push({
      date: session.date,
      label: session.date.slice(5),
      maxWeightKg,
      totalVolumeKg: Math.round(totalVolumeKg),
      maxReps,
      totalDurationMinutes: Math.round((totalSeconds / 60) * 10) / 10,
      totalDistanceKm: Math.round(totalDistanceKm * 100) / 100,
    });
  }
  return points;
}

export function getUniqueExerciseNames(sessions: WorkoutSessionLog[]): string[] {
  const set = new Set<string>();
  for (const session of sessions) {
    for (const ex of session.exercises) {
      if (!ex.skipped && ex.name.trim()) set.add(ex.name.trim());
    }
  }
  return Array.from(set).sort((a, b) => a.localeCompare(b));
}

export function createDefaultWeeklySchedule(): WorkoutDayPlan[] {
  return ([1, 2, 3, 4, 5, 6, 0] as const).map((weekday) => ({
    id: `wday_${weekday}`,
    weekday,
    label: weekday === 0 || weekday === 4 ? 'Rest / Recovery' : `Day ${weekday}`,
    isRestDay: weekday === 0 || weekday === 4,
    exercises: [],
  }));
}
