import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { AlertCircle, Check, Plus, Trash2 } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { Toggle } from '@/components/ui/Toggle';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { TimePickerField } from '@/components/ui/TimePickerField';
import { OptionPickerField } from '@/components/ui/OptionPickerField';
import { cn } from '@/lib/cn';
import { createId } from '@/lib/id';
import type {
  RecurrencePattern,
  RoutineBlock,
  RoutinePeriod,
  RoutineStep,
  WeekdayIndex,
} from '@/types/domain';

const WEEKDAYS: { index: WeekdayIndex; short: string }[] = [
  { index: 0, short: 'S' },
  { index: 1, short: 'M' },
  { index: 2, short: 'T' },
  { index: 3, short: 'W' },
  { index: 4, short: 'T' },
  { index: 5, short: 'F' },
  { index: 6, short: 'S' },
];

interface RoutineModalProps {
  open: boolean;
  initialRoutine: RoutineBlock | null;
  defaultPeriod: RoutinePeriod;
  onClose: () => void;
  onSave: (
    payload: Omit<RoutineBlock, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }
  ) => void | Promise<void>;
}

function serializeSnapshot(state: {
  title: string;
  period: RoutinePeriod;
  startTime: string;
  recurrence: RecurrencePattern;
  customDays: WeekdayIndex[];
  reminderEnabled: boolean;
  reminderTime: string;
  steps: RoutineStep[];
}): string {
  return JSON.stringify({
    ...state,
    customDays: [...state.customDays].sort((a, b) => a - b),
    steps: state.steps.map((s) => ({
      id: s.id,
      title: s.title,
      durationMinutes: s.durationMinutes,
      startTime: s.startTime ?? '',
      enabled: s.enabled !== false,
    })),
  });
}

