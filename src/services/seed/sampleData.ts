import type {
  AppState,
  DailyRecord,
  GrowthProject,
  GrowthTrack,
  HabitDefinition,
  ISODateKey,
  NotificationSettings,
  RoutineBlock,
  SoundSettings,
  StudySession,
  TaskItem,
  UserPreferences,
} from '@/types/domain';
import { addDays, toDateKey } from '@/lib/date';
import { createEmptyDailyRecord } from '@/lib/calculations';
import { buildEssentialStarterRoutines } from '@/services/seed/recommendedRoutine';

export const CURRENT_SCHEMA_VERSION = 2;

export const DEFAULT_NOTIFICATION_SETTINGS: NotificationSettings = {
  globalEnabled: false,
  routineReminders: {
    enabled: true,
  },
  habitReminders: {
    enabled: true,
    defaultTime: '19:30',
  },
  waterReminders: {
    enabled: true,
    intervalMinutes: 120,
    startTime: '09:00',
    endTime: '20:00',
  },
  workoutReminders: {
    enabled: true,
    time: '17:30',
  },
  meditationReminders: {
    enabled: true,
    time: '21:00',
  },
  taskDeadlineReminders: {
    enabled: true,
    leadMinutes: 15,
  },
};

export const DEFAULT_SOUND_SETTINGS: SoundSettings = {
  appSoundsEnabled: true,
  notificationSoundsEnabled: true,
  reminderTone: 'soft-chime',
  vibrationEnabled: true,
};

export const DEFAULT_PREFERENCES: UserPreferences = {
  displayName: 'Alex',
  waterGoalMl: 2800,
  stepsGoal: 8500,
  walkingGoalMinutes: 40,
  waterCupMl: 250,
  dayStartHour: 5,
  timezone:
    typeof Intl !== 'undefined'
      ? Intl.DateTimeFormat().resolvedOptions().timeZone
      : 'UTC',
  intendedBedtime: '22:30',
  intendedWakeTime: '06:30',
  useDemoHealthData: true,
  notifications: { ...DEFAULT_NOTIFICATION_SETTINGS },
  sound: { ...DEFAULT_SOUND_SETTINGS },
};

