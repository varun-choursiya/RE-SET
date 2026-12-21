import { Link } from 'react-router-dom';
import { ArrowUpRight, BookOpen, Check, Moon, Sun } from 'lucide-react';
import { Card, CardHeader } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { cn } from '@/lib/cn';
import { calculateRoutineProgress } from '@/lib/calculations';
import { formatTimeLabel } from '@/lib/date';
import type { RoutineBlock } from '@/types/domain';

interface RoutineSummaryCardProps {
  morningRoutine?: RoutineBlock;
  learningRoutine?: RoutineBlock;
  eveningRoutine?: RoutineBlock;
  completedStepIds: string[];
  onToggleStep: (stepId: string) => void;
}

function RoutineColumn({
  label,
  icon,
  routine,
  completedStepIds,
  onToggleStep,
}: {
  label: string;
  icon: React.ReactNode;
  routine?: RoutineBlock;
  completedStepIds: string[];
  onToggleStep: (stepId: string) => void;
}) {
  if (!routine) {
    return (
      <div className="rounded-[16px] border border-dashed border-border-default p-4 flex flex-col justify-between">
        <div className="flex items-center gap-2 text-xs text-text-secondary mb-2">
          {icon}
          <span className="uppercase tracking-[0.12em]">{label}</span>
        </div>
        <p className="text-xs text-text-muted leading-relaxed">
          No {label.toLowerCase()} ritual scheduled for today.
        </p>
      </div>
    );
  }

  const prog = calculateRoutineProgress(routine, completedStepIds);

  return (
    <div className="rounded-[16px] border border-border-subtle bg-bg-input/55 p-4 flex flex-col">
      <div className="flex items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-accent-beige shrink-0">{icon}</span>
          <div className="min-w-0">
            <p className="text-[10.5px] uppercase tracking-[0.14em] text-text-muted">
              {routine.startTime
                ? `${label} · ${formatTimeLabel(routine.startTime)}`
                : `${label} · Flexible timing`}
            </p>
            <p className="text-sm font-medium text-text-primary truncate">
              {routine.title}
            </p>
          </div>
        </div>
        <span className="font-mono text-[11px] text-accent-olive-soft tabular-nums shrink-0">
          {prog.percentage}%
        </span>
      </div>

      <div className="h-1 rounded-full bg-white/[0.06] overflow-hidden mb-3">
        <div
          className="h-full rounded-full bg-accent-olive transition-all duration-500"
          style={{ width: `${prog.percentage}%` }}
        />
      </div>

      <ul className="space-y-1.5">
        {routine.steps
          .filter((step) => step.enabled !== false && !step.isSleepTracking)
          .map((step) => {
          const done = completedStepIds.includes(step.id);
          return (
            <li key={step.id}>
              <button
                type="button"
                onClick={() => onToggleStep(step.id)}
                className={cn(
                  'w-full flex items-center gap-2.5 rounded-[10px] px-2.5 py-2 text-left transition-all cursor-pointer',
                  done
                    ? 'bg-accent-olive/[0.08] text-text-muted'
                    : 'hover:bg-white/[0.035] text-text-primary'
                )}
              >
                <span
                  className={cn(
                    'h-4 w-4 rounded-full border flex items-center justify-center shrink-0 transition-all',
                    done
                      ? 'bg-accent-olive border-accent-olive text-bg-base'
                      : 'border-border-strong'
                  )}
                >
                  {done && <Check className="w-2.5 h-2.5" strokeWidth={2.8} />}
                </span>
                <span
                  className={cn(
                    'text-[12.5px] flex-1 min-w-0 truncate',
                    done && 'line-through'
                  )}
                >
                  {step.title}
                </span>
                <span className="font-mono text-[10px] text-text-muted shrink-0">
                  {step.durationMinutes}m
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export function RoutineSummaryCard({
  morningRoutine,
  learningRoutine,
  eveningRoutine,
  completedStepIds,
  onToggleStep,
}: RoutineSummaryCardProps) {
  return (
    <Card>
      <CardHeader
        eyebrow="Anchors"
        title="Daily routine"
        subtitle="Essential recurring activities — customize timings anytime in My Routine."
        action={
          <Link
            to="/routine"
            className="inline-flex items-center gap-1 text-xs text-accent-beige hover:text-text-primary transition-colors"
          >
            Manage
            <ArrowUpRight className="w-3.5 h-3.5" />
          </Link>
        }
      />

      {!morningRoutine && !learningRoutine && !eveningRoutine ? (
        <EmptyState
          icon={<Sun className="w-4 h-4" />}
          title="No anchor routines yet"
          description="Add your essential starter tasks or build a custom schedule in My Routine."
          action={
            <Link
              to="/routine"
              className="text-xs text-accent-beige underline underline-offset-4"
            >
              Open My Routine
            </Link>
          }
        />
      ) : (
        <div
          className={cn(
            'grid grid-cols-1 gap-3.5',
            learningRoutine ? 'md:grid-cols-3' : 'md:grid-cols-2'
          )}
        >
          <RoutineColumn
            label="Morning"
            icon={<Sun className="w-4 h-4" />}
            routine={morningRoutine}
            completedStepIds={completedStepIds}
            onToggleStep={onToggleStep}
          />
          {learningRoutine && (
            <RoutineColumn
              label="Learning"
              icon={<BookOpen className="w-4 h-4 text-accent-olive-soft" />}
              routine={learningRoutine}
              completedStepIds={completedStepIds}
              onToggleStep={onToggleStep}
            />
          )}
          <RoutineColumn
            label="Evening"
            icon={<Moon className="w-4 h-4 text-accent-dusk" />}
            routine={eveningRoutine}
            completedStepIds={completedStepIds}
            onToggleStep={onToggleStep}
          />
        </div>
      )}
    </Card>
  );
}