export function RoutineModal({
  open,
  initialRoutine,
  defaultPeriod,
  onClose,
  onSave,
}: RoutineModalProps) {
  const formId = useId();
  const [title, setTitle] = useState('');
  const [period, setPeriod] = useState<RoutinePeriod>(defaultPeriod);
  const [startTime, setStartTime] = useState('07:00');
  const [recurrence, setRecurrence] = useState<RecurrencePattern>('daily');
  const [customDays, setCustomDays] = useState<WeekdayIndex[]>([1, 2, 3, 4, 5]);
  const [reminderEnabled, setReminderEnabled] = useState(true);
  const [reminderTime, setReminderTime] = useState('06:55');
  const [steps, setSteps] = useState<RoutineStep[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [showDiscardConfirm, setShowDiscardConfirm] = useState(false);
  const initialSnapshotRef = useRef<string>('');

  useEffect(() => {
    if (!open) return;
    setError(null);
    setSaving(false);
    setShowDiscardConfirm(false);

    if (initialRoutine) {
      const nextDays = initialRoutine.customDays ?? [1, 2, 3, 4, 5];
      const nextReminderTime =
        initialRoutine.reminderTime ?? initialRoutine.startTime;
      const nextSteps = initialRoutine.steps.map((s) => ({ ...s }));
      setTitle(initialRoutine.title);
      setPeriod(initialRoutine.period);
      setStartTime(initialRoutine.startTime);
      setRecurrence(initialRoutine.recurrence);
      setCustomDays(nextDays);
      setReminderEnabled(initialRoutine.reminderEnabled);
      setReminderTime(nextReminderTime);
      setSteps(nextSteps);
      initialSnapshotRef.current = serializeSnapshot({
        title: initialRoutine.title,
        period: initialRoutine.period,
        startTime: initialRoutine.startTime,
        recurrence: initialRoutine.recurrence,
        customDays: nextDays,
        reminderEnabled: initialRoutine.reminderEnabled,
        reminderTime: nextReminderTime,
        steps: nextSteps,
      });
    } else {
      const defaults: Record<RoutinePeriod, string> = {
        morning: '06:30',
        'learning-productivity': '09:00',
        afternoon: '13:30',
        evening: '18:30',
        'sleep-recovery': '22:30',
      };
      const defaultStart = defaults[defaultPeriod];
      const defaultSteps: RoutineStep[] = [
        {
          id: createId('step'),
          title: '',
          durationMinutes: 15,
          startTime: defaultStart,
          enabled: true,
        },
      ];
      setTitle('');
      setPeriod(defaultPeriod);
      setStartTime(defaultStart);
      setRecurrence('daily');
      setCustomDays([1, 2, 3, 4, 5]);
      setReminderEnabled(true);
      setReminderTime(defaultStart);
      setSteps(defaultSteps);
      initialSnapshotRef.current = serializeSnapshot({
        title: '',
        period: defaultPeriod,
        startTime: defaultStart,
        recurrence: 'daily',
        customDays: [1, 2, 3, 4, 5],
        reminderEnabled: true,
        reminderTime: defaultStart,
        steps: defaultSteps,
      });
    }
  }, [open, initialRoutine, defaultPeriod]);

  const isDirty = useMemo(() => {
    if (!open || !initialSnapshotRef.current) return false;
    const current = serializeSnapshot({
      title,
      period,
      startTime,
      recurrence,
      customDays,
      reminderEnabled,
      reminderTime,
      steps,
    });
    return current !== initialSnapshotRef.current;
  }, [
    open,
    title,
    period,
    startTime,
    recurrence,
    customDays,
    reminderEnabled,
    reminderTime,
    steps,
  ]);

  const requestClose = () => {
    if (saving) return;
    if (isDirty) {
      setShowDiscardConfirm(true);
      return;
    }
    onClose();
  };

  const toggleDay = (day: WeekdayIndex) => {
    setCustomDays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]
    );
  };

  const addStep = () => {
    setSteps((prev) => [
      ...prev,
      {
        id: createId('step'),
        title: '',
        durationMinutes: 10,
        startTime: startTime,
        enabled: true,
      },
    ]);
  };

  const updateStep = (id: string, patch: Partial<RoutineStep>) => {
    setSteps((prev) => prev.map((s) => (s.id === id ? { ...s, ...patch } : s)));
  };

  const removeStep = (id: string) => {
    setSteps((prev) => prev.filter((s) => s.id !== id));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;
    setError(null);

    const cleanedTitle = title.trim();
    const cleanedSteps = steps
      .map((s) => ({
        ...s,
        title: s.title.trim(),
        durationMinutes: s.isSleepTracking
          ? 0
          : Math.max(1, Math.min(240, Number(s.durationMinutes) || 5)),
      }))
      .filter((s) => s.title.length > 0);

    if (!cleanedTitle) {
      setError('Give your routine a short, clear title.');
      return;
    }
    if (cleanedSteps.length === 0) {
      setError('Add at least one activity step to this routine.');
      return;
    }
    if (recurrence === 'custom' && customDays.length === 0) {
      setError('Pick at least one weekday for custom recurrence.');
      return;
    }

    setSaving(true);
    try {
      await onSave({
        id: initialRoutine?.id,
        title: cleanedTitle,
        period,
        startTime,
        recurrence,
        customDays: recurrence === 'custom' ? customDays : undefined,
        reminderEnabled,
        reminderTime: reminderEnabled ? reminderTime : undefined,
        steps: cleanedSteps,
      });
      onClose();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not save routine changes. Your edits are still here — please try again.'
      );
    } finally {
      setSaving(false);
    }
  };

  const footerContent = (
    <div className="space-y-2.5">
      {error && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-[11px] border border-danger/35 bg-danger/10 px-3 py-2 text-xs text-[#ebb2ac] leading-relaxed"
        >
          <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}
      <div className="flex items-center justify-between gap-2.5">
        <span className="text-[11px] text-text-muted hidden sm:inline">
          {isDirty ? 'Unsaved changes' : 'All changes saved'}
        </span>
        <div className="flex items-center gap-2 ml-auto w-full sm:w-auto">
          <Button
            variant="ghost"
            disabled={saving}
            onClick={requestClose}
            className="flex-1 sm:flex-none"
          >
            Cancel
          </Button>
          <Button
            type="submit"
            form={formId}
            variant="primary"
            disabled={saving}
            className="flex-1 sm:flex-none min-w-[140px]"
          >
            <Check className="w-4 h-4" />
            {saving
              ? 'Saving…'
              : initialRoutine
                ? 'Save Changes'
                : 'Create Routine'}
          </Button>
        </div>
      </div>
    </div>
  );

  return (
    <>
      <Modal
        open={open}
        onClose={requestClose}
        title={initialRoutine ? 'Edit Routine' : 'Create Routine'}
        subtitle="Customize timings, recurrence, reminders, and activities."
        footer={footerContent}
        maxWidthClass="max-w-xl"
      >
        <form id={formId} onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
          <label className="block">
            <span className="text-xs text-text-secondary">Routine title</span>
            <input
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (error) setError(null);
              }}
              placeholder="e.g. Grounded Morning"
              className="mt-1 w-full rounded-[12px] bg-bg-input border border-border-default px-3.5 py-2.5 text-sm text-text-primary placeholder:text-text-muted focus:border-accent-beige/55"
            />
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <span className="text-xs text-text-secondary block mb-1">Section</span>
              <OptionPickerField
                value={period}
                title="Routine period"
                eyebrow="Schedule"
                options={[
                  { value: 'morning', label: 'Morning' },
                  { value: 'learning-productivity', label: 'Learning & Productivity' },
                  { value: 'afternoon', label: 'Afternoon' },
                  { value: 'evening', label: 'Evening' },
                  { value: 'sleep-recovery', label: 'Sleep & Recovery' },
                ]}
                onChange={(val) => setPeriod(val as RoutinePeriod)}
                className="rounded-[12px] px-3 py-2.5 text-sm"
              />
            </div>

            <div className="block">
              <span className="text-xs text-text-secondary block mb-1">Start time</span>
              <TimePickerField
                value={startTime}
                onChange={setStartTime}
                placeholder="Flexible"
                label="Routine start time"
                className="w-full rounded-[12px] px-3.5 py-2.5 text-sm"
              />
            </div>
          </div>

          {/* Recurrence */}
          <div>
            <span className="text-xs text-text-secondary block mb-1.5">Recurrence</span>
            <div className="flex flex-wrap gap-1.5">
              {(['daily', 'weekdays', 'weekends', 'custom'] as const).map((pat) => (
                <button
                  key={pat}
                  type="button"
                  onClick={() => setRecurrence(pat)}
                  className={cn(
                    'px-3 py-1.5 rounded-full text-xs border capitalize transition-all cursor-pointer',
                    recurrence === pat
                      ? 'bg-accent-beige/15 border-accent-beige/40 text-accent-beige'
                      : 'bg-bg-input border-border-subtle text-text-secondary hover:border-border-default'
                  )}
                >
                  {pat}
                </button>
              ))}
            </div>
            {recurrence === 'custom' && (
              <div className="flex gap-1.5 mt-2.5">
                {WEEKDAYS.map((day) => {
                  const active = customDays.includes(day.index);
                  return (
                    <button
                      key={day.index}
                      type="button"
                      onClick={() => toggleDay(day.index)}
                      className={cn(
                        'h-8 w-8 rounded-full text-xs border transition-all cursor-pointer',
                        active
                          ? 'bg-accent-olive/25 border-accent-olive text-accent-olive-soft'
                          : 'bg-bg-input border-border-subtle text-text-muted'
                      )}
                    >
                      {day.short}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Reminder */}
          <div className="rounded-[14px] border border-border-subtle bg-bg-input/60 p-3.5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs font-medium text-text-primary">Reminder cue</p>
              <p className="text-[11px] text-text-muted">
                Used by your active notification settings.
              </p>
            </div>
            <div className="flex items-center gap-2.5">
              {reminderEnabled && (
                <TimePickerField
                  value={reminderTime}
                  onChange={setReminderTime}
                  label="Routine reminder time"
                  allowClear={false}
                  className="rounded-[10px] bg-bg-card px-2.5 py-1.5"
                />
              )}
              <Toggle
                checked={reminderEnabled}
                onChange={setReminderEnabled}
                label="Toggle reminder"
              />
            </div>
          </div>

          {/* Steps (mobile-friendly wrapping rows!) */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs text-text-secondary">
                Routine steps ({steps.length})
              </span>
              <button
                type="button"
                onClick={addStep}
                className="inline-flex items-center gap-1 text-xs text-accent-beige hover:text-text-primary cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Add step
              </button>
            </div>
            <div className="space-y-2.5">
              {steps.map((step, idx) => (
                <div
                  key={step.id}
                  className="rounded-[12px] border border-border-subtle bg-bg-input/50 p-2.5 space-y-2 sm:space-y-0 sm:flex sm:items-center sm:gap-2"
                >
                  <div className="flex items-center gap-2 flex-1 min-w-0">
                    <span className="font-mono text-[11px] text-text-muted w-4 shrink-0">
                      {idx + 1}
                    </span>
                    <input
                      value={step.title}
                      onChange={(e) => {
                        updateStep(step.id, { title: e.target.value });
                        if (error) setError(null);
                      }}
                      placeholder="Activity description…"
                      className="flex-1 min-w-0 rounded-[10px] bg-bg-card border border-border-default px-3 py-2 text-xs text-text-primary placeholder:text-text-muted"
                    />
                    <button
                      type="button"
                      onClick={() => removeStep(step.id)}
                      aria-label="Remove step"
                      className="p-1.5 text-text-muted hover:text-[#df968f] cursor-pointer sm:hidden shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="flex items-center gap-2 pl-6 sm:pl-0 shrink-0">
                    <TimePickerField
                      value={step.startTime ?? ''}
                      onChange={(val) =>
                        updateStep(step.id, { startTime: val || undefined })
                      }
                      placeholder="Time"
                      label={`Step time · ${step.title || 'Activity'}`}
                      ariaLabel="Step start time"
                      className="rounded-[10px] bg-bg-card px-2.5 py-1.5 text-[11px] shrink-0"
                    />
                    {!step.isSleepTracking && (
                      <>
                        <input
                          type="number"
                          min={1}
                          max={240}
                          value={step.durationMinutes}
                          onChange={(e) =>
                            updateStep(step.id, {
                              durationMinutes: Number(e.target.value),
                            })
                          }
                          aria-label="Duration in minutes"
                          className="w-14 rounded-[10px] bg-bg-card border border-border-default px-2 py-1.5 text-xs text-text-primary font-mono text-center"
                        />
                        <span className="text-[10.5px] text-text-muted">min</span>
                      </>
                    )}
                    <button
                      type="button"
                      onClick={() => removeStep(step.id)}
                      aria-label="Remove step"
                      className="hidden sm:inline-flex p-1.5 text-text-muted hover:text-[#df968f] cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={showDiscardConfirm}
        title="Discard unsaved changes?"
        description="You have unsaved edits to this routine. Do you want to continue editing or discard your changes?"
        confirmLabel="Discard changes"
        cancelLabel="Continue editing"
        destructive
        onConfirm={() => {
          setShowDiscardConfirm(false);
          onClose();
        }}
        onCancel={() => setShowDiscardConfirm(false)}
      />
    </>
  );
}
