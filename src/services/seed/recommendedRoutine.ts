import type { RoutineBlock } from '@/types/domain';

export const ESSENTIAL_STARTER_IDS = {
  morning: 'starter_morning',
  learning: 'starter_learning',
  evening: 'starter_evening',
} as const;

/**
 * Generates the 12 essential recurring daily activities for every new RE:SET user.
 * Uses deterministic stable IDs so initialization is 100% idempotent (never duplicates).
 * No forced fixed timings, no pre-completed entries, no fake data.
 */
export function buildEssentialStarterRoutines(): RoutineBlock[] {
  const nowIso = new Date().toISOString();
  return [
    {
      id: ESSENTIAL_STARTER_IDS.morning,
      title: 'Morning',
      period: 'morning',
      startTime: '',
      recurrence: 'daily',
      reminderEnabled: false,
      createdAt: nowIso,
      updatedAt: nowIso,
      steps: [
        {
          id: 'est_01_wake',
          title: 'Wake Up',
          category: 'Sleep & Recovery',
          durationMinutes: 5,
          enabled: true,
        },
        {
          id: 'est_02_water',
          title: 'Drink Water',
          category: 'Health',
          durationMinutes: 5,
          enabled: true,
        },
        {
          id: 'est_03_hygiene',
          title: 'Morning Hygiene',
          category: 'Personal Care',
          durationMinutes: 15,
          enabled: true,
        },
        {
          id: 'est_04_workout',
          title: 'Exercise / Workout',
          category: 'Fitness',
          durationMinutes: 30,
          enabled: true,
        },
        {
          id: 'est_05_meditation',
          title: 'Meditation',
          category: 'Mental Wellness',
          durationMinutes: 15,
          enabled: true,
        },
      ],
    },
    {
      id: ESSENTIAL_STARTER_IDS.learning,
      title: 'Learning & Productivity',
      period: 'learning-productivity',
      startTime: '',
      recurrence: 'daily',
      reminderEnabled: false,
      createdAt: nowIso,
      updatedAt: nowIso,
      steps: [
        {
          id: 'est_06_tech',
          title: 'Technical Learning',
          category: 'Learning',
          durationMinutes: 60,
          enabled: true,
        },
        {
          id: 'est_07_english',
          title: 'English Communication Practice',
          category: 'Learning',
          durationMinutes: 30,
          enabled: true,
        },
        {
          id: 'est_08_reading',
          title: 'Reading',
          category: 'Personal Growth',
          durationMinutes: 20,
          enabled: true,
        },
        {
          id: 'est_09_focus',
          title: 'Daily Priorities / Focused Work',
          category: 'Productivity',
          durationMinutes: 60,
          enabled: true,
        },
      ],
    },
    {
      id: ESSENTIAL_STARTER_IDS.evening,
      title: 'Evening',
      period: 'evening',
      startTime: '',
      recurrence: 'daily',
      reminderEnabled: false,
      createdAt: nowIso,
      updatedAt: nowIso,
      steps: [
        {
          id: 'est_10_ewalk',
          title: 'Evening Walk',
          category: 'Fitness',
          durationMinutes: 20,
          enabled: true,
        },
        {
          id: 'est_11_reflection',
          title: 'Daily Reflection',
          category: 'Reflection',
          durationMinutes: 10,
          enabled: true,
          prompts: [...DAILY_REFLECTION_PROMPTS],
        },
        {
          id: 'est_12_prepare_sleep',
          title: 'Prepare for Sleep',
          category: 'Sleep & Recovery',
          durationMinutes: 15,
          enabled: true,
        },
      ],
    },
  ];
}

export const RECOMMENDED_ROUTINE_IDS = {
  morning: 'rec_morning',
  learning: 'rec_learning_productivity',
  evening: 'rec_evening',
  sleep: 'rec_sleep_recovery',
} as const;

export const DAILY_REFLECTION_PROMPTS = [
  'What did I accomplish today?',
  'What could I improve?',
  'What am I grateful for?',
];

export interface RecommendedScheduleOverrides {
  wakeTime?: string;
  bedTime?: string;
  stepTimes?: Record<string, string>;
  stepDurations?: Record<string, number>;
}

