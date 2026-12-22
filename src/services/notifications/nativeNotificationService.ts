import { LocalNotifications, type Channel } from '@capacitor/local-notifications';
import type { AppState, ISODateKey, ReminderTone, SoundSettings } from '@/types/domain';
import { addDays } from '@/lib/date';
import { isNativeAndroid } from '@/services/native/bridge';
import {
  buildTodayReminderPlan,
  type ReminderCategory,
} from '@/services/notifications/reminderScheduler';
import type {
  BrowserPermissionState,
  NotificationCapability,
} from '@/services/notifications/notificationService';

const CHANNEL_BASE: Record<ReminderCategory, { id: string; name: string; desc: string; importance: 3 | 4 }> = {
  routine: {
    id: 'reset_routines',
    name: 'Daily Routines',
    desc: 'Morning, learning, evening, and sleep anchors.',
    importance: 4,
  },
  habit: {
    id: 'reset_habits',
    name: 'Habits',
    desc: 'Daily habit check-in reminders.',
    importance: 3,
  },
  water: {
    id: 'reset_water',
    name: 'Water Intake',
    desc: 'Gentle hydration interval cues.',
    importance: 3,
  },
  meditation: {
    id: 'reset_sleep_mind',
    name: 'Stillness & Sleep',
    desc: 'Meditation and bedtime reminders.',
    importance: 3,
  },
  task: {
    id: 'reset_tasks',
    name: 'Task Deadlines',
    desc: 'Alerts for tasks with due times.',
    importance: 4,
  },
};

const TONE_RAW_FILE: Record<ReminderTone, string> = {
  'soft-chime': 'soft_chime',
  'warm-bell': 'warm_bell',
  'olive-pulse': 'olive_pulse',
  'quiet-click': 'quiet_click',
};

const MAX_SCHEDULED_ALARMS = 60;
const DAYS_AHEAD = 3; // Today + tomorrow + day after so alarms fire even without opening the app daily

function hashStringToInt(str: string): number {
  let hash = 0;
  for (let i = 0; i < str.length; i += 1) {
    hash = (hash * 31 + str.charCodeAt(i)) | 0;
  }
  return Math.abs(hash % 2_000_000) + 1000;
}

/**
 * Android 8+ locks sound/vibration per channel after creation.
 * Encoding tone/sound/vibration flags in the channel ID guarantees that toggling
 * notification sounds, changing the reminder tone, or toggling vibration actually
 * takes effect on real Android devices.
 */
function resolveChannelId(category: ReminderCategory, sound: SoundSettings): string {
  const base = CHANNEL_BASE[category].id;
  const soundPart = sound.notificationSoundsEnabled
    ? TONE_RAW_FILE[sound.reminderTone] ?? 'soft_chime'
    : 'silent';
  const vibPart = sound.vibrationEnabled ? 'v' : 'nv';
  return `${base}_${soundPart}_${vibPart}`;
}

export async function ensureAndroidNotificationChannels(
  sound: SoundSettings
): Promise<Record<ReminderCategory, string>> {
  const map: Record<ReminderCategory, string> = {
    routine: resolveChannelId('routine', sound),
    habit: resolveChannelId('habit', sound),
    water: resolveChannelId('water', sound),
    meditation: resolveChannelId('meditation', sound),
    task: resolveChannelId('task', sound),
  };

  if (!isNativeAndroid()) return map;

  const desiredIds = new Set(Object.values(map));

  // Clean up obsolete RE:SET channels so Android notification settings stay tidy
  try {
    const existing = await LocalNotifications.listChannels();
    for (const ch of existing.channels) {
      if (ch.id.startsWith('reset_') && !desiredIds.has(ch.id)) {
        await LocalNotifications.deleteChannel({ id: ch.id }).catch(() => {});
      }
    }
  } catch {
    // Ignore channel list errors on older devices
  }

  const rawSound = sound.notificationSoundsEnabled
    ? TONE_RAW_FILE[sound.reminderTone] ?? 'soft_chime'
    : undefined;

  for (const [cat, meta] of Object.entries(CHANNEL_BASE) as [
    ReminderCategory,
    (typeof CHANNEL_BASE)[ReminderCategory]
  ][]) {
    const ch: Channel = {
      id: map[cat],
      name: meta.name,
      description: meta.desc,
      importance: sound.notificationSoundsEnabled ? meta.importance : 2, // 2 = IMPORTANCE_LOW (silent)
      sound: rawSound,
      vibration: sound.vibrationEnabled,
    };
    try {
      await LocalNotifications.createChannel(ch);
    } catch {
      // Ignore if channel already exists
    }
  }

  return map;
}

