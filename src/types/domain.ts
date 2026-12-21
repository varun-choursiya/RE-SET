export type ISODateKey = string; // Format: YYYY-MM-DD (local date)

export type RoutinePeriod =
  | 'morning'
  | 'learning-productivity'
  | 'afternoon'
  | 'evening'
  | 'sleep-recovery';

export type RecurrencePattern =
  | 'daily'
  | 'weekdays'
  | 'weekends'
  | 'custom';

export type WeekdayIndex = 0 | 1 | 2 | 3 | 4 | 5 | 6; // 0 = Sunday

export type HabitCategory =
  | 'mind'
  | 'body'
  | 'focus'
  | 'learning'
  | 'recovery';

export type GrowthCategory = string;

export type GrowthIconId =
  | 'book'
  | 'brain'
  | 'code'
  | 'briefcase'
  | 'target'
  | 'compass'
  | 'sparkles'
  | 'languages'
  | 'wallet'
  | 'graduation'
  | 'palette'
  | 'cpu';

export type GrowthPriority = 'low' | 'medium' | 'high';

export interface GrowthMilestone {
  id: string;
  title: string;
  completed: boolean;
  targetDate?: ISODateKey;
  notes?: string;
  resourceUrl?: string;
}

export type ProjectStatus = 'planned' | 'active' | 'paused' | 'completed';

export type DataOrigin = 'sample' | 'user';

export type ReminderTone =
  | 'soft-chime'
  | 'warm-bell'
  | 'olive-pulse'
  | 'quiet-click';

export interface NotificationSettings {
  globalEnabled: boolean;
  routineReminders: {
    enabled: boolean;
  };
  habitReminders: {
    enabled: boolean;
    defaultTime: string; // HH:mm
  };
  waterReminders: {
    enabled: boolean;
    intervalMinutes: number;
    startTime: string; // HH:mm
    endTime: string; // HH:mm
  };
  workoutReminders: {
    enabled: boolean;
    time: string; // HH:mm
  };
  meditationReminders: {
    enabled: boolean;
    time: string; // HH:mm
  };
  taskDeadlineReminders: {
    enabled: boolean;
    leadMinutes: number;
  };
}

export interface SoundSettings {
  appSoundsEnabled: boolean;
  notificationSoundsEnabled: boolean;
  reminderTone: ReminderTone;
  vibrationEnabled: boolean;
}

export interface TaskItem {
  id: string;
  date: ISODateKey;
  title: string;
  completed: boolean;
  isTopPriority: boolean;
  priorityOrder?: 1 | 2 | 3;
  dueTime?: string; // HH:mm optional deadline for task deadline reminders
  notes?: string;
  estimatedMinutes?: number;
  createdAt: string;
  completedAt?: string;
}

export interface RoutineStep {
  id: string;
  title: string;
  durationMinutes: number;
  startTime?: string; // HH:mm optional individual start time
  category?: string;
  description?: string;
  enabled?: boolean;
  reminderEnabled?: boolean;
  reminderTime?: string; // HH:mm
  isSleepTracking?: boolean; // Excluded from ordinary task completion denominator
  prompts?: string[];
}

export interface RoutineBlock {
  id: string;
  title: string;
  period: RoutinePeriod;
  startTime: string; // HH:mm
  recurrence: RecurrencePattern;
  customDays?: WeekdayIndex[];
  reminderEnabled: boolean;
  reminderTime?: string; // HH:mm
  steps: RoutineStep[];
  createdAt: string;
  updatedAt: string;
}

export interface HabitDefinition {
  id: string;
  title: string;
  description?: string;
  category: HabitCategory;
  targetDaysPerWeek: number;
  preferredTime?: string; // HH:mm
  reminderEnabled?: boolean;
  reminderTime?: string; // HH:mm
  createdAt: string;
  archived: boolean;
}

export interface WorkoutEntry {
  completed: boolean;
  type: string;
  durationMinutes: number;
  intensity: 'light' | 'moderate' | 'strong';
  notes?: string;
  completedAt?: string;
}

export interface MeditationEntry {
  completed: boolean;
  durationMinutes: number;
  style: string;
  completedAt?: string;
}

export interface DailyReflection {
  mood: 'grounded' | 'energized' | 'calm' | 'stretched' | 'tired' | null;
  gratitude: string;
  highlight: string;
  tomorrowIntent: string;
  updatedAt?: string;
}

export interface SleepEntry {
  intendedBedtime: string; // HH:mm
  intendedWakeTime: string; // HH:mm
  updatedAt?: string;
}

export interface OnboardingState {
  completed: boolean;
  choice: 'recommended' | 'blank' | null;
  routineInitialized?: boolean;
  completedAt?: string;
}

export interface DailyRecord {
  date: ISODateKey;
  completedRoutineStepIds: string[];
  completedHabitIds: string[];
  waterMl: number;
  waterGoalMl: number;
  stepsCount: number;
  stepsGoal: number;
  walkingMinutes?: number;
  walkingGoalMinutes?: number;
  sleep?: SleepEntry;
  workout: WorkoutEntry;
  meditation: MeditationEntry;
  reflection: DailyReflection;
}

