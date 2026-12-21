import { Link } from 'react-router-dom';
import { ArrowUpRight, Check, Dumbbell, Wind } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { OptionPickerField, type OptionItem } from '@/components/ui/OptionPickerField';
import { cn } from '@/lib/cn';
import type { MeditationEntry, WorkoutEntry } from '@/types/domain';

interface WellnessTrackersCardProps {
  workout: WorkoutEntry;
  meditation: MeditationEntry;
  scheduledWorkoutLabel?: string;
  onUpdateWorkout: (patch: Partial<WorkoutEntry>) => void;
  onUpdateMeditation: (patch: Partial<MeditationEntry>) => void;
}

const WORKOUT_PRESETS: OptionItem[] = [
  { value: 'Strength & Mobility', label: 'Strength & Mobility', subtitle: 'Balanced lifting & joint control' },
  { value: 'Upper Body Strength', label: 'Upper Body Strength', subtitle: 'Push, pull & posture focus' },
  { value: 'Zone 2 Run', label: 'Zone 2 Run', subtitle: 'Steady aerobic endurance' },
  { value: 'Yoga Flow', label: 'Yoga Flow', subtitle: 'Flexibility & recovery' },
  { value: 'Brisk Walk', label: 'Brisk Walk', subtitle: 'Low-impact daily movement' },
];

const MEDITATION_PRESETS: OptionItem[] = [
  { value: 'Breath awareness', label: 'Breath awareness', subtitle: 'Anchor attention on natural breath' },
  { value: 'Body scan', label: 'Body scan', subtitle: 'Release tension head to toe' },
  { value: 'Open stillness', label: 'Open stillness', subtitle: 'Unforced quiet observation' },
  { value: 'Walking mindfulness', label: 'Walking mindfulness', subtitle: 'Steady paced awareness' },
];

