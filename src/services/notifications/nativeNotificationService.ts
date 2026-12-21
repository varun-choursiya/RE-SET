import { LocalNotifications, type Channel } from '@capacitor/local-notifications';
import type { AppState, ISODateKey } from '@/types/domain';
import { isNativeAndroid } from '@/services/native/bridge';
import { buildTodayReminderPlan } from '@/services/notifications/reminderScheduler';

const CHANNEL_IDS = {
  routine: 'reset_routines',
  habit: 'reset_habits',
  water: 'reset_water',
  workout: 'reset_workouts',
  meditation: 'reset_sleep_mind',
  task: 'reset_tasks',
} as const;

function hashStringToInt(str: string): number {
  let hash = 0;
  for (let i = 0; i < str.length; i += 1) {
    hash = (hash * 31 + str.charCodeAt(i)) | 0;
  }
  return Math.abs(hash % 2_000_000) + 1000;
}

export async function ensureAndroidNotificationChannels(
  soundEnabled: boolean,
  vibrationEnabled: boolean
): Promise<void> {
  if (!isNativeAndroid()) return;

  const channels: Channel[] = [
    {
      id: CHANNEL_IDS.routine,
      name: 'Daily Routines',
      description: 'Morning, learning, evening, and sleep anchors.',
      importance: 4,
      sound: soundEnabled ? 'default' : undefined,
      vibration: vibrationEnabled,
    },
    {
      id: CHANNEL_IDS.habit,
      name: 'Habits',
      description: 'Daily habit check-in reminders.',
      importance: 3,
      sound: soundEnabled ? 'default' : undefined,
      vibration: vibrationEnabled,
    },
    {
      id: CHANNEL_IDS.water,
      name: 'Water Intake',
      description: 'Gentle hydration interval cues.',
      importance: 3,
      sound: soundEnabled ? 'default' : undefined,
      vibration: vibrationEnabled,
    },
    {
      id: CHANNEL_IDS.workout,
      name: 'Workouts & Fitness',
      description: 'Scheduled workout plan reminders.',
      importance: 4,
      sound: soundEnabled ? 'default' : undefined,
      vibration: vibrationEnabled,
    },
    {
      id: CHANNEL_IDS.meditation,
      name: 'Stillness & Sleep',
      description: 'Meditation and bedtime reminders.',
      importance: 3,
      sound: soundEnabled ? 'default' : undefined,
      vibration: vibrationEnabled,
    },
    {
      id: CHANNEL_IDS.task,
      name: 'Task Deadlines',
      description: 'Alerts for tasks with due times.',
      importance: 4,
      sound: soundEnabled ? 'default' : undefined,
      vibration: vibrationEnabled,
    },
  ];

  for (const ch of channels) {
    try {
      await LocalNotifications.createChannel(ch);
    } catch {
      // Ignore if channel already exists with immutable OS settings
    }
  }
}

export async function requestNativeNotificationPermission(): Promise<boolean> {
  if (!isNativeAndroid()) return false;
  const status = await LocalNotifications.requestPermissions();
  return status.display === 'granted';
}

/**
 * Schedules today's remaining native Android notifications cleanly.
 * Replaces previously scheduled RE:SET pending notifications to avoid duplicates.
 */
export async function syncNativeScheduledNotifications(
  state: AppState,
  todayKey: ISODateKey
): Promise<void> {
  if (!isNativeAndroid()) return;

  const { notifications, sound } = state.preferences;
  await ensureAndroidNotificationChannels(
    sound.notificationSoundsEnabled,
    sound.vibrationEnabled
  );

  // Cancel previous pending notifications before rescheduling
  const pending = await LocalNotifications.getPending();
  if (pending.notifications.length > 0) {
    await LocalNotifications.cancel({
      notifications: pending.notifications.map((n) => ({ id: n.id })),
    });
  }

  if (!notifications.globalEnabled) return;

  const perms = await LocalNotifications.checkPermissions();
  if (perms.display !== 'granted') return;

  const now = new Date();
  const plan = buildTodayReminderPlan(state, todayKey);
  const toSchedule = plan
    .map((item) => {
      const [h, m] = item.timeLabel.split(':').map(Number);
      const fireAt = new Date(
        now.getFullYear(),
        now.getMonth(),
        now.getDate(),
        h ?? 0,
        m ?? 0,
        0,
        0
      );
      if (fireAt.getTime() <= now.getTime() + 5000) return null;
      return {
        id: hashStringToInt(`${todayKey}:${item.dedupKey}`),
        title: item.title,
        body: item.body,
        channelId: CHANNEL_IDS[item.category],
        schedule: { at: fireAt, allowWhileIdle: true },
        extra: { category: item.category },
      };
    })
    .filter((x): x is NonNullable<typeof x> => x !== null);

  if (toSchedule.length > 0) {
    await LocalNotifications.schedule({ notifications: toSchedule });
  }
}