export interface GrowthTrack {
  id: string;
  category: GrowthCategory;
  title: string;
  subtitle: string;
  weeklyGoalHours: number;
  totalCompletedHours: number;
  focusTopics: string[];
  currentMilestone: string;
  targetMilestoneCount: number;
  completedMilestoneCount: number;
  icon?: GrowthIconId;
  color?: string;
  startDate?: ISODateKey;
  targetDate?: ISODateKey;
  priority?: GrowthPriority;
  archived?: boolean;
  milestones?: GrowthMilestone[];
  updatedAt?: string;
}

export interface StudySession {
  id: string;
  trackId: string; // 'uncategorized' when preserved from a deleted category
  milestoneId?: string;
  date: ISODateKey;
  durationMinutes: number;
  topic: string;
  notes?: string;
  accomplished?: string;
  nextSteps?: string;
  createdAt: string;
}

export interface GrowthProject {
  id: string;
  title: string;
  description: string;
  category: GrowthCategory;
  status: ProjectStatus;
  dueDate?: ISODateKey;
  milestones: {
    id: string;
    title: string;
    completed: boolean;
  }[];
  createdAt: string;
  updatedAt: string;
}

export interface UserPreferences {
  displayName: string;
  waterGoalMl: number;
  stepsGoal: number;
  walkingGoalMinutes?: number;
  waterCupMl: number;
  dayStartHour: number;
  timezone?: string;
  intendedBedtime?: string; // HH:mm
  intendedWakeTime?: string; // HH:mm
  useDemoHealthData: boolean;
  notifications: NotificationSettings;
  sound: SoundSettings;
}

export type FitnessGoal =
  | 'muscle-building'
  | 'fat-loss'
  | 'strength'
  | 'endurance'
  | 'general-fitness'
  | 'flexibility';

export type ExperienceLevel = 'beginner' | 'intermediate' | 'advanced';

export type MuscleGroup =
  | 'chest'
  | 'back'
  | 'shoulders'
  | 'biceps'
  | 'triceps'
  | 'legs'
  | 'abs-core'
  | 'full-body'
  | 'cardio';

export type ExerciseType = 'reps' | 'time' | 'distance';

export interface WorkoutExercise {
  id: string;
  name: string;
  muscleGroup: MuscleGroup;
  type: ExerciseType;
  sets: number;
  reps?: number; // used for 'reps'
  targetWeightKg?: number; // optional for 'reps'
  durationSeconds?: number; // used for 'time'
  distanceKm?: number; // used for 'distance'
  restSeconds: number;
  notes?: string;
}

export interface WorkoutDayPlan {
  id: string;
  weekday: WeekdayIndex; // 0 = Sun .. 6 = Sat
  label: string;
  isRestDay: boolean;
  exercises: WorkoutExercise[];
}

export interface WorkoutPlan {
  id: string;
  name: string;
  goal: FitnessGoal;
  experience: ExperienceLevel;
  daysPerWeek: number;
  preferredDurationMinutes: number;
  notes?: string;
  isActive: boolean;
  reminderEnabled: boolean;
  reminderTime?: string; // HH:mm
  schedule: WorkoutDayPlan[];
  createdAt: string;
  updatedAt: string;
}

export interface CompletedSetLog {
  setIndex: number;
  completed: boolean;
  reps?: number;
  weightKg?: number;
  durationSeconds?: number;
  distanceKm?: number;
}

export interface CompletedExerciseLog {
  exerciseId: string;
  name: string;
  muscleGroup: MuscleGroup;
  type: ExerciseType;
  skipped?: boolean;
  sets: CompletedSetLog[];
}

export interface WorkoutSessionLog {
  id: string;
  planId?: string;
  planName?: string;
  dayLabel: string;
  date: ISODateKey;
  startedAt: string;
  finishedAt: string;
  durationMinutes: number;
  totalSetsCompleted: number;
  exercisesCompleted: number;
  totalVolumeKg: number;
  exercises: CompletedExerciseLog[];
  notes?: string;
}

export interface AppState {
  schemaVersion: number;
  dataOrigin: DataOrigin;
  lastActiveDate: ISODateKey;
  onboarding?: OnboardingState;
  preferences: UserPreferences;
  tasks: TaskItem[];
  routines: RoutineBlock[];
  habits: HabitDefinition[];
  dailyRecords: Record<ISODateKey, DailyRecord>;
  growthTracks: GrowthTrack[];
  studySessions: StudySession[];
  projects: GrowthProject[];
  workoutPlans?: WorkoutPlan[];
  workoutSessions?: WorkoutSessionLog[];
  updatedAt: string;
}

export interface DailyProgressSummary {
  completedCount: number;
  totalCount: number;
  percentage: number;
  breakdown: {
    tasks: { completed: number; total: number };
    routines: { completed: number; total: number };
    habits: { completed: number; total: number };
    wellness: { completed: number; total: number };
  };
}

export interface StreakInfo {
  current: number;
  longest: number;
}