export function mergePreferencesWithDefaults(
  raw?: Partial<UserPreferences> | null
): UserPreferences {
  const n = raw?.notifications;
  const s = raw?.sound;
  return {
    displayName: raw?.displayName ?? DEFAULT_PREFERENCES.displayName,
    waterGoalMl: raw?.waterGoalMl ?? DEFAULT_PREFERENCES.waterGoalMl,
    stepsGoal: raw?.stepsGoal ?? DEFAULT_PREFERENCES.stepsGoal,
    walkingGoalMinutes:
      raw?.walkingGoalMinutes ?? DEFAULT_PREFERENCES.walkingGoalMinutes,
    waterCupMl: raw?.waterCupMl ?? DEFAULT_PREFERENCES.waterCupMl,
    dayStartHour: raw?.dayStartHour ?? DEFAULT_PREFERENCES.dayStartHour,
    timezone: raw?.timezone ?? DEFAULT_PREFERENCES.timezone,
    intendedBedtime: raw?.intendedBedtime ?? DEFAULT_PREFERENCES.intendedBedtime,
    intendedWakeTime: raw?.intendedWakeTime ?? DEFAULT_PREFERENCES.intendedWakeTime,
    useDemoHealthData: raw?.useDemoHealthData ?? DEFAULT_PREFERENCES.useDemoHealthData,
    notifications: {
      globalEnabled:
        typeof n?.globalEnabled === 'boolean'
          ? n.globalEnabled
          : DEFAULT_NOTIFICATION_SETTINGS.globalEnabled,
      routineReminders: {
        enabled:
          typeof n?.routineReminders?.enabled === 'boolean'
            ? n.routineReminders.enabled
            : DEFAULT_NOTIFICATION_SETTINGS.routineReminders.enabled,
      },
      habitReminders: {
        enabled:
          typeof n?.habitReminders?.enabled === 'boolean'
            ? n.habitReminders.enabled
            : DEFAULT_NOTIFICATION_SETTINGS.habitReminders.enabled,
        defaultTime:
          n?.habitReminders?.defaultTime ??
          DEFAULT_NOTIFICATION_SETTINGS.habitReminders.defaultTime,
      },
      waterReminders: {
        enabled:
          typeof n?.waterReminders?.enabled === 'boolean'
            ? n.waterReminders.enabled
            : DEFAULT_NOTIFICATION_SETTINGS.waterReminders.enabled,
        intervalMinutes:
          typeof n?.waterReminders?.intervalMinutes === 'number'
            ? n.waterReminders.intervalMinutes
            : DEFAULT_NOTIFICATION_SETTINGS.waterReminders.intervalMinutes,
        startTime:
          n?.waterReminders?.startTime ??
          DEFAULT_NOTIFICATION_SETTINGS.waterReminders.startTime,
        endTime:
          n?.waterReminders?.endTime ??
          DEFAULT_NOTIFICATION_SETTINGS.waterReminders.endTime,
      },
      workoutReminders: {
        enabled:
          typeof n?.workoutReminders?.enabled === 'boolean'
            ? n.workoutReminders.enabled
            : DEFAULT_NOTIFICATION_SETTINGS.workoutReminders.enabled,
        time:
          n?.workoutReminders?.time ??
          DEFAULT_NOTIFICATION_SETTINGS.workoutReminders.time,
      },
      meditationReminders: {
        enabled:
          typeof n?.meditationReminders?.enabled === 'boolean'
            ? n.meditationReminders.enabled
            : DEFAULT_NOTIFICATION_SETTINGS.meditationReminders.enabled,
        time:
          n?.meditationReminders?.time ??
          DEFAULT_NOTIFICATION_SETTINGS.meditationReminders.time,
      },
      taskDeadlineReminders: {
        enabled:
          typeof n?.taskDeadlineReminders?.enabled === 'boolean'
            ? n.taskDeadlineReminders.enabled
            : DEFAULT_NOTIFICATION_SETTINGS.taskDeadlineReminders.enabled,
        leadMinutes:
          typeof n?.taskDeadlineReminders?.leadMinutes === 'number'
            ? n.taskDeadlineReminders.leadMinutes
            : DEFAULT_NOTIFICATION_SETTINGS.taskDeadlineReminders.leadMinutes,
      },
    },
    sound: {
      appSoundsEnabled:
        typeof s?.appSoundsEnabled === 'boolean'
          ? s.appSoundsEnabled
          : DEFAULT_SOUND_SETTINGS.appSoundsEnabled,
      notificationSoundsEnabled:
        typeof s?.notificationSoundsEnabled === 'boolean'
          ? s.notificationSoundsEnabled
          : DEFAULT_SOUND_SETTINGS.notificationSoundsEnabled,
      reminderTone: s?.reminderTone ?? DEFAULT_SOUND_SETTINGS.reminderTone,
      vibrationEnabled:
        typeof s?.vibrationEnabled === 'boolean'
          ? s.vibrationEnabled
          : DEFAULT_SOUND_SETTINGS.vibrationEnabled,
    },
  };
}

function createBaseGrowthTracks(): GrowthTrack[] {
  return [
    {
      id: 'track_tech',
      category: 'technical-learning',
      title: 'Technical Learning',
      subtitle: 'System design, distributed architecture & engineering craft',
      weeklyGoalHours: 4,
      totalCompletedHours: 0,
      focusTopics: ['API Design', 'Caching', 'TypeScript Patterns', 'Testing'],
      currentMilestone: 'Complete distributed systems fundamentals notes',
      targetMilestoneCount: 6,
      completedMilestoneCount: 3,
    },
    {
      id: 'track_ml',
      category: 'machine-learning',
      title: 'Machine Learning',
      subtitle: 'Applied ML, linear algebra, feature engineering & evaluation',
      weeklyGoalHours: 5,
      totalCompletedHours: 0,
      focusTopics: ['Gradient Descent', 'Scikit-Learn', 'Embeddings', 'Eval Metrics'],
      currentMilestone: 'Train & benchmark baseline classification pipeline',
      targetMilestoneCount: 8,
      completedMilestoneCount: 3,
    },
    {
      id: 'track_python_sql',
      category: 'python-sql',
      title: 'Python & SQL',
      subtitle: 'Fluent data manipulation, CTEs, window functions & optimization',
      weeklyGoalHours: 4,
      totalCompletedHours: 0,
      focusTopics: ['Pandas', 'Window Functions', 'Query Plans', 'Decorators'],
      currentMilestone: 'Solve 20 analytical SQL window-function prompts',
      targetMilestoneCount: 10,
      completedMilestoneCount: 6,
    },
    {
      id: 'track_english',
      category: 'english-communication',
      title: 'English Communication',
      subtitle: 'Executive clarity, concise writing & structured speaking',
      weeklyGoalHours: 2.5,
      totalCompletedHours: 0,
      focusTopics: ['Articulation', 'Storytelling', 'Technical Writing', 'Listening'],
      currentMilestone: 'Record 10 concise 3-minute concept explanations',
      targetMilestoneCount: 10,
      completedMilestoneCount: 4,
    },
    {
      id: 'track_coding',
      category: 'coding-practice',
      title: 'Coding Practice',
      subtitle: 'Algorithms, clean refactoring & deliberate problem solving',
      weeklyGoalHours: 4.5,
      totalCompletedHours: 0,
      focusTopics: ['Graphs', 'Dynamic Programming', 'Two Pointers', 'Clean Code'],
      currentMilestone: 'Finish core pattern workbook without hints',
      targetMilestoneCount: 12,
      completedMilestoneCount: 5,
    },
  ];
}

