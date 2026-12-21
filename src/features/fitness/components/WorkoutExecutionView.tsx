import { useEffect, useMemo, useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  Plus,
  SkipForward,
  Timer,
  Trophy,
  X,
} from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { cn } from '@/lib/cn';
import { createId } from '@/lib/id';
import { formatDurationClock } from '@/lib/workoutAnalytics';
import type {
  CompletedExerciseLog,
  CompletedSetLog,
  ExerciseType,
  ISODateKey,
  WorkoutExercise,
  WorkoutSessionLog,
} from '@/types/domain';

interface WorkoutExecutionViewProps {
  planId?: string;
  planName?: string;
  dayLabel: string;
  dateKey: ISODateKey;
  initialExercises: WorkoutExercise[];
  onComplete: (session: Omit<WorkoutSessionLog, 'id'>) => WorkoutSessionLog;
  onCancel: () => void;
}

export function WorkoutExecutionView({
  planId,
  planName,
  dayLabel,
  dateKey,
  initialExercises,
  onComplete,
  onCancel,
}: WorkoutExecutionViewProps) {
  const [startedAt] = useState(() => new Date().toISOString());
  const [elapsedSec, setElapsedSec] = useState(0);
  const [paused, setPaused] = useState(false);

  const [exercises, setExercises] = useState<CompletedExerciseLog[]>(() =>
    initialExercises.length > 0
      ? initialExercises.map((ex) => ({
          exerciseId: ex.id,
          name: ex.name,
          muscleGroup: ex.muscleGroup,
          type: ex.type,
          skipped: false,
          sets: Array.from({ length: Math.max(1, ex.sets) }, (_, i) => ({
            setIndex: i + 1,
            completed: false,
            reps: ex.type === 'reps' ? ex.reps ?? 10 : undefined,
            weightKg: ex.type === 'reps' ? ex.targetWeightKg : undefined,
            durationSeconds: ex.type === 'time' ? ex.durationSeconds ?? 60 : undefined,
            distanceKm: ex.type === 'distance' ? ex.distanceKm ?? 1 : undefined,
          })),
        }))
      : [
          {
            exerciseId: createId('wex'),
            name: 'Freeform Exercise',
            muscleGroup: 'full-body',
            type: 'reps',
            skipped: false,
            sets: [{ setIndex: 1, completed: false, reps: 10, weightKg: 0 }],
          },
        ]
  );

  const [restByExId] = useState<Record<string, number>>(() => {
    const map: Record<string, number> = {};
    for (const ex of initialExercises) map[ex.id] = ex.restSeconds;
    return map;
  });

  const [currentIdx, setCurrentIdx] = useState(0);
  const [restRemaining, setRestRemaining] = useState<number>(0);
  const [summary, setSummary] = useState<WorkoutSessionLog | null>(null);
  const [newExName, setNewExName] = useState('');
  const [newExType, setNewExType] = useState<ExerciseType>('reps');
  const [showAddInline, setShowAddInline] = useState(false);
  const [notes, setNotes] = useState('');

  // Elapsed workout timer
  useEffect(() => {
    if (paused || summary) return;
    const id = window.setInterval(() => setElapsedSec((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, [paused, summary]);

  // Rest countdown timer
  useEffect(() => {
    if (paused || restRemaining <= 0 || summary) return;
    const id = window.setInterval(() => {
      setRestRemaining((s) => Math.max(0, s - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [paused, restRemaining, summary]);

  const currentEx = exercises[currentIdx];

  const stats = useMemo(() => {
    let totalSets = 0;
    let completedSets = 0;
    let completedExCount = 0;
    let totalVolume = 0;
    for (const ex of exercises) {
      if (ex.skipped) continue;
      totalSets += ex.sets.length;
      const doneInEx = ex.sets.filter((s) => s.completed);
      completedSets += doneInEx.length;
      if (doneInEx.length > 0) completedExCount += 1;
      for (const s of doneInEx) {
        if (s.weightKg && s.reps) totalVolume += s.weightKg * s.reps;
      }
    }
    const pct = totalSets > 0 ? Math.round((completedSets / totalSets) * 100) : 0;
    return { totalSets, completedSets, completedExCount, totalVolume: Math.round(totalVolume), pct };
  }, [exercises]);

  const updateSet = (exIdx: number, setIdx: number, patch: Partial<CompletedSetLog>) => {
    setExercises((prev) =>
      prev.map((ex, i) =>
        i === exIdx
          ? {
              ...ex,
              sets: ex.sets.map((s, si) => (si === setIdx ? { ...s, ...patch } : s)),
            }
          : ex
      )
    );
  };

  const toggleSetComplete = (exIdx: number, setIdx: number) => {
    const ex = exercises[exIdx];
    const target = ex.sets[setIdx];
    const nextDone = !target.completed;
    updateSet(exIdx, setIdx, { completed: nextDone });
    if (nextDone) {
      const restSec = restByExId[ex.exerciseId] ?? 60;
      if (restSec > 0) setRestRemaining(restSec);
    }
  };

  const addSetToCurrent = () => {
    setExercises((prev) =>
      prev.map((ex, i) => {
        if (i !== currentIdx) return ex;
        const last = ex.sets[ex.sets.length - 1];
        return {
          ...ex,
          sets: [
            ...ex.sets,
            {
              setIndex: ex.sets.length + 1,
              completed: false,
              reps: last?.reps,
              weightKg: last?.weightKg,
              durationSeconds: last?.durationSeconds,
              distanceKm: last?.distanceKm,
            },
          ],
        };
      })
    );
  };

  const skipCurrentExercise = () => {
    setExercises((prev) =>
      prev.map((ex, i) => (i === currentIdx ? { ...ex, skipped: true } : ex))
    );
    if (currentIdx < exercises.length - 1) setCurrentIdx((i) => i + 1);
  };

  const addExerciseDuringWorkout = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newExName.trim()) return;
    const added: CompletedExerciseLog = {
      exerciseId: createId('wex'),
      name: newExName.trim(),
      muscleGroup: 'full-body',
      type: newExType,
      skipped: false,
      sets: [
        {
          setIndex: 1,
          completed: false,
          reps: newExType === 'reps' ? 10 : undefined,
          weightKg: newExType === 'reps' ? 0 : undefined,
          durationSeconds: newExType === 'time' ? 60 : undefined,
          distanceKm: newExType === 'distance' ? 1 : undefined,
        },
      ],
    };
    setExercises((prev) => [...prev, added]);
    setCurrentIdx(exercises.length);
    setNewExName('');
    setShowAddInline(false);
  };

  const handleFinish = () => {
    const finishedAt = new Date().toISOString();
    const saved = onComplete({
      planId,
      planName,
      dayLabel,
      date: dateKey,
      startedAt,
      finishedAt,
      durationMinutes: Math.max(1, Math.round(elapsedSec / 60)),
      totalSetsCompleted: stats.completedSets,
      exercisesCompleted: stats.completedExCount,
      totalVolumeKg: stats.totalVolume,
      exercises,
      notes: notes.trim() || undefined,
    });
    setSummary(saved);
  };

  if (summary) {
    return (
      <div className="max-w-lg mx-auto py-8 space-y-6 animate-fade-in">
        <Card padding="lg" className="text-center space-y-5 border-accent-olive/35">
          <div className="h-14 w-14 mx-auto rounded-full bg-accent-olive/20 border border-accent-olive/40 text-accent-olive-soft flex items-center justify-center">
            <Trophy className="w-6 h-6" />
          </div>
          <div>
            <p className="text-[11px] uppercase tracking-[0.18em] text-text-muted">
              Workout Complete
            </p>
            <h1 className="font-editorial text-4xl text-text-primary mt-1">
              {summary.dayLabel}
            </h1>
            <p className="text-xs text-text-secondary mt-1">
              Saved to your workout history & synced with today’s progress.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3 text-left">
            {[
              { label: 'Duration', value: `${summary.durationMinutes} min` },
              { label: 'Sets completed', value: String(summary.totalSetsCompleted) },
              { label: 'Exercises', value: String(summary.exercisesCompleted) },
              {
                label: 'Total volume',
                value: summary.totalVolumeKg > 0 ? `${summary.totalVolumeKg} kg` : '—',
              },
            ].map((item) => (
              <div
                key={item.label}
                className="rounded-[14px] border border-border-subtle bg-bg-input p-3.5"
              >
                <p className="text-[10.5px] uppercase tracking-[0.12em] text-text-muted">
                  {item.label}
                </p>
                <p className="font-editorial text-2xl text-text-primary mt-0.5 tabular-nums">
                  {item.value}
                </p>
              </div>
            ))}
          </div>

          <Button variant="primary" size="lg" className="w-full" onClick={onCancel}>
            Back to Fitness
          </Button>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-5 animate-fade-in">
      {/* Execution Header */}
      <Card padding="sm" className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-[10.5px] uppercase tracking-[0.14em] text-text-muted">
            {planName ?? 'Manual Session'} · {stats.pct}% complete
          </p>
          <h1 className="font-editorial text-2xl sm:text-3xl text-text-primary leading-tight">
            {dayLabel}
          </h1>
        </div>

        <div className="flex items-center gap-2">
          <span className="font-mono text-lg text-accent-beige tabular-nums px-3 py-1 rounded-full bg-bg-input border border-border-subtle">
            {formatDurationClock(elapsedSec)}
          </span>
          <Button
            size="icon"
            variant="secondary"
            onClick={() => setPaused((p) => !p)}
            aria-label={paused ? 'Resume workout' : 'Pause workout'}
          >
            {paused ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
          </Button>
          <Button size="sm" variant="ghost" onClick={onCancel}>
            <X className="w-3.5 h-3.5" />
            Cancel
          </Button>
        </div>
      </Card>

      {/* Progress bar */}
      <div className="h-1.5 rounded-full bg-white/[0.06] overflow-hidden">
        <div
          className="h-full rounded-full bg-accent-olive transition-all duration-300"
          style={{ width: `${stats.pct}%` }}
        />
      </div>

      {/* Live Rest Timer */}
      {restRemaining > 0 && (
        <div className="rounded-[14px] border border-accent-beige/35 bg-accent-beige/[0.08] px-4 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-accent-beige">
            <Timer className="w-4 h-4" />
            <span className="text-xs font-medium">Rest timer</span>
            <span className="font-mono text-base tabular-nums">
              {formatDurationClock(restRemaining)}
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <Button
              size="sm"
              variant="secondary"
              onClick={() => setRestRemaining((r) => r + 15)}
            >
              +15s
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setRestRemaining(0)}>
              Skip
            </Button>
          </div>
        </div>
      )}

      {/* Exercise Navigation Strip */}
      <div className="flex gap-1.5 overflow-x-auto pb-1">
        {exercises.map((ex, i) => {
          const allDone = ex.sets.every((s) => s.completed);
          return (
            <button
              key={ex.exerciseId}
              type="button"
              onClick={() => setCurrentIdx(i)}
              className={cn(
                'px-3 py-1.5 rounded-full text-xs border whitespace-nowrap shrink-0 cursor-pointer transition-colors',
                i === currentIdx
                  ? 'bg-accent-beige text-bg-base border-accent-beige font-medium'
                  : ex.skipped
                    ? 'bg-bg-input border-border-subtle text-text-muted line-through'
                    : allDone
                      ? 'bg-accent-olive/20 border-accent-olive/40 text-accent-olive-soft'
                      : 'bg-bg-card border-border-default text-text-secondary'
              )}
            >
              {i + 1}. {ex.name}
            </button>
          );
        })}
      </div>

      {/* Active Exercise Card */}
      {currentEx && (
        <Card padding="lg" className="space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <Badge tone="neutral" className="mb-1.5 capitalize">
                {currentEx.muscleGroup.replace('-', ' ')} · {currentEx.type}
              </Badge>
              <input
                value={currentEx.name}
                onChange={(e) =>
                  setExercises((prev) =>
                    prev.map((ex, i) =>
                      i === currentIdx ? { ...ex, name: e.target.value } : ex
                    )
                  )
                }
                aria-label="Edit exercise name"
                className="block w-full bg-transparent font-editorial text-3xl text-text-primary border-b border-transparent focus:border-accent-beige/40"
              />
            </div>
            <Button size="sm" variant="ghost" onClick={skipCurrentExercise}>
              <SkipForward className="w-3.5 h-3.5" />
              Skip
            </Button>
          </div>

          {/* Sets Table */}
          <div className="space-y-2">
            {currentEx.sets.map((s, sIdx) => (
              <div
                key={s.setIndex}
                className={cn(
                  'flex flex-wrap sm:flex-nowrap items-center gap-2.5 rounded-[12px] border px-3 py-2.5 transition-colors',
                  s.completed
                    ? 'border-accent-olive/35 bg-accent-olive/[0.08]'
                    : 'border-border-subtle bg-bg-input/60'
                )}
              >
                <span className="font-mono text-xs text-text-muted w-12 shrink-0">
                  Set {s.setIndex}
                </span>

                {currentEx.type === 'reps' && (
                  <>
                    <label className="flex items-center gap-1.5 text-xs text-text-secondary">
                      <input
                        type="number"
                        min={0}
                        max={200}
                        value={s.reps ?? 0}
                        onChange={(e) =>
                          updateSet(currentIdx, sIdx, { reps: Number(e.target.value) })
                        }
                        className="w-16 rounded-[9px] bg-bg-card border border-border-default px-2 py-1 text-xs font-mono text-center text-text-primary"
                      />
                      <span>reps</span>
                    </label>
                    <label className="flex items-center gap-1.5 text-xs text-text-secondary">
                      <input
                        type="number"
                        min={0}
                        max={500}
                        step={0.5}
                        value={s.weightKg ?? 0}
                        onChange={(e) =>
                          updateSet(currentIdx, sIdx, {
                            weightKg: Number(e.target.value),
                          })
                        }
                        className="w-16 rounded-[9px] bg-bg-card border border-border-default px-2 py-1 text-xs font-mono text-center text-text-primary"
                      />
                      <span>kg</span>
                    </label>
                  </>
                )}

                {currentEx.type === 'time' && (
                  <label className="flex items-center gap-1.5 text-xs text-text-secondary">
                    <input
                      type="number"
                      min={1}
                      max={7200}
                      value={s.durationSeconds ?? 60}
                      onChange={(e) =>
                        updateSet(currentIdx, sIdx, {
                          durationSeconds: Number(e.target.value),
                        })
                      }
                      className="w-20 rounded-[9px] bg-bg-card border border-border-default px-2 py-1 text-xs font-mono text-center text-text-primary"
                    />
                    <span>sec</span>
                  </label>
                )}

                {currentEx.type === 'distance' && (
                  <label className="flex items-center gap-1.5 text-xs text-text-secondary">
                    <input
                      type="number"
                      min={0}
                      max={200}
                      step={0.1}
                      value={s.distanceKm ?? 1}
                      onChange={(e) =>
                        updateSet(currentIdx, sIdx, {
                          distanceKm: Number(e.target.value),
                        })
                      }
                      className="w-20 rounded-[9px] bg-bg-card border border-border-default px-2 py-1 text-xs font-mono text-center text-text-primary"
                    />
                    <span>km</span>
                  </label>
                )}

                <button
                  type="button"
                  onClick={() => toggleSetComplete(currentIdx, sIdx)}
                  className={cn(
                    'ml-auto h-8 px-3 rounded-full border text-xs font-medium inline-flex items-center gap-1 cursor-pointer transition-colors shrink-0',
                    s.completed
                      ? 'bg-accent-olive border-accent-olive text-bg-base'
                      : 'bg-bg-elevated border-border-default text-text-primary hover:border-accent-beige/50'
                  )}
                >
                  <Check className="w-3.5 h-3.5" />
                  {s.completed ? 'Done' : 'Complete'}
                </button>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
            <Button size="sm" variant="secondary" onClick={addSetToCurrent}>
              <Plus className="w-3.5 h-3.5" />
              Add set
            </Button>

            <div className="flex items-center gap-2">
              <Button
                size="sm"
                variant="ghost"
                disabled={currentIdx === 0}
                onClick={() => setCurrentIdx((i) => i - 1)}
              >
                <ChevronLeft className="w-4 h-4" />
                Prev
              </Button>
              <Button
                size="sm"
                variant="secondary"
                disabled={currentIdx >= exercises.length - 1}
                onClick={() => setCurrentIdx((i) => i + 1)}
              >
                Next
                <ChevronRight className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </Card>
      )}

      {/* Add exercise mid-workout */}
      {showAddInline ? (
        <form
          onSubmit={addExerciseDuringWorkout}
          className="card-surface p-4 flex flex-wrap gap-2 items-center"
        >
          <input
            value={newExName}
            onChange={(e) => setNewExName(e.target.value)}
            placeholder="New exercise name…"
            autoFocus
            className="flex-1 min-w-[160px] rounded-full bg-bg-input border border-border-default px-4 py-2 text-xs text-text-primary"
          />
          <select
            value={newExType}
            onChange={(e) => setNewExType(e.target.value as ExerciseType)}
            className="rounded-full bg-bg-input border border-border-default px-3 py-2 text-xs text-text-primary"
          >
            <option value="reps" className="bg-[#191917]">Reps</option>
            <option value="time" className="bg-[#191917]">Time</option>
            <option value="distance" className="bg-[#191917]">Distance</option>
          </select>
          <Button type="submit" size="sm" variant="primary">
            Add
          </Button>
          <Button size="sm" variant="ghost" onClick={() => setShowAddInline(false)}>
            Cancel
          </Button>
        </form>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Button size="sm" variant="ghost" onClick={() => setShowAddInline(true)}>
            <Plus className="w-3.5 h-3.5" />
            Add exercise mid-workout
          </Button>
        </div>
      )}

      {/* Notes + Finish */}
      <Card padding="sm" className="space-y-3">
        <input
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Optional session notes (energy, form cues, PRs)…"
          className="w-full rounded-[12px] bg-bg-input border border-border-subtle px-3.5 py-2.5 text-xs text-text-primary placeholder:text-text-muted"
        />
        <div className="flex items-center justify-between gap-3">
          <p className="text-xs text-text-muted font-mono tabular-nums">
            {stats.completedSets} sets done · {stats.totalVolume} kg volume
          </p>
          <Button variant="primary" size="lg" onClick={handleFinish}>
            Finish workout
          </Button>
        </div>
      </Card>
    </div>
  );
}
