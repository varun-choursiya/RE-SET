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

const ALLOWED_ROUTES = new Set(['/', '/routine', '/habits', '/growth', '/insights', '/fitness']);

/**
 * Configures native Android lifecycle, dark status bar, splash screen handoff,
 * widget tap deep-linking, and reconciliation of quick toggles queued from
 * the Daily Routine Jetpack Glance widget.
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
    };

    void syncPendingFromWidgets();

    const subPromise = CapacitorApp.addListener('appStateChange', ({ isActive }) => {
      if (isActive) {
        void syncPendingFromWidgets();
      }
    });

    return () => {
      void subPromise.then((handle) => handle.remove());
    };
  }, [navigate, onWidgetToggleStep, onWidgetToggleTask, todayKey]);
}
