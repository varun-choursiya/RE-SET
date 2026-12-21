import {
  ArrowDown,
  ArrowUp,
  Bell,
  BellOff,
  Check,
  Clock,
  Moon,
  Pencil,
  Repeat,
  Trash2,
} from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { cn } from '@/lib/cn';
import { calculateRoutineProgress } from '@/lib/calculations';
import { formatTimeLabel } from '@/lib/date';
import type { RoutineBlock, WeekdayIndex } from '@/types/domain';

const DAY_LABELS: Record<WeekdayIndex, string> = {
  0: 'Sun',
  1: 'Mon',
  2: 'Tue',
  3: 'Wed',
  4: 'Thu',
  5: 'Fri',
  6: 'Sat',
};

function describeRecurrence(routine: RoutineBlock): string {
  switch (routine.recurrence) {
    case 'daily':
      return 'Every day';
    case 'weekdays':
      return 'Mon – Fri';
    case 'weekends':
      return 'Sat – Sun';
    case 'custom': {
      const days = [...(routine.customDays ?? [])].sort((a, b) => a - b);
      return days.length > 0 ? days.map((d) => DAY_LABELS[d]).join(', ') : 'No days';
    }
    default:
      return routine.recurrence;
  }
}

interface RoutineBlockCardProps {
  routine: RoutineBlock;
  completedStepIds: string[];
  scheduledToday: boolean;
  onToggleStep: (stepId: string) => void;
  onToggleStepEnabled: (routineId: string, stepId: string) => void;
  onReorderStep: (routineId: string, stepId: string, direction: 'up' | 'down') => void;
  onEdit: (routine: RoutineBlock) => void;
  onDelete: (routine: RoutineBlock) => void;
}

