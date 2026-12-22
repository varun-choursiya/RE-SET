import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { App as CapacitorApp } from '@capacitor/app';
import { SplashScreen } from '@capacitor/splash-screen';
import { StatusBar, Style } from '@capacitor/status-bar';
import { ResetWidgets, isNativeAndroid } from '@/services/native/bridge';
import type { ISODateKey } from '@/types/domain';

interface UseNativeLifecycleOptions {
  todayKey: ISODateKey;
  onWidgetToggleStep: (stepId: string, dateKey: ISODateKey) => void;
  onWidgetToggleTask: (taskId: string) => void;
}

const ALLOWED_ROUTES = new Set(['/', '/routine', '/habits', '/growth', '/insights']);

function msUntilNextRoutineWindow(now: Date = new Date()): number {
  const boundaries = [7, 12, 17, 21];
  const currentHour = now.getHours();
  const next = new Date(now);
  next.setSeconds(2, 0); // 2s buffer past exact boundary
  const upcomingHour = boundaries.find((h) => h > currentHour);
  if (upcomingHour !== undefined) {
    next.setHours(upcomingHour, 0, 2, 0);
  } else {
    next.setDate(next.getDate() + 1);
    next.setHours(7, 0, 2, 0);
  }
  return Math.max(5000, next.getTime() - now.getTime());
}

/**
 * Configures native Android lifecycle, dark status bar, splash screen handoff,
 * widget tap deep-linking, automatic routine-period widget refresh when time
 * crosses 7 AM / 12 PM / 5 PM / 9 PM, and toggle reconciliation.
 */
export function useNativeLifecycle({
  todayKey,
  onWidgetToggleStep,
  onWidgetToggleTask,
}: UseNativeLifecycleOptions) {
  const navigate = useNavigate();

  useEffect(() => {
    if (!isNativeAndroid()) return;

    void StatusBar.setStyle({ style: Style.Dark }).catch(() => {});
    void StatusBar.setBackgroundColor({ color: '#0F0F0E' }).catch(() => {});
    void SplashScreen.hide().catch(() => {});

    const syncPendingFromWidgets = async () => {
      try {
        const pending = await ResetWidgets.consumePendingTaskToggles();
        for (const item of pending.items) {
          if (!item.taskId) continue;
          if (item.kind === 'task') {
            onWidgetToggleTask(item.taskId);
          } else if (item.dateKey === todayKey || !item.dateKey) {
            onWidgetToggleStep(item.taskId, (item.dateKey || todayKey) as ISODateKey);
          }
        }
      } catch {
        // Safe no-op when native plugin is unavailable
      }

      try {
        const link = await ResetWidgets.getPendingDeepLink();
        if (link.route && ALLOWED_ROUTES.has(link.route)) {
          navigate(link.route);
        }
      } catch {
        // Safe no-op when native plugin is unavailable
      }

      // Ensure widget displays the current local time period whenever app opens/resumes
      void ResetWidgets.refreshWidgets().catch(() => {});
    };

    void syncPendingFromWidgets();

    // Also auto-refresh the widget right when local time crosses 7AM/12PM/5PM/9PM while app stays open
    let boundaryTimer: number | null = null;
    const scheduleBoundary = () => {
      boundaryTimer = window.setTimeout(() => {
        void ResetWidgets.refreshWidgets().catch(() => {});
        scheduleBoundary();
      }, msUntilNextRoutineWindow());
    };
    scheduleBoundary();

    const subPromise = CapacitorApp.addListener('appStateChange', ({ isActive }) => {
      if (isActive) {
        void syncPendingFromWidgets();
      }
    });

    return () => {
      if (boundaryTimer !== null) window.clearTimeout(boundaryTimer);
      void subPromise.then((handle) => handle.remove());
    };
  }, [navigate, onWidgetToggleStep, onWidgetToggleTask, todayKey]);
}
