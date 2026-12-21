import { useMemo } from 'react';
import {
  AlertTriangle,
  Bell,
  BellOff,
  CheckCircle2,
  Clock,
  Droplets,
  Dumbbell,
  Info,
  ListChecks,
  Repeat,
  Send,
  Wind,
} from 'lucide-react';
import { useApp } from '@/app/AppContext';
import { Toggle } from '@/components/ui/Toggle';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { TimePickerField } from '@/components/ui/TimePickerField';
import { cn } from '@/lib/cn';
import {
  getFiredCountForDate,
  getUpcomingReminders,
} from '@/services/notifications';
import { formatTimeLabel } from '@/lib/date';

const WATER_INTERVALS = [
  { value: 60, label: 'Every 1h' },
  { value: 90, label: 'Every 1.5h' },
  { value: 120, label: 'Every 2h' },
  { value: 180, label: 'Every 3h' },
];

const DEADLINE_LEADS = [
  { value: 0, label: 'At deadline' },
  { value: 10, label: '10 min before' },
  { value: 15, label: '15 min before' },
  { value: 30, label: '30 min before' },
  { value: 60, label: '1 hr before' },
];

export function NotificationSettingsPanel() {
  const {
    state,
    todayKey,
    notificationCapability,
    updateNotificationSettings,
    requestBrowserNotifications,
    refreshNotificationCapability,
    sendTestReminder,
  } = useApp();

  const upcoming = useMemo(
    () => (state ? getUpcomingReminders(state, todayKey, new Date(), 5) : []),
    [state, todayKey]
  );

  if (!state) return null;
  const n = state.preferences.notifications;
  const firedToday = getFiredCountForDate(todayKey);

  const permBadge =
    notificationCapability.permission === 'granted'
      ? { tone: 'olive' as const, label: 'Allowed' }
      : notificationCapability.permission === 'denied'
        ? { tone: 'danger' as const, label: 'Blocked' }
        : notificationCapability.permission === 'unsupported'
          ? { tone: 'neutral' as const, label: 'Unavailable' }
          : { tone: 'beige' as const, label: 'Not requested' };

  return (
    <div className="space-y-5">
      {/* Global Master Switch + Permission Card */}
      <div className="rounded-[16px] border border-border-default bg-bg-input p-4 space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-2.5 min-w-0">
            <span className="mt-0.5 text-accent-beige shrink-0">
              {n.globalEnabled ? (
                <Bell className="w-4 h-4" />
              ) : (
                <BellOff className="w-4 h-4 text-text-muted" />
              )}
            </span>
            <div>
              <p className="text-sm font-medium text-text-primary">
                Enable notifications
              </p>
              <p className="text-xs text-text-secondary mt-0.5 leading-relaxed">
                Master switch for all RE:SET reminders. When off, nothing will trigger.
              </p>
            </div>
          </div>
          <Toggle
            checked={n.globalEnabled}
            onChange={(checked) =>
              updateNotificationSettings((prev) => ({
                ...prev,
                globalEnabled: checked,
              }))
            }
            label="Enable notifications globally"
          />
        </div>

        {/* Browser Permission Status */}
        <div className="pt-3 border-t border-border-subtle space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs text-text-secondary">
              Browser notification permission
            </span>
            <Badge tone={permBadge.tone}>{permBadge.label}</Badge>
          </div>

          <div
            className={cn(
              'rounded-[12px] border px-3 py-2 text-[11.5px] leading-relaxed flex items-start gap-2',
              notificationCapability.permission === 'denied'
                ? 'border-danger/35 bg-danger/10 text-[#eab2ac]'
                : notificationCapability.permission === 'unsupported'
                  ? 'border-border-default bg-white/[0.02] text-text-secondary'
                  : notificationCapability.permission === 'granted'
                    ? 'border-accent-olive/30 bg-accent-olive/10 text-[#d8e3cd]'
                    : 'border-accent-beige/25 bg-accent-beige/[0.06] text-accent-beige'
            )}
          >
            {notificationCapability.permission === 'denied' ||
            notificationCapability.permission === 'unsupported' ? (
              <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
            ) : (
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0 mt-0.5" />
            )}
            <span>{notificationCapability.message}</span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {notificationCapability.supported &&
              notificationCapability.permission !== 'granted' && (
                <Button
                  size="sm"
                  variant="primary"
                  onClick={() => void requestBrowserNotifications()}
                >
                  <Bell className="w-3.5 h-3.5" />
                  {notificationCapability.permission === 'denied'
                    ? 'Check permission again'
                    : 'Allow notifications'}
                </Button>
              )}
            {notificationCapability.permission === 'denied' && (
              <Button
                size="sm"
                variant="ghost"
                onClick={refreshNotificationCapability}
              >
                Refresh status
              </Button>
            )}
            <Button
              size="sm"
              variant="secondary"
              disabled={!n.globalEnabled}
              onClick={() => void sendTestReminder()}
            >
              <Send className="w-3.5 h-3.5" />
              Send test
            </Button>
          </div>
        </div>
      </div>

      {/* Category Reminders */}
      <div
        className={cn(
          'space-y-2.5 transition-opacity',
          !n.globalEnabled && 'opacity-50'
        )}
      >
        <p className="text-[11px] uppercase tracking-[0.14em] text-text-muted font-medium">
          Reminder Categories
        </p>

        {/* Daily Routines */}
        <div className="rounded-[14px] border border-border-subtle bg-bg-input/60 p-3.5 flex items-center justify-between gap-3">
          <div className="flex items-start gap-2.5 min-w-0">
            <Clock className="w-4 h-4 text-accent-beige shrink-0 mt-0.5" />
            <div>
              <p className="text-xs font-medium text-text-primary">
                Daily routine reminders
              </p>
              <p className="text-[11px] text-text-muted mt-0.5">
                Uses each routine’s own reminder toggle and time in My Routine.
              </p>
            </div>
          </div>
          <Toggle
            checked={n.routineReminders.enabled}
            onChange={(checked) =>
              updateNotificationSettings((prev) => ({
                ...prev,
                routineReminders: { enabled: checked },
              }))
            }
            label="Daily routine reminders"
          />
        </div>

        {/* Habit Reminders */}
        <div className="rounded-[14px] border border-border-subtle bg-bg-input/60 p-3.5 space-y-2.5">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-start gap-2.5 min-w-0">
              <Repeat className="w-4 h-4 text-accent-olive-soft shrink-0 mt-0.5" />
              <div>
                <p className="text-xs font-medium text-text-primary">
                  Habit reminders
                </p>
                <p className="text-[11px] text-text-muted mt-0.5">
                  Uses each habit’s reminder time, or the fallback below.
                </p>
              </div>
            </div>
            <Toggle
              checked={n.habitReminders.enabled}
              onChange={(checked) =>
                updateNotificationSettings((prev) => ({
                  ...prev,
                  habitReminders: { ...prev.habitReminders, enabled: checked },
                }))
              }
              label="Habit reminders"
            />
          </div>
          {n.habitReminders.enabled && (
            <div className="flex items-center justify-between gap-3 pt-2 border-t border-border-subtle text-[11.5px] text-text-secondary">
              <span>Fallback habit time</span>
              <TimePickerField
                value={n.habitReminders.defaultTime}
                label="Fallback habit time"
                allowClear={false}
                onChange={(val) =>
                  updateNotificationSettings((prev) => ({
                    ...prev,
                    habitReminders: {
                      ...prev.habitReminders,
                      defaultTime: val,
                    },
                  }))
                }
                className="rounded-[10px] bg-bg-card px-2.5 py-1.5"
              />
            </div>
          )}
        </div>

        {/* Water Intake Reminders */}
        <div className="rounded-[14px] border border-border-subtle bg-bg-input/60 p-3.5 space-y-2.5">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-start gap-2.5 min-w-0">
              <Droplets className="w-4 h-4 text-accent-slate shrink-0 mt-0.5" />
              <div>
                <p className="text-xs font-medium text-text-primary">
                  Water intake reminders
                </p>
                <p className="text-[11px] text-text-muted mt-0.5">
                  Pauses automatically once your daily hydration goal is reached.
                </p>
              </div>
            </div>
            <Toggle
              checked={n.waterReminders.enabled}
              onChange={(checked) =>
                updateNotificationSettings((prev) => ({
                  ...prev,
                  waterReminders: { ...prev.waterReminders, enabled: checked },
                }))
              }
              label="Water intake reminders"
            />
          </div>
          {n.waterReminders.enabled && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-2 border-t border-border-subtle">
              <label className="block">
                <span className="text-[10.5px] text-text-muted">Frequency</span>
                <select
                  value={n.waterReminders.intervalMinutes}
                  onChange={(e) =>
                    updateNotificationSettings((prev) => ({
                      ...prev,
                      waterReminders: {
                        ...prev.waterReminders,
                        intervalMinutes: Number(e.target.value),
                      },
                    }))
                  }
                  className="mt-1 w-full rounded-[10px] bg-bg-card border border-border-default px-2.5 py-1.5 text-xs text-text-primary"
                >
                  {WATER_INTERVALS.map((opt) => (
                    <option key={opt.value} value={opt.value} className="bg-[#191917]">
                      {opt.label}
                    </option>
                  ))}
                </select>
              </label>
              <div className="block">
                <span className="text-[10.5px] text-text-muted block mb-1">From</span>
                <TimePickerField
                  value={n.waterReminders.startTime}
                  label="Water reminders from"
                  allowClear={false}
                  onChange={(val) =>
                    updateNotificationSettings((prev) => ({
                      ...prev,
                      waterReminders: {
                        ...prev.waterReminders,
                        startTime: val,
                      },
                    }))
                  }
                  className="w-full rounded-[10px] bg-bg-card px-2.5 py-1.5"
                />
              </div>
              <div className="block">
                <span className="text-[10.5px] text-text-muted block mb-1">Until</span>
                <TimePickerField
                  value={n.waterReminders.endTime}
                  label="Water reminders until"
                  allowClear={false}
                  onChange={(val) =>
                    updateNotificationSettings((prev) => ({
                      ...prev,
                      waterReminders: {
                        ...prev.waterReminders,
                        endTime: val,
                      },
                    }))
                  }
                  className="w-full rounded-[10px] bg-bg-card px-2.5 py-1.5"
                />
              </div>
            </div>
          )}
        </div>

        {/* Workout Reminder */}
        <div className="rounded-[14px] border border-border-subtle bg-bg-input/60 p-3.5 space-y-2.5">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-start gap-2.5 min-w-0">
              <Dumbbell className="w-4 h-4 text-[#d4a58b] shrink-0 mt-0.5" />
              <div>
                <p className="text-xs font-medium text-text-primary">
                  Workout reminder
                </p>
                <p className="text-[11px] text-text-muted mt-0.5">
                  Skipped automatically if today’s workout is already complete.
                </p>
              </div>
            </div>
            <Toggle
              checked={n.workoutReminders.enabled}
              onChange={(checked) =>
                updateNotificationSettings((prev) => ({
                  ...prev,
                  workoutReminders: { ...prev.workoutReminders, enabled: checked },
                }))
              }
              label="Workout reminder"
            />
          </div>
          {n.workoutReminders.enabled && (
            <div className="flex items-center justify-between gap-3 pt-2 border-t border-border-subtle text-[11.5px] text-text-secondary">
              <span>Reminder time</span>
              <TimePickerField
                value={n.workoutReminders.time}
                label="Workout reminder time"
                allowClear={false}
                onChange={(val) =>
                  updateNotificationSettings((prev) => ({
                    ...prev,
                    workoutReminders: {
                      ...prev.workoutReminders,
                      time: val,
                    },
                  }))
                }
                className="rounded-[10px] bg-bg-card px-2.5 py-1.5"
              />
            </div>
          )}
        </div>

        {/* Meditation Reminder */}
        <div className="rounded-[14px] border border-border-subtle bg-bg-input/60 p-3.5 space-y-2.5">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-start gap-2.5 min-w-0">
              <Wind className="w-4 h-4 text-[#bba9bc] shrink-0 mt-0.5" />
              <div>
                <p className="text-xs font-medium text-text-primary">
                  Meditation reminder
                </p>
                <p className="text-[11px] text-text-muted mt-0.5">
                  Skipped automatically once stillness is logged for the day.
                </p>
              </div>
            </div>
            <Toggle
              checked={n.meditationReminders.enabled}
              onChange={(checked) =>
                updateNotificationSettings((prev) => ({
                  ...prev,
                  meditationReminders: {
                    ...prev.meditationReminders,
                    enabled: checked,
                  },
                }))
              }
              label="Meditation reminder"
            />
          </div>
          {n.meditationReminders.enabled && (
            <div className="flex items-center justify-between gap-3 pt-2 border-t border-border-subtle text-[11.5px] text-text-secondary">
              <span>Reminder time</span>
              <TimePickerField
                value={n.meditationReminders.time}
                label="Meditation reminder time"
                allowClear={false}
                onChange={(val) =>
                  updateNotificationSettings((prev) => ({
                    ...prev,
                    meditationReminders: {
                      ...prev.meditationReminders,
                      time: val,
                    },
                  }))
                }
                className="rounded-[10px] bg-bg-card px-2.5 py-1.5"
              />
            </div>
          )}
        </div>

        {/* Task Deadline Reminders */}
        <div className="rounded-[14px] border border-border-subtle bg-bg-input/60 p-3.5 space-y-2.5">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-start gap-2.5 min-w-0">
              <ListChecks className="w-4 h-4 text-accent-beige shrink-0 mt-0.5" />
              <div>
                <p className="text-xs font-medium text-text-primary">
                  Task deadline reminders
                </p>
                <p className="text-[11px] text-text-muted mt-0.5">
                  Triggers for today’s incomplete tasks that have a due time set.
                </p>
              </div>
            </div>
            <Toggle
              checked={n.taskDeadlineReminders.enabled}
              onChange={(checked) =>
                updateNotificationSettings((prev) => ({
                  ...prev,
                  taskDeadlineReminders: {
                    ...prev.taskDeadlineReminders,
                    enabled: checked,
                  },
                }))
              }
              label="Task deadline reminders"
            />
          </div>
          {n.taskDeadlineReminders.enabled && (
            <label className="flex items-center justify-between gap-3 pt-2 border-t border-border-subtle text-[11.5px] text-text-secondary">
              <span>Notify before deadline</span>
              <select
                value={n.taskDeadlineReminders.leadMinutes}
                onChange={(e) =>
                  updateNotificationSettings((prev) => ({
                    ...prev,
                    taskDeadlineReminders: {
                      ...prev.taskDeadlineReminders,
                      leadMinutes: Number(e.target.value),
                    },
                  }))
                }
                className="rounded-[10px] bg-bg-card border border-border-default px-2.5 py-1 text-xs text-text-primary"
              >
                {DEADLINE_LEADS.map((opt) => (
                  <option key={opt.value} value={opt.value} className="bg-[#191917]">
                    {opt.label}
                  </option>
                ))}
              </select>
            </label>
          )}
        </div>
      </div>

      {/* Upcoming Queue Preview (Live) */}
      <div className="rounded-[14px] border border-border-subtle bg-bg-input/40 p-3.5 space-y-2">
        <div className="flex items-center justify-between text-[11px]">
          <span className="uppercase tracking-[0.14em] text-text-muted">
            Upcoming Today
          </span>
          <span className="font-mono text-text-muted tabular-nums">
            {firedToday} sent today (deduped)
          </span>
        </div>
        {upcoming.length === 0 ? (
          <p className="text-xs text-text-muted leading-relaxed">
            {n.globalEnabled
              ? 'No remaining reminders scheduled for today.'
              : 'Notifications are currently paused globally.'}
          </p>
        ) : (
          <ul className="space-y-1.5">
            {upcoming.map((item) => (
              <li
                key={item.dedupKey}
                className="flex items-center justify-between gap-2 text-xs"
              >
                <span className="text-text-secondary truncate">{item.title}</span>
                <span className="font-mono text-accent-beige shrink-0 tabular-nums">
                  {formatTimeLabel(item.timeLabel)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Honest PWA limitation note */}
      <p className="flex items-start gap-2 text-[11px] text-text-muted leading-relaxed">
        <Info className="w-3.5 h-3.5 shrink-0 mt-0.5 text-text-muted" />
        <span>
          Web PWA note: Scheduled reminders run while RE:SET is open in a browser tab or installed window. Guaranteed wake-up alarms when the app is fully closed require a push server or native Android packaging (Capacitor).
        </span>
      </p>
    </div>
  );
}