export function RoutineBlockCard({
  routine,
  completedStepIds,
  scheduledToday,
  onToggleStep,
  onToggleStepEnabled,
  onReorderStep,
  onEdit,
  onDelete,
}: RoutineBlockCardProps) {
  const prog = calculateRoutineProgress(routine, completedStepIds);
  const totalMinutes = routine.steps
    .filter((s) => s.enabled !== false && !s.isSleepTracking)
    .reduce((sum, s) => sum + s.durationMinutes, 0);

  return (
    <Card className="flex flex-col gap-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2 mb-1">
            <span className="font-mono text-xs text-accent-beige tabular-nums">
              {routine.startTime ? formatTimeLabel(routine.startTime) : 'Flexible timing'}
            </span>
            <Badge tone={scheduledToday ? 'olive' : 'neutral'}>
              {scheduledToday ? 'Today' : 'Off day'}
            </Badge>
            <span className="inline-flex items-center gap-1 text-[11px] text-text-muted">
              <Repeat className="w-3 h-3" />
              {describeRecurrence(routine)}
            </span>
          </div>
          <h3 className="text-[17px] font-medium text-text-primary leading-snug">
            {routine.title}
          </h3>
          <div className="flex flex-wrap items-center gap-3 mt-1 text-[11.5px] text-text-secondary">
            <span className="inline-flex items-center gap-1 font-mono">
              <Clock className="w-3 h-3 text-text-muted" />
              {totalMinutes} min
            </span>
            <span className="inline-flex items-center gap-1">
              {routine.reminderEnabled ? (
                <>
                  <Bell className="w-3 h-3 text-accent-beige" />
                  Reminder {formatTimeLabel(routine.reminderTime ?? routine.startTime)}
                </>
              ) : (
                <>
                  <BellOff className="w-3 h-3 text-text-muted" />
                  No reminder
                </>
              )}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => onEdit(routine)}
            aria-label={`Edit ${routine.title}`}
            title="Edit & reschedule"
            className="h-8 w-8 rounded-full flex items-center justify-center text-text-muted hover:text-text-primary hover:bg-white/[0.05] cursor-pointer"
          >
            <Pencil className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onDelete(routine)}
            aria-label={`Delete ${routine.title}`}
            className="h-8 w-8 rounded-full flex items-center justify-center text-text-muted hover:text-[#df968f] hover:bg-danger/10 cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Progress line */}
      <div>
        <div className="flex items-center justify-between text-[11px] mb-1.5">
          <span className="text-text-muted">
            {prog.completed} of {prog.total} active steps completed today
          </span>
          <span className="font-mono text-accent-olive-soft tabular-nums">
            {prog.percentage}%
          </span>
        </div>
        <div className="h-1.5 rounded-full bg-white/[0.06] overflow-hidden">
          <div
            className="h-full rounded-full bg-accent-olive transition-all duration-500"
            style={{ width: `${prog.percentage}%` }}
          />
        </div>
      </div>

      <ul className="space-y-1.5">
        {routine.steps.map((step, idx) => {
          const isEnabled = step.enabled !== false;
          const done = completedStepIds.includes(step.id);

          if (step.isSleepTracking) {
            return (
              <li
                key={step.id}
                className="flex items-center gap-3 rounded-[12px] border border-accent-dusk/25 bg-accent-dusk/[0.07] px-3 py-2.5 text-xs"
              >
                <Moon className="w-4 h-4 text-accent-dusk shrink-0" />
                <div className="min-w-0 flex-1">
                  <p className="text-text-primary font-medium">{step.title}</p>
                  <p className="text-[11px] text-text-muted">
                    {step.description ?? 'Tracked via Sleep Schedule card (not counted as a task)'}
                  </p>
                </div>
                <Badge tone="dusk">Tracker</Badge>
              </li>
            );
          }

          return (
            <li
              key={step.id}
              className={cn(
                'flex items-center gap-2 rounded-[12px] border px-3 py-2 transition-all',
                !isEnabled
                  ? 'border-border-subtle bg-white/[0.01] opacity-55'
                  : done
                    ? 'border-accent-olive/25 bg-accent-olive/[0.07]'
                    : 'border-border-subtle bg-bg-input/50 hover:border-border-default'
              )}
            >
              <button
                type="button"
                disabled={!isEnabled}
                onClick={() => onToggleStep(step.id)}
                className="flex items-start gap-2.5 flex-1 min-w-0 text-left cursor-pointer disabled:cursor-not-allowed"
              >
                <span
                  className={cn(
                    'mt-0.5 h-4.5 w-4.5 rounded-full border flex items-center justify-center shrink-0 transition-all',
                    done && isEnabled
                      ? 'bg-accent-olive border-accent-olive text-bg-base'
                      : 'border-border-strong'
                  )}
                >
                  {done && isEnabled && <Check className="w-2.5 h-2.5" strokeWidth={2.8} />}
                </span>
                <div className="min-w-0 flex-1">
                  <p
                    className={cn(
                      'text-[13px] leading-snug truncate',
                      done && isEnabled
                        ? 'text-text-muted line-through'
                        : 'text-text-primary'
                    )}
                  >
                    {step.title}
                  </p>
                  <div className="flex flex-wrap items-center gap-2 text-[10.5px] text-text-muted mt-0.5">
                    {step.startTime && (
                      <span className="font-mono text-accent-beige/80">
                        {formatTimeLabel(step.startTime)}
                      </span>
                    )}
                    {step.category && <span>{step.category}</span>}
                    {step.durationMinutes > 0 && (
                      <span className="font-mono">{step.durationMinutes}m</span>
                    )}
                  </div>
                </div>
              </button>

              <div className="flex items-center gap-0.5 shrink-0">
                <button
                  type="button"
                  disabled={idx === 0}
                  onClick={() => onReorderStep(routine.id, step.id, 'up')}
                  aria-label={`Move ${step.title} up`}
                  className="p-1 text-text-muted hover:text-text-primary disabled:opacity-20 cursor-pointer"
                >
                  <ArrowUp className="w-3 h-3" />
                </button>
                <button
                  type="button"
                  disabled={idx === routine.steps.length - 1}
                  onClick={() => onReorderStep(routine.id, step.id, 'down')}
                  aria-label={`Move ${step.title} down`}
                  className="p-1 text-text-muted hover:text-text-primary disabled:opacity-20 cursor-pointer"
                >
                  <ArrowDown className="w-3 h-3" />
                </button>
                <button
                  type="button"
                  onClick={() => onToggleStepEnabled(routine.id, step.id)}
                  title={isEnabled ? 'Disable activity' : 'Enable activity'}
                  className={cn(
                    'ml-1 px-2 py-0.5 rounded-full text-[10px] border cursor-pointer transition-colors',
                    isEnabled
                      ? 'border-border-subtle text-text-muted hover:text-text-primary'
                      : 'border-accent-beige/35 text-accent-beige bg-accent-beige/10'
                  )}
                >
                  {isEnabled ? 'On' : 'Off'}
                </button>
              </div>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}
