import { useEffect, useState } from 'react';
import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { Toggle } from '@/components/ui/Toggle';
import { TimePickerField } from '@/components/ui/TimePickerField';
import { cn } from '@/lib/cn';
import { createId } from '@/lib/id';
import {
  FITNESS_GOAL_LABELS,
  MUSCLE_GROUP_LABELS,
  WEEKDAY_NAMES,
  createDefaultWeeklySchedule,
} from '@/lib/workoutAnalytics';
import type {
  ExerciseType,
  ExperienceLevel,
  FitnessGoal,
  MuscleGroup,
  WorkoutDayPlan,
  WorkoutExercise,
  WorkoutPlan,
} from '@/types/domain';

interface PlanBuilderModalProps {
  open: boolean;
  initialPlan: WorkoutPlan | null;
  onClose: () => void;
  onSave: (
    plan: Omit<WorkoutPlan, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }
  ) => void;
}

const GOALS = Object.keys(FITNESS_GOAL_LABELS) as FitnessGoal[];
const MUSCLES = Object.keys(MUSCLE_GROUP_LABELS) as MuscleGroup[];
const EXPERIENCES: ExperienceLevel[] = ['beginner', 'intermediate', 'advanced'];
const EXERCISE_TYPES: { id: ExerciseType; label: string }[] = [
  { id: 'reps', label: 'Reps / Weight' },
  { id: 'time', label: 'Time-based' },
  { id: 'distance', label: 'Distance-based' },
];