export function WellnessTrackersCard({
  workout,
  meditation,
  scheduledWorkoutLabel,
  onUpdateWorkout,
  onUpdateMeditation,
}: WellnessTrackersCardProps) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {/* Workout Tracker */}
      <Card className="flex flex-col justify-between gap-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div
              className={cn(
                'h-10 w-10 rounded-[13px] border flex items-center justify-center shrink-0 transition-colors',
                workout.completed
                  ? 'bg-accent-clay/20 border-accent-clay/40 text-[#dca78a]'
                  : 'bg-bg-input border-border-subtle text-text-secondary'
              )}
            >
              <Dumbbell className="w-4.5 h-4.5" strokeWidth={1.75} />
            </div>
            <div className="min-w-0">
              <p className="text-[10.5px] uppercase tracking-[0.14em] text-text-muted">
                Training
              </p>
              <h3 className="text-[15px] font-medium text-text-primary truncate">
                Workout
              </h3>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onUpdateWorkout({ completed: !workout.completed })}
            className={cn(
              'h-8 px-3.5 rounded-full border text-xs font-medium inline-flex items-center gap-1.5 transition-all cursor-pointer shrink-0',
              workout.completed
                ? 'bg-accent-olive/20 border-accent-olive/40 text-accent-olive-soft'
                : 'bg-bg-elevated border-border-default text-text-primary hover:border-accent-beige/40'
            )}
          >
            {workout.completed && <Check className="w-3.5 h-3.5" />}
            {workout.completed ? 'Completed' : 'Mark done'}
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <div className="block">
            <span className="text-[11px] text-text-muted block mb-1">Session</span>
            <OptionPickerField
              value={workout.type}
              title="Workout session"
              eyebrow="Training"
              options={
                WORKOUT_PRESETS.some((p) => p.value === workout.type)
                  ? WORKOUT_PRESETS
                  : [...WORKOUT_PRESETS, { value: workout.type, label: workout.type }]
              }
              onChange={(next) => onUpdateWorkout({ type: next })}
              ariaLabel="Choose workout session"
            />
          </div>
          <label className="block">
            <span className="text-[11px] text-text-muted">Duration (min)</span>
            <input
              type="number"
              min={5}
              max={240}
              step={5}
              value={workout.durationMinutes}
              onChange={(e) =>
                onUpdateWorkout({
                  durationMinutes: Math.max(5, Math.min(240, Number(e.target.value) || 0)),
                })
              }
              className="mt-1 w-full rounded-[11px] bg-bg-input border border-border-default px-3 py-2 text-xs text-text-primary font-mono tabular-nums focus:border-accent-beige/45"
            />
          </label>
        </div>

        <div className="flex items-center justify-between gap-2">
          <div className="flex gap-1.5">
            {(['light', 'moderate', 'strong'] as const).map((level) => (
              <button
                key={level}
                type="button"
                onClick={() => onUpdateWorkout({ intensity: level })}
                className={cn(
                  'px-2.5 py-1 rounded-full text-[11px] capitalize border transition-all cursor-pointer',
                  workout.intensity === level
                    ? 'bg-accent-clay/15 border-accent-clay/35 text-[#dda98c]'
                    : 'bg-transparent border-border-subtle text-text-muted hover:text-text-secondary'
                )}
              >
                {level}
              </button>
            ))}
          </div>
          {workout.completed && (
            <Badge tone="clay" className="font-mono">
              {workout.durationMinutes}m logged
            </Badge>
          )}
        </div>

        <Link
          to="/fitness"
          className="flex items-center justify-between gap-2 rounded-[11px] border border-border-subtle bg-bg-input/60 px-3 py-2 text-xs text-accent-beige hover:border-border-default transition-colors"
        >
          <span className="truncate">
            {scheduledWorkoutLabel
              ? `Today’s plan: ${scheduledWorkoutLabel}`
              : 'Create Your Own Workout Plan'}
          </span>
          <ArrowUpRight className="w-3.5 h-3.5 shrink-0" />
        </Link>
      </Card>

      {/* Meditation Tracker */}
      <Card className="flex flex-col justify-between gap-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div
              className={cn(
                'h-10 w-10 rounded-[13px] border flex items-center justify-center shrink-0 transition-colors',
                meditation.completed
                  ? 'bg-accent-dusk/20 border-accent-dusk/40 text-[#c9b7ca]'
                  : 'bg-bg-input border-border-subtle text-text-secondary'
              )}
            >
              <Wind className="w-4.5 h-4.5" strokeWidth={1.75} />
            </div>
            <div className="min-w-0">
              <p className="text-[10.5px] uppercase tracking-[0.14em] text-text-muted">
                Stillness
              </p>
              <h3 className="text-[15px] font-medium text-text-primary truncate">
                Meditation
              </h3>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onUpdateMeditation({ completed: !meditation.completed })}
            className={cn(
              'h-8 px-3.5 rounded-full border text-xs font-medium inline-flex items-center gap-1.5 transition-all cursor-pointer shrink-0',
              meditation.completed
                ? 'bg-accent-olive/20 border-accent-olive/40 text-accent-olive-soft'
                : 'bg-bg-elevated border-border-default text-text-primary hover:border-accent-beige/40'
            )}
          >
            {meditation.completed && <Check className="w-3.5 h-3.5" />}
            {meditation.completed ? 'Completed' : 'Mark done'}
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <div className="block">
            <span className="text-[11px] text-text-muted block mb-1">Practice</span>
            <OptionPickerField
              value={meditation.style}
              title="Meditation practice"
              eyebrow="Stillness"
              options={MEDITATION_PRESETS}
              onChange={(next) => onUpdateMeditation({ style: next })}
              ariaLabel="Choose meditation practice"
            />
          </div>
          <label className="block">
            <span className="text-[11px] text-text-muted">Minutes</span>
            <input
              type="number"
              min={2}
              max={120}
              step={2}
              value={meditation.durationMinutes}
              onChange={(e) =>
                onUpdateMeditation({
                  durationMinutes: Math.max(2, Math.min(120, Number(e.target.value) || 0)),
                })
              }
              className="mt-1 w-full rounded-[11px] bg-bg-input border border-border-default px-3 py-2 text-xs text-text-primary font-mono tabular-nums focus:border-accent-beige/45"
            />
          </label>
        </div>

        <div className="flex items-center justify-between gap-2">
          <div className="flex gap-1.5">
            {[5, 10, 15, 20].map((mins) => (
              <button
                key={mins}
                type="button"
                onClick={() => onUpdateMeditation({ durationMinutes: mins })}
                className={cn(
                  'px-2.5 py-1 rounded-full text-[11px] font-mono border transition-all cursor-pointer tabular-nums',
                  meditation.durationMinutes === mins
                    ? 'bg-accent-dusk/15 border-accent-dusk/35 text-[#cab8cb]'
                    : 'bg-transparent border-border-subtle text-text-muted hover:text-text-secondary'
                )}
              >
                {mins}m
              </button>
            ))}
          </div>
          {meditation.completed && (
            <Badge tone="dusk" className="font-mono">
              {meditation.durationMinutes}m calm
            </Badge>
          )}
        </div>
      </Card>
    </div>
  );
}