export function createStarterWorkspaceState(
  displayName: string = 'You',
  todayKey: ISODateKey = toDateKey()
): AppState {
  const base = createEmptyWorkspaceState(todayKey);
  const nowIso = new Date().toISOString();
  return {
    ...base,
    dataOrigin: 'user',
    preferences: {
      ...base.preferences,
      displayName: displayName.trim() || 'You',
      useDemoHealthData: false,
    },
    onboarding: {
      completed: true,
      choice: 'recommended',
      routineInitialized: true,
      completedAt: nowIso,
    },
    routines: buildEssentialStarterRoutines(),
    updatedAt: nowIso,
  };
}

export function createEmptyWorkspaceState(todayKey: ISODateKey = toDateKey()): AppState {
  const preferences: UserPreferences = {
    displayName: 'You',
    waterGoalMl: 2500,
    stepsGoal: 8000,
    walkingGoalMinutes: 40,
    waterCupMl: 250,
    dayStartHour: 5,
    timezone:
      typeof Intl !== 'undefined'
        ? Intl.DateTimeFormat().resolvedOptions().timeZone
        : 'UTC',
    intendedBedtime: '22:30',
    intendedWakeTime: '06:30',
    useDemoHealthData: false,
    notifications: {
      ...DEFAULT_NOTIFICATION_SETTINGS,
      routineReminders: { ...DEFAULT_NOTIFICATION_SETTINGS.routineReminders },
      habitReminders: { ...DEFAULT_NOTIFICATION_SETTINGS.habitReminders },
      waterReminders: { ...DEFAULT_NOTIFICATION_SETTINGS.waterReminders },
      workoutReminders: { ...DEFAULT_NOTIFICATION_SETTINGS.workoutReminders },
      meditationReminders: { ...DEFAULT_NOTIFICATION_SETTINGS.meditationReminders },
      taskDeadlineReminders: { ...DEFAULT_NOTIFICATION_SETTINGS.taskDeadlineReminders },
    },
    sound: { ...DEFAULT_SOUND_SETTINGS },
  };

  return {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    dataOrigin: 'user',
    lastActiveDate: todayKey,
    preferences,
    tasks: [],
    routines: [],
    habits: [],
    dailyRecords: {
      [todayKey]: createEmptyDailyRecord(todayKey, preferences),
    },
    growthTracks: [],
    studySessions: [],
    projects: [],
    updatedAt: new Date().toISOString(),
  };
}