export function PlanBuilderModal({
  open,
  initialPlan,
  onClose,
  onSave,
}: PlanBuilderModalProps) {
  const [name, setName] = useState('');
  const [goal, setGoal] = useState<FitnessGoal>('general-fitness');
  const [experience, setExperience] = useState<ExperienceLevel>('beginner');
  const [daysPerWeek, setDaysPerWeek] = useState(4);
  const [preferredDurationMinutes, setPreferredDurationMinutes] = useState(45);
  const [notes, setNotes] = useState('');
  const [isActive, setIsActive] = useState(true);
  const [reminderEnabled, setReminderEnabled] = useState(true);
  const [reminderTime, setReminderTime] = useState('07:30');
  const [schedule, setSchedule] = useState<WorkoutDayPlan[]>(() =>
    createDefaultWeeklySchedule()
  );
  const [selectedDayIdx, setSelectedDayIdx] = useState(0);
  const [step, setStep] = useState<'details' | 'schedule'>('details');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setStep('details');
    setSelectedDayIdx(0);
    if (initialPlan) {
      setName(initialPlan.name);
      setGoal(initialPlan.goal);
      setExperience(initialPlan.experience);
      setDaysPerWeek(initialPlan.daysPerWeek);
      setPreferredDurationMinutes(initialPlan.preferredDurationMinutes);
      setNotes(initialPlan.notes ?? '');
      setIsActive(initialPlan.isActive);
      setReminderEnabled(initialPlan.reminderEnabled);
      setReminderTime(initialPlan.reminderTime ?? '07:30');
      setSchedule(
        initialPlan.schedule.map((d) => ({
          ...d,
          exercises: d.exercises.map((ex) => ({ ...ex })),
        }))
      );
    } else {
      setName('');
      setGoal('general-fitness');
      setExperience('beginner');
      setDaysPerWeek(4);
      setPreferredDurationMinutes(45);
      setNotes('');
      setIsActive(true);
      setReminderEnabled(true);
      setReminderTime('07:30');
      setSchedule(createDefaultWeeklySchedule());
    }
  }, [open, initialPlan]);

  const activeDay = schedule[selectedDayIdx] ?? schedule[0];

  const updateDay = (idx: number, patch: Partial<WorkoutDayPlan>) => {
    setSchedule((prev) =>
      prev.map((d, i) => (i === idx ? { ...d, ...patch } : d))
    );
  };

  const swapDayOrder = (idx: number, dir: 'up' | 'down') => {
    setSchedule((prev) => {
      const target = dir === 'up' ? idx - 1 : idx + 1;
      if (target < 0 || target >= prev.length) return prev;
      const next = [...prev];
      const temp = next[idx];
      next[idx] = next[target];
      next[target] = temp;
      return next;
    });
    setSelectedDayIdx((prev) => {
      const target = dir === 'up' ? prev - 1 : prev + 1;
      return Math.max(0, Math.min(schedule.length - 1, target));
    });
  };

  const addExercise = () => {
    const newEx: WorkoutExercise = {
      id: createId('wex'),
      name: '',
      muscleGroup: 'full-body',
      type: 'reps',
      sets: 3,
      reps: 10,
      targetWeightKg: undefined,
      durationSeconds: 60,
      distanceKm: 1,
      restSeconds: 60,
      notes: '',
    };
    updateDay(selectedDayIdx, {
      isRestDay: false,
      exercises: [...activeDay.exercises, newEx],
    });
  };

  const updateExercise = (exId: string, patch: Partial<WorkoutExercise>) => {
    updateDay(selectedDayIdx, {
      exercises: activeDay.exercises.map((ex) =>
        ex.id === exId ? { ...ex, ...patch } : ex
      ),
    });
  };

  const removeExercise = (exId: string) => {
    updateDay(selectedDayIdx, {
      exercises: activeDay.exercises.filter((ex) => ex.id !== exId),
    });
  };

  const moveExercise = (idx: number, dir: 'up' | 'down') => {
    const target = dir === 'up' ? idx - 1 : idx + 1;
    if (target < 0 || target >= activeDay.exercises.length) return;
    const next = [...activeDay.exercises];
    const tmp = next[idx];
    next[idx] = next[target];
    next[target] = tmp;
    updateDay(selectedDayIdx, { exercises: next });
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setStep('details');
      setError('Give your workout plan a name.');
      return;
    }

    const cleanedSchedule = schedule.map((day) => ({
      ...day,
      label: day.label.trim() || (day.isRestDay ? 'Rest / Recovery' : WEEKDAY_NAMES[day.weekday]),
      exercises: day.isRestDay
        ? []
        : day.exercises
            .map((ex) => ({
              ...ex,
              name: ex.name.trim(),
              sets: Math.max(1, Math.min(20, Number(ex.sets) || 1)),
              restSeconds: Math.max(0, Math.min(600, Number(ex.restSeconds) || 0)),
            }))
            .filter((ex) => ex.name.length > 0),
    }));

    const activeDaysCount = cleanedSchedule.filter((d) => !d.isRestDay).length;

    onSave({
      id: initialPlan?.id,
      name: name.trim(),
      goal,
      experience,
      daysPerWeek: activeDaysCount || daysPerWeek,
      preferredDurationMinutes: Math.max(
        10,
        Math.min(240, Number(preferredDurationMinutes) || 45)
      ),
      notes: notes.trim() || undefined,
      isActive,
      reminderEnabled,
      reminderTime: reminderEnabled ? reminderTime : undefined,
      schedule: cleanedSchedule,
    });
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={initialPlan ? 'Edit Workout Plan' : 'Create Custom Workout Plan'}
      subtitle="Build a workout routine that matches your fitness goals, schedule and experience."
      maxWidthClass="max-w-2xl"
    >
      <form onSubmit={handleSave} className="space-y-5">
        {/* Step switcher */}
        <div className="grid grid-cols-2 gap-1 rounded-full border border-border-subtle bg-bg-input p-1">
          <button
            type="button"
            onClick={() => setStep('details')}
            className={cn(
              'py-2 rounded-full text-xs font-medium transition-colors cursor-pointer',
              step === 'details'
                ? 'bg-bg-elevated text-text-primary border border-border-default'
                : 'text-text-secondary border border-transparent'
            )}
          >
            1. Plan Details
          </button>
          <button
            type="button"
            onClick={() => setStep('schedule')}
            className={cn(
              'py-2 rounded-full text-xs font-medium transition-colors cursor-pointer',
              step === 'schedule'
                ? 'bg-bg-elevated text-text-primary border border-border-default'
                : 'text-text-secondary border border-transparent'
            )}
          >
            2. Weekly Schedule & Exercises
          </button>
        </div>

        {step === 'details' ? (
          <div className="space-y-4">
            <label className="block">
              <span className="text-xs text-text-secondary">Plan name</span>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Calm Strength 4-Day Split"
                className="mt-1 w-full rounded-[12px] bg-bg-input border border-border-default px-3.5 py-2.5 text-sm text-text-primary placeholder:text-text-muted"
              />
            </label>

            <div>
              <span className="text-xs text-text-secondary block mb-1.5">Fitness goal</span>
              <div className="flex flex-wrap gap-1.5">
                {GOALS.map((g) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => setGoal(g)}
                    className={cn(
                      'px-3 py-1.5 rounded-full text-xs border transition-colors cursor-pointer',
                      goal === g
                        ? 'bg-accent-beige/15 border-accent-beige/40 text-accent-beige'
                        : 'bg-bg-input border-border-subtle text-text-secondary hover:border-border-default'
                    )}
                  >
                    {FITNESS_GOAL_LABELS[g]}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <label className="block">
                <span className="text-xs text-text-secondary">Experience level</span>
                <select
                  value={experience}
                  onChange={(e) => setExperience(e.target.value as ExperienceLevel)}
                  className="mt-1 w-full rounded-[12px] bg-bg-input border border-border-default px-3 py-2 text-sm text-text-primary capitalize"
                >
                  {EXPERIENCES.map((ex) => (
                    <option key={ex} value={ex} className="bg-[#191917]">
                      {ex}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block">
                <span className="text-xs text-text-secondary">Target days / week</span>
                <input
                  type="number"
                  min={1}
                  max={7}
                  value={daysPerWeek}
                  onChange={(e) => setDaysPerWeek(Number(e.target.value))}
                  className="mt-1 w-full rounded-[12px] bg-bg-input border border-border-default px-3 py-2 text-sm font-mono text-text-primary"
                />
              </label>

              <label className="block">
                <span className="text-xs text-text-secondary">Duration (min)</span>
                <input
                  type="number"
                  min={10}
                  max={240}
                  step={5}
                  value={preferredDurationMinutes}
                  onChange={(e) => setPreferredDurationMinutes(Number(e.target.value))}
                  className="mt-1 w-full rounded-[12px] bg-bg-input border border-border-default px-3 py-2 text-sm font-mono text-text-primary"
                />
              </label>
            </div>

            <label className="block">
              <span className="text-xs text-text-secondary">Notes (optional)</span>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Warmup cues, injury modifications, or focus reminders…"
                className="mt-1 w-full rounded-[12px] bg-bg-input border border-border-default px-3.5 py-2 text-sm text-text-primary placeholder:text-text-muted resize-none"
              />
            </label>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="rounded-[13px] border border-border-subtle bg-bg-input/60 p-3 flex items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-medium text-text-primary">Active plan</p>
                  <p className="text-[11px] text-text-muted">Shows in Today & Routine</p>
                </div>
                <Toggle checked={isActive} onChange={setIsActive} label="Set plan active" />
              </div>

              <div className="rounded-[13px] border border-border-subtle bg-bg-input/60 p-3 flex items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-medium text-text-primary">Workout reminder</p>
                  <p className="text-[11px] text-text-muted">Skips rest days</p>
                </div>
                <div className="flex items-center gap-2">
                  {reminderEnabled && (
                    <TimePickerField
                      value={reminderTime}
                      onChange={setReminderTime}
                      label="Workout reminder time"
                      allowClear={false}
                      className="rounded-[8px] bg-bg-card px-2 py-1 text-[11px]"
                    />
                  )}
                  <Toggle
                    checked={reminderEnabled}
                    onChange={setReminderEnabled}
                    label="Toggle workout plan reminder"
                  />
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Day selector pills */}
            <div className="flex gap-1.5 overflow-x-auto pb-1">
              {schedule.map((day, idx) => (
                <button
                  key={day.id}
                  type="button"
                  onClick={() => setSelectedDayIdx(idx)}
                  className={cn(
                    'px-3 py-1.5 rounded-full text-xs border whitespace-nowrap shrink-0 cursor-pointer transition-colors',
                    idx === selectedDayIdx
                      ? 'bg-accent-beige text-bg-base border-accent-beige font-medium'
                      : day.isRestDay
                        ? 'bg-bg-input border-border-subtle text-text-muted'
                        : 'bg-bg-card border-border-default text-text-secondary hover:text-text-primary'
                  )}
                >
                  {WEEKDAY_NAMES[day.weekday].slice(0, 3)}
                  {day.isRestDay ? ' · Rest' : ` · ${day.exercises.length}`}
                </button>
              ))}
            </div>

            {/* Selected day config */}
            <div className="rounded-[16px] border border-border-default bg-bg-input/60 p-4 space-y-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 flex-1 min-w-[180px]">
                  <span className="text-xs font-mono text-accent-beige shrink-0">
                    {WEEKDAY_NAMES[activeDay.weekday]}
                  </span>
                  <input
                    value={activeDay.label}
                    onChange={(e) =>
                      updateDay(selectedDayIdx, { label: e.target.value })
                    }
                    placeholder="e.g. Chest + Triceps"
                    className="flex-1 min-w-0 rounded-[10px] bg-bg-card border border-border-default px-3 py-1.5 text-xs text-text-primary"
                  />
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={selectedDayIdx === 0}
                    onClick={() => swapDayOrder(selectedDayIdx, 'up')}
                    aria-label="Move day earlier"
                    className="p-1.5 rounded-full border border-border-subtle text-text-muted hover:text-text-primary disabled:opacity-30 cursor-pointer"
                  >
                    <ArrowUp className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    disabled={selectedDayIdx === schedule.length - 1}
                    onClick={() => swapDayOrder(selectedDayIdx, 'down')}
                    aria-label="Move day later"
                    className="p-1.5 rounded-full border border-border-subtle text-text-muted hover:text-text-primary disabled:opacity-30 cursor-pointer"
                  >
                    <ArrowDown className="w-3 h-3" />
                  </button>
                  <span className="text-[11px] text-text-muted">Rest day</span>
                  <Toggle
                    checked={activeDay.isRestDay}
                    onChange={(checked) =>
                      updateDay(selectedDayIdx, {
                        isRestDay: checked,
                        label: checked ? 'Rest / Recovery' : activeDay.label,
                      })
                    }
                    label="Toggle rest day"
                  />
                </div>
              </div>

              {activeDay.isRestDay ? (
                <p className="text-xs text-text-muted py-3 text-center">
                  Scheduled as a recovery day. Turn off Rest day to add exercises.
                </p>
              ) : (
                <div className="space-y-3">
                  {activeDay.exercises.map((ex, exIdx) => (
                    <div
                      key={ex.id}
                      className="rounded-[13px] border border-border-subtle bg-bg-card p-3 space-y-2.5"
                    >
                      <div className="flex items-center gap-2">
                        <input
                          value={ex.name}
                          onChange={(e) =>
                            updateExercise(ex.id, { name: e.target.value })
                          }
                          placeholder="Exercise name (e.g. Incline Dumbbell Press)"
                          className="flex-1 min-w-0 rounded-[10px] bg-bg-input border border-border-default px-3 py-1.5 text-xs text-text-primary"
                        />
                        <button
                          type="button"
                          disabled={exIdx === 0}
                          onClick={() => moveExercise(exIdx, 'up')}
                          className="p-1 text-text-muted hover:text-text-primary disabled:opacity-25 cursor-pointer"
                          aria-label="Move exercise up"
                        >
                          <ArrowUp className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          disabled={exIdx === activeDay.exercises.length - 1}
                          onClick={() => moveExercise(exIdx, 'down')}
                          className="p-1 text-text-muted hover:text-text-primary disabled:opacity-25 cursor-pointer"
                          aria-label="Move exercise down"
                        >
                          <ArrowDown className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => removeExercise(ex.id)}
                          className="p-1 text-text-muted hover:text-[#df968f] cursor-pointer"
                          aria-label="Remove exercise"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                        <label className="block">
                          <span className="text-[10px] text-text-muted">Muscle group</span>
                          <select
                            value={ex.muscleGroup}
                            onChange={(e) =>
                              updateExercise(ex.id, {
                                muscleGroup: e.target.value as MuscleGroup,
                              })
                            }
                            className="mt-0.5 w-full rounded-[9px] bg-bg-input border border-border-subtle px-2 py-1.5 text-[11px] text-text-primary"
                          >
                            {MUSCLES.map((m) => (
                              <option key={m} value={m} className="bg-[#191917]">
                                {MUSCLE_GROUP_LABELS[m]}
                              </option>
                            ))}
                          </select>
                        </label>

                        <label className="block">
                          <span className="text-[10px] text-text-muted">Type</span>
                          <select
                            value={ex.type}
                            onChange={(e) =>
                              updateExercise(ex.id, {
                                type: e.target.value as ExerciseType,
                              })
                            }
                            className="mt-0.5 w-full rounded-[9px] bg-bg-input border border-border-subtle px-2 py-1.5 text-[11px] text-text-primary"
                          >
                            {EXERCISE_TYPES.map((t) => (
                              <option key={t.id} value={t.id} className="bg-[#191917]">
                                {t.label}
                              </option>
                            ))}
                          </select>
                        </label>

                        <label className="block">
                          <span className="text-[10px] text-text-muted">Sets</span>
                          <input
                            type="number"
                            min={1}
                            max={20}
                            value={ex.sets}
                            onChange={(e) =>
                              updateExercise(ex.id, { sets: Number(e.target.value) })
                            }
                            className="mt-0.5 w-full rounded-[9px] bg-bg-input border border-border-subtle px-2 py-1.5 text-[11px] font-mono text-text-primary"
                          />
                        </label>

                        <label className="block">
                          <span className="text-[10px] text-text-muted">Rest (sec)</span>
                          <input
                            type="number"
                            min={0}
                            max={600}
                            step={15}
                            value={ex.restSeconds}
                            onChange={(e) =>
                              updateExercise(ex.id, {
                                restSeconds: Number(e.target.value),
                              })
                            }
                            className="mt-0.5 w-full rounded-[9px] bg-bg-input border border-border-subtle px-2 py-1.5 text-[11px] font-mono text-text-primary"
                          />
                        </label>
                      </div>

                      {/* Conditional target fields by exercise type */}
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                        {ex.type === 'reps' && (
                          <>
                            <label className="block">
                              <span className="text-[10px] text-text-muted">Reps / set</span>
                              <input
                                type="number"
                                min={1}
                                max={200}
                                value={ex.reps ?? 10}
                                onChange={(e) =>
                                  updateExercise(ex.id, { reps: Number(e.target.value) })
                                }
                                className="mt-0.5 w-full rounded-[9px] bg-bg-input border border-border-subtle px-2 py-1.5 text-[11px] font-mono text-text-primary"
                              />
                            </label>
                            <label className="block">
                              <span className="text-[10px] text-text-muted">Weight kg (opt.)</span>
                              <input
                                type="number"
                                min={0}
                                max={500}
                                step={0.5}
                                value={ex.targetWeightKg ?? ''}
                                onChange={(e) =>
                                  updateExercise(ex.id, {
                                    targetWeightKg: e.target.value
                                      ? Number(e.target.value)
                                      : undefined,
                                  })
                                }
                                placeholder="Bodyweight"
                                className="mt-0.5 w-full rounded-[9px] bg-bg-input border border-border-subtle px-2 py-1.5 text-[11px] font-mono text-text-primary"
                              />
                            </label>
                          </>
                        )}

                        {ex.type === 'time' && (
                          <label className="block">
                            <span className="text-[10px] text-text-muted">Duration (sec)</span>
                            <input
                              type="number"
                              min={5}
                              max={7200}
                              step={5}
                              value={ex.durationSeconds ?? 60}
                              onChange={(e) =>
                                updateExercise(ex.id, {
                                  durationSeconds: Number(e.target.value),
                                })
                              }
                              className="mt-0.5 w-full rounded-[9px] bg-bg-input border border-border-subtle px-2 py-1.5 text-[11px] font-mono text-text-primary"
                            />
                          </label>
                        )}

                        {ex.type === 'distance' && (
                          <label className="block">
                            <span className="text-[10px] text-text-muted">Distance (km)</span>
                            <input
                              type="number"
                              min={0.1}
                              max={200}
                              step={0.1}
                              value={ex.distanceKm ?? 1}
                              onChange={(e) =>
                                updateExercise(ex.id, {
                                  distanceKm: Number(e.target.value),
                                })
                              }
                              className="mt-0.5 w-full rounded-[9px] bg-bg-input border border-border-subtle px-2 py-1.5 text-[11px] font-mono text-text-primary"
                            />
                          </label>
                        )}

                        <label className="block col-span-2 sm:col-span-1">
                          <span className="text-[10px] text-text-muted">Notes (opt.)</span>
                          <input
                            value={ex.notes ?? ''}
                            onChange={(e) =>
                              updateExercise(ex.id, { notes: e.target.value })
                            }
                            placeholder="Form cue…"
                            className="mt-0.5 w-full rounded-[9px] bg-bg-input border border-border-subtle px-2 py-1.5 text-[11px] text-text-primary"
                          />
                        </label>
                      </div>
                    </div>
                  ))}

                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={addExercise}
                    className="w-full"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add exercise to {WEEKDAY_NAMES[activeDay.weekday]}
                  </Button>
                </div>
              )}
            </div>
          </div>
        )}

        {error && <p className="text-xs text-[#df968f]">{error}</p>}

        <div className="flex items-center justify-between gap-2 pt-2 border-t border-border-subtle">
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <div className="flex gap-2">
            {step === 'details' ? (
              <Button variant="primary" onClick={() => setStep('schedule')}>
                Next: Schedule
              </Button>
            ) : (
              <Button type="submit" variant="primary">
                {initialPlan ? 'Save changes' : 'Save workout plan'}
              </Button>
            )}
          </div>
        </div>
      </form>
    </Modal>
  );
}