export async function getNativeNotificationCapability(): Promise<NotificationCapability> {
  if (!isNativeAndroid()) {
    return {
      supported: false,
      secureContext: true,
      permission: 'unsupported',
      serviceWorkerReady: false,
      message: 'Native Android notifications require the installed RE:SET Android app.',
    };
  }
  try {
    const status = await LocalNotifications.checkPermissions();
    const mapped: BrowserPermissionState =
      status.display === 'granted'
        ? 'granted'
        : status.display === 'denied'
          ? 'denied'
          : 'default';
    return {
      supported: true,
      secureContext: true,
      permission: mapped,
      serviceWorkerReady: true,
      message:
        mapped === 'granted'
          ? 'Android notifications are allowed. Scheduled routines, habits, hydration, stillness, and task alerts will fire even when RE:SET is closed.'
          : mapped === 'denied'
            ? 'Notification permission is blocked in Android Settings. Open App info → Notifications → Allow notifications.'
            : 'Allow Android notification permission to receive scheduled reminders when RE:SET is in the background.',
    };
  } catch {
    return {
      supported: false,
      secureContext: true,
      permission: 'unsupported',
      serviceWorkerReady: false,
      message: 'Could not read Android notification permission status.',
    };
  }
}

export async function requestNativeNotificationPermission(): Promise<{
  permission: BrowserPermissionState;
  message: string;
}> {
  if (!isNativeAndroid()) {
    return { permission: 'unsupported', message: 'Not running on native Android.' };
  }
  try {
    const status = await LocalNotifications.requestPermissions();
    if (status.display === 'granted') {
      return { permission: 'granted', message: 'Android notifications enabled.' };
    }
    if (status.display === 'denied') {
      return {
        permission: 'denied',
        message:
          'Permission denied. You can enable it anytime in Android Settings → Apps → RE:SET → Notifications.',
      };
    }
    return {
      permission: 'default',
      message: 'Notification prompt was dismissed without granting permission.',
    };
  } catch {
    return {
      permission: 'denied',
      message: 'Could not request Android notification permission.',
    };
  }
}

/** Fires a real native Android system notification 2 seconds from now using the active tone/vibration channel. */
export async function sendNativeTestNotification(
  sound: SoundSettings
): Promise<{ delivered: boolean; message: string }> {
  if (!isNativeAndroid()) {
    return { delivered: false, message: 'Not running on native Android.' };
  }
  try {
    const perms = await LocalNotifications.checkPermissions();
    if (perms.display !== 'granted') {
      return {
        delivered: false,
        message: 'Allow Android notification permission first to receive the test alert.',
      };
    }
    const channels = await ensureAndroidNotificationChannels(sound);
    await LocalNotifications.schedule({
      notifications: [
        {
          id: 999900 + (Math.floor(Date.now() / 1000) % 90),
          title: 'RE:SET · Test reminder',
          body: sound.notificationSoundsEnabled
            ? `Active tone: ${sound.reminderTone.replace('-', ' ')}${sound.vibrationEnabled ? ' + vibration' : ''}.`
            : `Silent mode${sound.vibrationEnabled ? ' + vibration' : ''}.`,
          channelId: channels.routine,
          schedule: { at: new Date(Date.now() + 2000), allowWhileIdle: true },
          extra: { category: 'test' },
        },
      ],
    });
    return {
      delivered: true,
      message: 'Android notification scheduled (arrives in ~2 seconds).',
    };
  } catch {
    return {
      delivered: false,
      message: 'Could not schedule Android test notification.',
    };
  }
}

/**
 * Schedules RE:SET native Android notifications across the next 3 days (today + 2 days)
 * so recurring reminders fire reliably even if the app is not opened every morning.
 * Cancels all prior pending RE:SET notifications first to guarantee zero duplicates.
 */
export async function syncNativeScheduledNotifications(
  state: AppState,
  todayKey: ISODateKey
): Promise<void> {
  if (!isNativeAndroid()) return;

  const { notifications, sound } = state.preferences;
  const channels = await ensureAndroidNotificationChannels(sound);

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
  const toSchedule: {
    id: number;
    title: string;
    body: string;
    channelId: string;
    schedule: { at: Date; allowWhileIdle: boolean };
    extra: { category: string };
  }[] = [];

  for (let offset = 0; offset < DAYS_AHEAD; offset += 1) {
    const dateKey = offset === 0 ? todayKey : addDays(todayKey, offset);
    const [y, mo, d] = dateKey.split('-').map(Number);
    const plan = buildTodayReminderPlan(state, dateKey);

    for (const item of plan) {
      if (toSchedule.length >= MAX_SCHEDULED_ALARMS) break;
      const [h, m] = item.timeLabel.split(':').map(Number);
      const fireAt = new Date(y ?? now.getFullYear(), (mo ?? 1) - 1, d ?? now.getDate(), h ?? 0, m ?? 0, 0, 0);
      if (fireAt.getTime() <= now.getTime() + 5000) continue;
      toSchedule.push({
        id: hashStringToInt(`${dateKey}:${item.dedupKey}`),
        title: item.title,
        body: item.body,
        channelId: channels[item.category],
        schedule: { at: fireAt, allowWhileIdle: true },
        extra: { category: item.category },
      });
    }
    if (toSchedule.length >= MAX_SCHEDULED_ALARMS) break;
  }

  if (toSchedule.length > 0) {
    await LocalNotifications.schedule({ notifications: toSchedule });
  }
}
