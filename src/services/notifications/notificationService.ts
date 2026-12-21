import type { ISODateKey } from '@/types/domain';
import { addDays } from '@/lib/date';

const FIRED_STORAGE_KEY = 'reset.notifications.fired.v1';

export type BrowserPermissionState =
  | 'granted'
  | 'denied'
  | 'default'
  | 'unsupported';

export interface NotificationCapability {
  supported: boolean;
  secureContext: boolean;
  permission: BrowserPermissionState;
  serviceWorkerReady: boolean;
  message: string;
}

export function getNotificationCapability(): NotificationCapability {
  const secureContext =
    typeof window !== 'undefined' ? Boolean(window.isSecureContext) : false;
  const supported =
    typeof window !== 'undefined' && typeof window.Notification !== 'undefined';
  const serviceWorkerReady =
    typeof navigator !== 'undefined' && 'serviceWorker' in navigator;

  if (!supported) {
    return {
      supported: false,
      secureContext,
      permission: 'unsupported',
      serviceWorkerReady,
      message:
        'This browser does not support the Web Notifications API. Reminders will still appear in-app while RE:SET is open.',
    };
  }

  if (!secureContext) {
    return {
      supported: false,
      secureContext: false,
      permission: 'unsupported',
      serviceWorkerReady,
      message:
        'Browser notifications require HTTPS (or localhost). Open RE:SET over a secure origin to enable system notifications.',
    };
  }

  const permission = window.Notification.permission as BrowserPermissionState;
  if (permission === 'denied') {
    return {
      supported: true,
      secureContext,
      permission,
      serviceWorkerReady,
      message:
        'Notification permission is blocked in your browser settings. Enable it for this site to receive system reminders.',
    };
  }

  if (permission === 'default') {
    return {
      supported: true,
      secureContext,
      permission,
      serviceWorkerReady,
      message:
        'Permission has not been granted yet. Allow browser notifications to receive reminders outside this tab.',
    };
  }

  return {
    supported: true,
    secureContext,
    permission: 'granted',
    serviceWorkerReady,
    message:
      'Browser notifications are allowed. While RE:SET is open in a tab or installed window, due reminders will alert you cleanly.',
  };
}

export async function requestNotificationPermission(): Promise<{
  permission: BrowserPermissionState;
  message: string;
}> {
  const cap = getNotificationCapability();
  if (!cap.supported) {
    return { permission: 'unsupported', message: cap.message };
  }

  try {
    const result = await window.Notification.requestPermission();
    if (result === 'granted') {
      return {
        permission: 'granted',
        message: 'Browser notifications enabled.',
      };
    }
    if (result === 'denied') {
      return {
        permission: 'denied',
        message:
          'Notifications were denied. You can re-enable them anytime in your browser site settings.',
      };
    }
    return {
      permission: 'default',
      message: 'Notification prompt was dismissed without granting permission.',
    };
  } catch {
    return {
      permission: 'unsupported',
      message: 'Could not request browser notification permission in this context.',
    };
  }
}

export async function showSystemNotification(payload: {
  title: string;
  body: string;
  tag: string;
  silent?: boolean;
}): Promise<{ delivered: boolean; via: 'service-worker' | 'window' | 'none' }> {
  const cap = getNotificationCapability();
  if (!cap.supported || cap.permission !== 'granted') {
    return { delivered: false, via: 'none' };
  }

  // Prefer Service Worker registration for installed PWA reliability
  if (cap.serviceWorkerReady) {
    try {
      const reg = await navigator.serviceWorker.getRegistration();
      if (reg && typeof reg.showNotification === 'function') {
        await reg.showNotification(payload.title, {
          body: payload.body,
          tag: payload.tag,
          icon: '/icons/pwa-192x192.png',
          badge: '/icons/pwa-192x192.png',
          silent: payload.silent ?? true,
        });
        return { delivered: true, via: 'service-worker' };
      }
    } catch {
      // Fall through to window Notification constructor
    }
  }

  try {
    const notif = new window.Notification(payload.title, {
      body: payload.body,
      tag: payload.tag,
      icon: '/icons/pwa-192x192.png',
      silent: payload.silent ?? true,
    });
    notif.onclick = () => {
      try {
        window.focus();
      } catch {
        // Ignore
      }
      notif.close();
    };
    return { delivered: true, via: 'window' };
  } catch {
    return { delivered: false, via: 'none' };
  }
}

type FiredMap = Record<ISODateKey, string[]>;

function readFiredMap(): FiredMap {
  try {
    const raw = window.localStorage.getItem(FIRED_STORAGE_KEY);
    if (!raw) return {};
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return {};
    return parsed as FiredMap;
  } catch {
    return {};
  }
}

function writeFiredMap(map: FiredMap): void {
  try {
    window.localStorage.setItem(FIRED_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // Storage quota or privacy mode fallback
  }
}

export function hasReminderFired(dateKey: ISODateKey, dedupKey: string): boolean {
  const map = readFiredMap();
  return Boolean(map[dateKey]?.includes(dedupKey));
}

export function markReminderFired(dateKey: ISODateKey, dedupKey: string): void {
  const map = readFiredMap();
  const minKeepDate = addDays(dateKey, -3);
  const pruned: FiredMap = {};
  for (const [key, list] of Object.entries(map)) {
    if (key >= minKeepDate && Array.isArray(list)) {
      pruned[key] = list;
    }
  }
  const existing = pruned[dateKey] ?? [];
  if (!existing.includes(dedupKey)) {
    pruned[dateKey] = [...existing, dedupKey];
    writeFiredMap(pruned);
  }
}

export function getFiredCountForDate(dateKey: ISODateKey): number {
  const map = readFiredMap();
  return map[dateKey]?.length ?? 0;
}

export function clearFiredRemindersForDate(dateKey: ISODateKey): void {
  const map = readFiredMap();
  if (map[dateKey]) {
    delete map[dateKey];
    writeFiredMap(map);
  }
}