/**
 * Generates the exact 18-activity RE:SET Recommended Daily Routine using
 * deterministic IDs so onboarding seeding is 100% idempotent.
 */
export function buildRecommendedRoutines(
  overrides: RecommendedScheduleOverrides = {}
): RoutineBlock[] {
  const nowIso = new Date().toISOString();
  const wakeTime = overrides.wakeTime ?? '06:30';
  const bedTime = overrides.bedTime ?? '22:30';

  const t = (id: string, fallback: string) => overrides.stepTimes?.[id] ?? fallback;
  const d = (id: string, fallback: number) =>
    overrides.stepDurations?.[id] ?? fallback;

  return [
    {
      id: RECOMMENDED_ROUTINE_IDS.morning,
      title: 'Morning Routine',
      period: 'morning',
      startTime: wakeTime,
      recurrence: 'daily',
      reminderEnabled: true,
      reminderTime: wakeTime,
      createdAt: nowIso,
      updatedAt: nowIso,
      steps: [
        {
          id: 'rec_s01_wake',
          title: 'Wake Up',
          category: 'Sleep & Recovery',
          description: 'Rise calmly without checking feeds first.',
          startTime: t('rec_s01_wake', wakeTime),
          durationMinutes: d('rec_s01_wake', 5),
          enabled: true,
          reminderEnabled: true,
          reminderTime: t('rec_s01_wake', wakeTime),
        },
        {
          id: 'rec_s02_water',
          title: 'Drink Water',
          category: 'Health',
          description: 'One full glass after waking.',
          startTime: t('rec_s02_water', '06:35'),
          durationMinutes: d('rec_s02_water', 5),
          enabled: true,
        },
        {
          id: 'rec_s03_hygiene',
          title: 'Morning Hygiene & Skincare',
          category: 'Personal Care',
          description: 'Fresh start for skin, teeth, and posture.',
          startTime: t('rec_s03_hygiene', '06:40'),
          durationMinutes: d('rec_s03_hygiene', 15),
          enabled: true,
        },
        {
          id: 'rec_s04_walk',
          title: 'Morning Walk',
          category: 'Fitness',
          description: 'Natural daylight walk to reset circadian rhythm.',
          startTime: t('rec_s04_walk', '06:55'),
          durationMinutes: d('rec_s04_walk', 20),
          enabled: true,
        },
        {
          id: 'rec_s05_workout',
          title: 'Exercise / Workout',
          category: 'Fitness',
          description: 'Strength, mobility, or conditioning.',
          startTime: t('rec_s05_workout', '07:15'),
          durationMinutes: d('rec_s05_workout', 30),
          enabled: true,
        },
        {
          id: 'rec_s06_meditation',
          title: 'Meditation',
          category: 'Mental Wellness',
          description: 'Quiet breathwork or open stillness.',
          startTime: t('rec_s06_meditation', '07:45'),
          durationMinutes: d('rec_s06_meditation', 15),
          enabled: true,
        },
        {
          id: 'rec_s07_breakfast',
          title: 'Healthy Breakfast',
          category: 'Nutrition',
          description: 'Balanced fuel — protein, fiber, and calm pace.',
          startTime: t('rec_s07_breakfast', '08:00'),
          durationMinutes: d('rec_s07_breakfast', 25),
          enabled: true,
        },
      ],
    },
    {
      id: RECOMMENDED_ROUTINE_IDS.learning,
      title: 'Learning & Productivity',
      period: 'learning-productivity',
      startTime: t('rec_s08_tech', '09:00'),
      recurrence: 'daily',
      reminderEnabled: true,
      reminderTime: t('rec_s08_tech', '09:00'),
      createdAt: nowIso,
      updatedAt: nowIso,
      steps: [
        {
          id: 'rec_s08_tech',
          title: 'Technical Learning',
          category: 'Learning',
          description: 'Python, Machine Learning, SQL, Deep Learning, and GenAI.',
          startTime: t('rec_s08_tech', '09:00'),
          durationMinutes: d('rec_s08_tech', 60),
          enabled: true,
        },
        {
          id: 'rec_s09_english',
          title: 'English Communication Practice',
          category: 'Learning',
          description: 'Speaking drills, concise writing, and active listening.',
          startTime: t('rec_s09_english', '10:15'),
          durationMinutes: d('rec_s09_english', 30),
          enabled: true,
        },
        {
          id: 'rec_s10_reading',
          title: 'Reading',
          category: 'Personal Growth',
          description: 'Focused reading without notifications.',
          startTime: t('rec_s10_reading', '11:00'),
          durationMinutes: d('rec_s10_reading', 20),
          enabled: true,
        },
        {
          id: 'rec_s11_priorities',
          title: 'Top 3 Daily Priorities',
          category: 'Productivity',
          description: 'Choose the three outcomes that define today.',
          startTime: t('rec_s11_priorities', '11:25'),
          durationMinutes: d('rec_s11_priorities', 10),
          enabled: true,
        },
        {
          id: 'rec_s12_focus',
          title: 'Focused Work / Study Session',
          category: 'Productivity',
          description: 'Single-task deep block with phone away.',
          startTime: t('rec_s12_focus', '14:00'),
          durationMinutes: d('rec_s12_focus', 60),
          enabled: true,
        },
      ],
    },
    {
      id: RECOMMENDED_ROUTINE_IDS.evening,
      title: 'Evening Routine',
      period: 'evening',
      startTime: t('rec_s13_ewalk', '18:30'),
      recurrence: 'daily',
      reminderEnabled: true,
      reminderTime: t('rec_s13_ewalk', '18:30'),
      createdAt: nowIso,
      updatedAt: nowIso,
      steps: [
        {
          id: 'rec_s13_ewalk',
          title: 'Evening Walk',
          category: 'Fitness',
          description: 'Decompress and transition out of work mode.',
          startTime: t('rec_s13_ewalk', '18:30'),
          durationMinutes: d('rec_s13_ewalk', 20),
          enabled: true,
        },
        {
          id: 'rec_s14_hobby',
          title: 'Personal Time / Hobby',
          category: 'Personal Growth',
          description: 'Restorative offline activity you enjoy.',
          startTime: t('rec_s14_hobby', '19:30'),
          durationMinutes: d('rec_s14_hobby', 30),
          enabled: true,
        },
        {
          id: 'rec_s15_ehygiene',
          title: 'Evening Hygiene & Skincare',
          category: 'Personal Care',
          description: 'Gentle wind-down care routine.',
          startTime: t('rec_s15_ehygiene', '21:15'),
          durationMinutes: d('rec_s15_ehygiene', 15),
          enabled: true,
        },
        {
          id: 'rec_s16_reflection',
          title: 'Daily Reflection',
          category: 'Reflection',
          description: 'Close the day with honest perspective.',
          startTime: t('rec_s16_reflection', '21:40'),
          durationMinutes: d('rec_s16_reflection', 15),
          enabled: true,
          prompts: [...DAILY_REFLECTION_PROMPTS],
        },
      ],
    },
    {
      id: RECOMMENDED_ROUTINE_IDS.sleep,
      title: 'Sleep & Recovery',
      period: 'sleep-recovery',
      startTime: bedTime,
      recurrence: 'daily',
      reminderEnabled: true,
      reminderTime: bedTime,
      createdAt: nowIso,
      updatedAt: nowIso,
      steps: [
        {
          id: 'rec_s17_prepare_sleep',
          title: 'Prepare for Sleep',
          category: 'Sleep & Recovery',
          description: 'Dim lights, cool room, phone away from bed.',
          startTime: t('rec_s17_prepare_sleep', bedTime),
          durationMinutes: d('rec_s17_prepare_sleep', 15),
          enabled: true,
          reminderEnabled: true,
          reminderTime: t('rec_s17_prepare_sleep', bedTime),
        },
        {
          id: 'rec_s18_sleep_track',
          title: 'Sleep Tracking',
          category: 'Sleep & Recovery',
          description: 'Intended bedtime & wake-up schedule (not counted as a task).',
          startTime: bedTime,
          durationMinutes: 0,
          enabled: true,
          isSleepTracking: true,
        },
      ],
    },
  ];
}
