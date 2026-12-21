import { useMemo, useState } from 'react';
import {
  Copy,
  Dumbbell,
  Pencil,
  Play,
  Plus,
  Trash2,
} from 'lucide-react';
import { useApp } from '@/app/AppContext';
import { PageHeader } from '@/components/layout/PageHeader';
import { Card, CardHeader } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { cn } from '@/lib/cn';
import {
  FITNESS_GOAL_LABELS,
  WEEKDAY_NAMES,
  getScheduledWorkoutForDate,
} from '@/lib/workoutAnalytics';
import type { WorkoutExercise, WorkoutPlan } from '@/types/domain';
import { PlanBuilderModal } from '@/features/fitness/components/PlanBuilderModal';
import { WorkoutExecutionView } from '@/features/fitness/components/WorkoutExecutionView';
import { WorkoutHistoryPanel } from '@/features/fitness/components/WorkoutHistoryPanel';
import { WorkoutProgressPanel } from '@/features/fitness/components/WorkoutProgressPanel';

type FitnessTab = 'plans' | 'schedule' | 'history' | 'progress';

interface ActiveExecution {
  planId?: string;
  planName?: string;
  dayLabel: string;
  exercises: WorkoutExercise[];
}

export function FitnessPage() {
  const {
    state,
    todayKey,
    todayRecord,
    saveWorkoutPlan,
    duplicateWorkoutPlan,
    toggleWorkoutPlanActive,
    deleteWorkoutPlan,
    logWorkoutSession,
    deleteWorkoutSession,
  } = useApp();

  const [tab, setTab] = useState<FitnessTab>('plans');
  const [builderOpen, setBuilderOpen] = useState(false);
  const [editingPlan, setEditingPlan] = useState<WorkoutPlan | null>(null);
  const [deletingPlan, setDeletingPlan] = useState<WorkoutPlan | null>(null);
  const [activeExecution, setActiveExecution] = useState<ActiveExecution | null>(null);

  const plans = state?.workoutPlans ?? [];
  const sessions = state?.workoutSessions ?? [];

  const todayScheduled = useMemo(
    () => getScheduledWorkoutForDate(plans, todayKey),
    [plans, todayKey]
  );

  const activePlan = useMemo(
    () => plans.find((p) => p.isActive) ?? null,
    [plans]
  );

  if (!state || !todayRecord) return null;

  if (activeExecution) {
    return (
      <WorkoutExecutionView
        planId={activeExecution.planId}
        planName={activeExecution.planName}
        dayLabel={activeExecution.dayLabel}
        dateKey={todayKey}
        initialExercises={activeExecution.exercises}
        onComplete={logWorkoutSession}
        onCancel={() => setActiveExecution(null)}
      />
    );
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <PageHeader
        eyebrow="Fitness & Strength"
        title="Workout Planner"
        subtitle="Build a workout routine that matches your fitness goals, schedule and experience."
        action={
          <div className="flex flex-wrap gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={() =>
                setActiveExecution({
                  dayLabel: 'Manual Workout',
                  exercises: [],
                })
              }
            >
              <Play className="w-3.5 h-3.5" />
              Start without a plan
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={() => {
                setEditingPlan(null);
                setBuilderOpen(true);
              }}
            >
              <Plus className="w-3.5 h-3.5" />
              Create plan
            </Button>
          </div>
        }
      />

      {/* Today's Scheduled Workout Banner */}
      {todayScheduled && (
        <Card className="border-border-default flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Badge tone={todayScheduled.day.isRestDay ? 'dusk' : 'olive'}>
                {todayScheduled.day.isRestDay ? 'Recovery Day' : 'Scheduled Today'}
              </Badge>
              <span className="text-xs text-text-muted">
                {todayScheduled.plan.name}
              </span>
            </div>
            <h2 className="font-editorial text-2xl text-text-primary">
              {todayScheduled.day.label}
            </h2>
            <p className="text-xs text-text-secondary">
              {todayScheduled.day.isRestDay
                ? 'Take it light today — walk, stretch, and recover.'
                : `${todayScheduled.day.exercises.length} exercises · ~${todayScheduled.plan.preferredDurationMinutes} min`}
            </p>
          </div>
          {!todayScheduled.day.isRestDay && (
            <Button
              variant="primary"
              onClick={() =>
                setActiveExecution({
                  planId: todayScheduled.plan.id,
                  planName: todayScheduled.plan.name,
                  dayLabel: todayScheduled.day.label,
                  exercises: todayScheduled.day.exercises,
                })
              }
            >
              <Play className="w-4 h-4" />
              {todayRecord.workout.completed ? 'Log another session' : 'Start workout'}
            </Button>
          )}
        </Card>
      )}

      {/* Primary CTA when no plans exist yet */}
      {plans.length === 0 && (
        <Card className="p-6 sm:p-8 text-center space-y-4 border-border-default">
          <div className="h-12 w-12 mx-auto rounded-full bg-bg-input border border-border-default text-accent-beige flex items-center justify-center">
            <Dumbbell className="w-5 h-5" />
          </div>
          <div>
            <h2 className="font-editorial text-3xl text-text-primary">
              Create Your Own Workout Plan
            </h2>
            <p className="text-sm text-text-secondary mt-1.5 max-w-md mx-auto leading-relaxed">
              Build a workout routine that matches your fitness goals, schedule and experience.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            <Button
              variant="primary"
              onClick={() => {
                setEditingPlan(null);
                setBuilderOpen(true);
              }}
            >
              <Plus className="w-4 h-4" />
              Create Custom Workout Plan
            </Button>
            <Button
              variant="secondary"
              onClick={() =>
                setActiveExecution({
                  dayLabel: 'Manual Workout',
                  exercises: [],
                })
              }
            >
              Start Without a Plan
            </Button>
          </div>
        </Card>
      )}

      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        {(
          [
            { id: 'plans', label: `Plans (${plans.length})` },
            { id: 'schedule', label: 'Weekly Schedule' },
            { id: 'history', label: `History (${sessions.length})` },
            { id: 'progress', label: 'Progress & PRs' },
          ] as const
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={cn(
              'px-4 py-2 rounded-full text-xs border transition-colors cursor-pointer',
              tab === item.id
                ? 'bg-bg-elevated border-border-strong text-text-primary'
                : 'bg-bg-card border-border-subtle text-text-secondary hover:text-text-primary'
            )}
          >
            {item.label}
          </button>
        ))}
      </div>

      {tab === 'plans' && plans.length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {plans.map((plan) => (
            <Card key={plan.id} className="flex flex-col justify-between gap-4">
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5 mb-1">
                      <Badge tone={plan.isActive ? 'olive' : 'neutral'}>
                        {plan.isActive ? 'Active' : 'Paused'}
                      </Badge>
                      <Badge tone="beige">{FITNESS_GOAL_LABELS[plan.goal]}</Badge>
                      <span className="text-[11px] capitalize text-text-muted">
                        {plan.experience}
                      </span>
                    </div>
                    <h3 className="text-[17px] font-medium text-text-primary truncate">
                      {plan.name}
                    </h3>
                  </div>

                  <div className="flex items-center gap-0.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingPlan(plan);
                        setBuilderOpen(true);
                      }}
                      title="Edit plan"
                      className="p-1.5 text-text-muted hover:text-text-primary cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => duplicateWorkoutPlan(plan.id)}
                      title="Duplicate plan"
                      className="p-1.5 text-text-muted hover:text-text-primary cursor-pointer"
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeletingPlan(plan)}
                      title="Delete plan"
                      className="p-1.5 text-text-muted hover:text-[#df968f] cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <p className="text-xs text-text-muted font-mono">
                  {plan.daysPerWeek} days/week · ~{plan.preferredDurationMinutes} min
                  {plan.reminderEnabled && plan.reminderTime
                    ? ` · Reminder ${plan.reminderTime}`
                    : ''}
                </p>
                {plan.notes && (
                  <p className="text-xs text-text-secondary leading-relaxed">
                    {plan.notes}
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-border-subtle">
                <Button
                  size="sm"
                  variant={plan.isActive ? 'ghost' : 'secondary'}
                  onClick={() => toggleWorkoutPlanActive(plan.id)}
                >
                  {plan.isActive ? 'Pause plan' : 'Set active'}
                </Button>
                <Button
                  size="sm"
                  variant="primary"
                  onClick={() => {
                    const firstTrainingDay = plan.schedule.find((d) => !d.isRestDay);
                    if (!firstTrainingDay) return;
                    setActiveExecution({
                      planId: plan.id,
                      planName: plan.name,
                      dayLabel: firstTrainingDay.label,
                      exercises: firstTrainingDay.exercises,
                    });
                  }}
                >
                  <Play className="w-3.5 h-3.5" />
                  Start session
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      {tab === 'schedule' && (
        activePlan ? (
          <Card>
            <CardHeader
              eyebrow="Active Plan"
              title={`${activePlan.name} — Weekly Schedule`}
              subtitle="Tap Start on any training day to begin execution mode."
            />
            <div className="divide-y divide-border-subtle">
              {activePlan.schedule.map((day) => (
                <div
                  key={day.id}
                  className="py-3 flex flex-wrap items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-mono text-accent-beige">
                      {WEEKDAY_NAMES[day.weekday]}
                    </p>
                    <p className="text-sm text-text-primary font-medium">
                      {day.label}
                    </p>
                    <p className="text-[11px] text-text-muted">
                      {day.isRestDay
                        ? 'Rest & recovery'
                        : `${day.exercises.length} exercises`}
                    </p>
                  </div>
                  {!day.isRestDay && (
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() =>
                        setActiveExecution({
                          planId: activePlan.id,
                          planName: activePlan.name,
                          dayLabel: day.label,
                          exercises: day.exercises,
                        })
                      }
                    >
                      <Play className="w-3 h-3" />
                      Start
                    </Button>
                  )}
                </div>
              ))}
            </div>
          </Card>
        ) : (
          <Card className="p-6 text-center text-xs text-text-muted">
            Activate or create a workout plan to view its weekly schedule.
          </Card>
        )
      )}

      {tab === 'history' && (
        <WorkoutHistoryPanel
          sessions={sessions}
          onDelete={deleteWorkoutSession}
        />
      )}

      {tab === 'progress' && <WorkoutProgressPanel sessions={sessions} />}

      <PlanBuilderModal
        open={builderOpen}
        initialPlan={editingPlan}
        onClose={() => setBuilderOpen(false)}
        onSave={saveWorkoutPlan}
      />

      <ConfirmDialog
        open={Boolean(deletingPlan)}
        title="Delete workout plan?"
        description={
          deletingPlan
            ? `“${deletingPlan.name}” will be removed. All previously recorded workout sessions and personal records remain preserved.`
            : ''
        }
        confirmLabel="Delete plan"
        destructive
        onConfirm={() => {
          if (deletingPlan) deleteWorkoutPlan(deletingPlan.id);
        }}
        onCancel={() => setDeletingPlan(null)}
      />
    </div>
  );
}