/** Deterministic pseudo-random helper so sample history is calm and realistic. */
function seededFraction(seed: number): number {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

export function createSampleWorkspaceState(todayKey: ISODateKey = toDateKey()): AppState {
  const nowIso = new Date().toISOString();
  const preferences: UserPreferences = { ...DEFAULT_PREFERENCES };

  const routines: RoutineBlock[] = [
    {
      id: 'rtn_morning',
      title: 'Grounded Morning',
      period: 'morning',
      startTime: '06:30',
      recurrence: 'daily',
      reminderEnabled: true,
      reminderTime: '06:25',
      createdAt: addDays(todayKey, -30),
      updatedAt: nowIso,
      steps: [
        { id: 'step_m1', title: '500ml water with sea salt', durationMinutes: 3 },
        { id: 'step_m2', title: 'Natural light walk outside', durationMinutes: 15 },
        { id: 'step_m3', title: 'Stillness & breath work', durationMinutes: 10 },
        { id: 'step_m4', title: 'Review top 3 priorities', durationMinutes: 5 },
      ],
    },
    {
      id: 'rtn_afternoon',
      title: 'Midday Reset',
      period: 'afternoon',
      startTime: '13:30',
      recurrence: 'weekdays',
      reminderEnabled: true,
      reminderTime: '13:25',
      createdAt: addDays(todayKey, -30),
      updatedAt: nowIso,
      steps: [
        { id: 'step_a1', title: 'Step away from screens', durationMinutes: 10 },
        { id: 'step_a2', title: 'Hydrate & light mobility stretch', durationMinutes: 8 },
        { id: 'step_a3', title: 'Set focus block for afternoon', durationMinutes: 3 },
      ],
    },
    {
      id: 'rtn_evening',
      title: 'Evening Unwind',
      period: 'evening',
      startTime: '21:15',
      recurrence: 'daily',
      reminderEnabled: true,
      reminderTime: '21:10',
      createdAt: addDays(todayKey, -30),
      updatedAt: nowIso,
      steps: [
        { id: 'step_e1', title: 'Close open tabs & write shutdown note', durationMinutes: 5 },
        { id: 'step_e2', title: 'Dim lights & phone on charger outside bed', durationMinutes: 3 },
        { id: 'step_e3', title: 'Daily reflection journal', durationMinutes: 8 },
        { id: 'step_e4', title: 'Read 20 pages of non-fiction', durationMinutes: 20 },
      ],
    },
  ];

  const habits: HabitDefinition[] = [
    {
      id: 'hab_deepwork',
      title: '90-min deep work block',
      description: 'Phone in another room, single focus tab',
      category: 'focus',
      targetDaysPerWeek: 6,
      preferredTime: '08:00',
      reminderEnabled: true,
      reminderTime: '07:55',
      createdAt: addDays(todayKey, -35),
      archived: false,
    },
    {
      id: 'hab_read',
      title: 'Read 20 pages',
      description: 'Technical craft, philosophy, or biography',
      category: 'learning',
      targetDaysPerWeek: 7,
      preferredTime: '21:30',
      reminderEnabled: true,
      reminderTime: '21:25',
      createdAt: addDays(todayKey, -35),
      archived: false,
    },
    {
      id: 'hab_walk',
      title: 'Outdoor sunlight walk',
      description: 'At least 20 minutes without podcasts',
      category: 'body',
      targetDaysPerWeek: 7,
      preferredTime: '07:00',
      reminderEnabled: true,
      reminderTime: '06:55',
      createdAt: addDays(todayKey, -35),
      archived: false,
    },
    {
      id: 'hab_english',
      title: 'Voice-note speaking drill',
      description: '3-minute structured explanation in English',
      category: 'learning',
      targetDaysPerWeek: 5,
      preferredTime: '17:30',
      reminderEnabled: true,
      reminderTime: '17:25',
      createdAt: addDays(todayKey, -35),
      archived: false,
    },
    {
      id: 'hab_noscroll',
      title: 'No doomscrolling after 9 PM',
      description: 'Protect quiet attention before sleep',
      category: 'recovery',
      targetDaysPerWeek: 6,
      preferredTime: '21:00',
      reminderEnabled: true,
      reminderTime: '20:55',
      createdAt: addDays(todayKey, -35),
      archived: false,
    },
    {
      id: 'hab_meditate',
      title: 'Mindful breathing reset',
      description: '10+ minutes of calm nasal breathing',
      category: 'mind',
      targetDaysPerWeek: 7,
      preferredTime: '06:50',
      reminderEnabled: true,
      reminderTime: '06:45',
      createdAt: addDays(todayKey, -35),
      archived: false,
    },
  ];

  const tasks: TaskItem[] = [
    {
      id: 'tsk_1',
      date: todayKey,
      title: 'Complete feature-engineering notebook for customer churn dataset',
      completed: true,
      isTopPriority: true,
      priorityOrder: 1,
      estimatedMinutes: 60,
      createdAt: nowIso,
      completedAt: nowIso,
    },
    {
      id: 'tsk_2',
      date: todayKey,
      title: 'Practice 3 SQL window-function queries (LAG, LEAD, NTILE)',
      completed: false,
      isTopPriority: true,
      priorityOrder: 2,
      dueTime: '19:30',
      estimatedMinutes: 40,
      createdAt: nowIso,
    },
    {
      id: 'tsk_3',
      date: todayKey,
      title: 'Record 3-minute summary explaining gradient descent intuitively',
      completed: false,
      isTopPriority: true,
      priorityOrder: 3,
      dueTime: '20:30',
      estimatedMinutes: 20,
      createdAt: nowIso,
    },
    {
      id: 'tsk_4',
      date: todayKey,
      title: 'Review weekly spending & quiet-life budget notes',
      completed: false,
      isTopPriority: false,
      estimatedMinutes: 15,
      createdAt: nowIso,
    },
    {
      id: 'tsk_5',
      date: todayKey,
      title: 'Prep gym bag & tomorrow morning coffee setup',
      completed: true,
      isTopPriority: false,
      estimatedMinutes: 10,
      createdAt: nowIso,
      completedAt: nowIso,
    },
    {
      id: 'tsk_6',
      date: todayKey,
      title: 'Organize architecture bookmarks into reading queue',
      completed: false,
      isTopPriority: false,
      estimatedMinutes: 15,
      createdAt: nowIso,
    },
  ];

  // Build 30 days of realistic historical daily records (today + 29 prior days)
  const dailyRecords: Record<ISODateKey, DailyRecord> = {};
  const studySessions: StudySession[] = [];

  for (let offset = 29; offset >= 0; offset -= 1) {
    const dateKey = addDays(todayKey, -offset);
    const isToday = offset === 0;
    const f = (n: number) => seededFraction((offset + 1) * 31 + n * 7);

    if (isToday) {
      dailyRecords[dateKey] = {
        date: dateKey,
        completedRoutineStepIds: ['step_m1', 'step_m2', 'step_m3', 'step_m4', 'step_a1'],
        completedHabitIds: ['hab_deepwork', 'hab_walk', 'hab_meditate'],
        waterMl: 1750,
        waterGoalMl: preferences.waterGoalMl,
        stepsCount: 6420,
        stepsGoal: preferences.stepsGoal,
        workout: {
          completed: true,
          type: 'Upper Body Strength',
          durationMinutes: 48,
          intensity: 'strong',
          notes: 'Clean form on weighted pull-ups and overhead press.',
          completedAt: nowIso,
        },
        meditation: {
          completed: false,
          durationMinutes: 12,
          style: 'Breath awareness',
        },
        reflection: {
          mood: 'grounded',
          gratitude: 'Quiet morning walk before opening any messages.',
          highlight: 'Finished the churn feature engineering pass calmly.',
          tomorrowIntent: 'Protect the first 90 minutes for Python & SQL practice.',
          updatedAt: nowIso,
        },
      };
    } else {
      const completedHabitIds = habits
        .filter((_, idx) => f(idx + 1) > (idx === 3 ? 0.34 : 0.22))
        .map((h) => h.id);

      const completedRoutineStepIds = routines.flatMap((r) =>
        r.steps.filter((_, idx) => f(idx + 12 + r.title.length) > 0.26).map((s) => s.id)
      );

      const waterMl = Math.round((1650 + f(21) * 1650) / 250) * 250;
      const stepsCount = Math.round(4800 + f(25) * 6800);
      const didWorkout = f(29) > 0.36;
      const workoutMinutes = didWorkout ? 30 + Math.round(f(31) * 35) : 0;
      const workoutTypes = [
        'Strength & Mobility',
        'Zone 2 Run',
        'Kettlebell Conditioning',
        'Core & Flexibility',
        'Brisk Hill Walk',
      ];
      const didMeditate = f(33) > 0.32;

      dailyRecords[dateKey] = {
        date: dateKey,
        completedRoutineStepIds,
        completedHabitIds,
        waterMl,
        waterGoalMl: preferences.waterGoalMl,
        stepsCount,
        stepsGoal: preferences.stepsGoal,
        workout: {
          completed: didWorkout,
          type: workoutTypes[Math.floor(f(37) * workoutTypes.length)],
          durationMinutes: workoutMinutes || 35,
          intensity: f(41) > 0.6 ? 'strong' : f(41) > 0.25 ? 'moderate' : 'light',
        },
        meditation: {
          completed: didMeditate,
          durationMinutes: didMeditate ? 10 + Math.round(f(43) * 10) : 10,
          style: 'Breath awareness',
        },
        reflection: {
          mood: f(47) > 0.5 ? 'grounded' : f(47) > 0.25 ? 'calm' : 'energized',
          gratitude: 'Steady pace and clean energy.',
          highlight: 'Showed up for the morning ritual.',
          tomorrowIntent: 'Stay deliberate with attention.',
        },
      };
    }

    // Seed study sessions across the 30 days
    const trackMap: { id: string; topics: string[] }[] = [
      { id: 'track_tech', topics: ['Caching strategies', 'REST pagination', 'Idempotent APIs'] },
      { id: 'track_ml', topics: ['Cross-validation', 'Regularization math', 'ROC-AUC vs PR-AUC'] },
      { id: 'track_python_sql', topics: ['Window functions', 'CTE refactoring', 'Pandas groupby'] },
      { id: 'track_english', topics: ['Concise storytelling', 'Technical pitch drill', 'Clarity editing'] },
      { id: 'track_coding', topics: ['Binary search patterns', 'Graph BFS/DFS', 'Sliding window'] },
    ];

    if (offset === 0) {
      studySessions.push({
        id: `ses_${offset}_0`,
        trackId: 'track_ml',
        date: dateKey,
        durationMinutes: 65,
        topic: 'Feature scaling & baseline pipeline evaluation',
        notes: 'Compared Logistic Regression vs Random Forest on balanced fold.',
        createdAt: nowIso,
      });
    } else if (f(53) > 0.2) {
      const picked = trackMap[Math.floor(f(59) * trackMap.length)];
      const mins = 35 + Math.round(f(61) * 55);
      studySessions.push({
        id: `ses_${offset}_0`,
        trackId: picked.id,
        date: dateKey,
        durationMinutes: mins,
        topic: picked.topics[Math.floor(f(67) * picked.topics.length)],
        createdAt: dateKey,
      });
      if (f(71) > 0.58) {
        const picked2 = trackMap[Math.floor(f(73) * trackMap.length)];
        studySessions.push({
          id: `ses_${offset}_1`,
          trackId: picked2.id,
          date: dateKey,
          durationMinutes: 25 + Math.round(f(79) * 35),
          topic: picked2.topics[Math.floor(f(83) * picked2.topics.length)],
          createdAt: dateKey,
        });
      }
    }
  }

  // Recompute total completed hours from actual seeded study sessions
  const growthTracks = createBaseGrowthTracks().map((track) => {
    const minutes = studySessions
      .filter((s) => s.trackId === track.id)
      .reduce((sum, s) => sum + s.durationMinutes, 0);
    return {
      ...track,
      totalCompletedHours: Math.round((minutes / 60) * 10) / 10,
    };
  });

  const projects: GrowthProject[] = [
    {
      id: 'prj_1',
      title: 'Customer Churn ML Pipeline',
      description: 'End-to-end Python, SQL feature extraction, model evaluation, and concise write-up.',
      category: 'machine-learning',
      status: 'active',
      dueDate: addDays(todayKey, 18),
      createdAt: addDays(todayKey, -16),
      updatedAt: nowIso,
      milestones: [
        { id: 'ms_1', title: 'Write exploratory SQL cohort queries', completed: true },
        { id: 'ms_2', title: 'Build clean preprocessing pipeline', completed: true },
        { id: 'ms_3', title: 'Benchmark 3 candidate classifiers', completed: false },
        { id: 'ms_4', title: 'Record 3-minute executive walkthrough', completed: false },
      ],
    },
    {
      id: 'prj_2',
      title: 'SQL Analytics Playbook',
      description: 'Curated library of real-world analytical queries with execution plan notes.',
      category: 'python-sql',
      status: 'active',
      dueDate: addDays(todayKey, 26),
      createdAt: addDays(todayKey, -20),
      updatedAt: nowIso,
      milestones: [
        { id: 'ms_5', title: 'Retention & cohort SQL template', completed: true },
        { id: 'ms_6', title: 'Rolling 7-day moving average template', completed: true },
        { id: 'ms_7', title: 'Query indexing comparison notes', completed: false },
      ],
    },
    {
      id: 'prj_3',
      title: 'Speak Clearly — 30 Day Series',
      description: 'Short daily recordings explaining technical ideas in calm, plain English.',
      category: 'english-communication',
      status: 'planned',
      dueDate: addDays(todayKey, 40),
      createdAt: addDays(todayKey, -5),
      updatedAt: nowIso,
      milestones: [
        { id: 'ms_8', title: 'Draft first 10 topic prompts', completed: true },
        { id: 'ms_9', title: 'Complete week 1 voice reflections', completed: false },
        { id: 'ms_10', title: 'Review filler words & pacing', completed: false },
      ],
    },
  ];

  return {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    dataOrigin: 'sample',
    lastActiveDate: todayKey,
    preferences,
    tasks,
    routines,
    habits,
    dailyRecords,
    growthTracks,
    studySessions,
    projects,
    updatedAt: nowIso,
  };
}
