import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowUpRight,
  BookOpen,
  CalendarClock,
  Dumbbell,
  Moon,
  Plus,
  Sparkles,
  Sun,
  Sunset,
} from 'lucide-react';
import { useApp } from '@/app/AppContext';
import { PageHeader } from '@/components/layout/PageHeader';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { isRoutineScheduledForDate } from '@/lib/calculations';
import { detectScheduleOverlaps } from '@/lib/schedule';
import { getScheduledWorkoutForDate } from '@/lib/workoutAnalytics';
import { cn } from '@/lib/cn';
import type { RoutineBlock, RoutinePeriod } from '@/types/domain';
import { RoutineBlockCard } from '@/features/routine/components/RoutineBlockCard';
import { RoutineModal } from '@/features/routine/components/RoutineModal';
import { SleepScheduleCard } from '@/features/today/components/SleepScheduleCard';

const PERIODS: { key: RoutinePeriod; label: string; icon: React.ReactNode; desc: string }[] = [
  {
    key: 'morning',
    label: 'Morning',
    icon: <Sun className="w-4 h-4" />,
    desc: 'Wake calmly, hydrate, move, and ground your mind.',
  },
  {
    key: 'learning-productivity',
    label: 'Learning & Productivity',
    icon: <BookOpen className="w-4 h-4" />,
    desc: 'Deep technical study, communication, reading, and focused work.',
  },
  {
    key: 'afternoon',
    label: 'Afternoon',
    icon: <Sunset className="w-4 h-4" />,
    desc: 'Optional midday reset for existing schedules.',
  },
  {
    key: 'evening',
    label: 'Evening',
    icon: <Moon className="w-4 h-4" />,
    desc: 'Unwind, walk, enjoy personal time, and reflect honestly.',
  },
  {
    key: 'sleep-recovery',
    label: 'Sleep & Recovery',
    icon: <Sparkles className="w-4 h-4" />,
    desc: 'Prepare for restful sleep and adjust your sleep schedule.',
  },
];

export function RoutinePage() {
  const {
    state,
    todayKey,
    todayRecord,
    toggleRoutineStep,
    toggleRoutineStepEnabled,
    reorderRoutineStep,
    saveRoutine,
    deleteRoutine,
    addEssentialStarterRoutines,
    updateSleep,
  } = useApp();

  const [activePeriod, setActivePeriod] = useState<'all' | RoutinePeriod>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<RoutineBlock | null>(null);
  const [defaultPeriod, setDefaultPeriod] = useState<RoutinePeriod>('morning');
  const [deleting, setDeleting] = useState<RoutineBlock | null>(null);

  const overlaps = useMemo(
    () => (state ? detectScheduleOverlaps(state.routines) : []),
    [state]
  );

  const scheduledWorkout = useMemo(
    () => (state ? getScheduledWorkoutForDate(state.workoutPlans, todayKey) : null),
    [state, todayKey]
  );

  const visiblePeriods = useMemo(() => {
    const relevant = PERIODS.filter(
      (p) =>
        p.key !== 'afternoon' ||
        state?.routines.some((r) => r.period === 'afternoon')
    );
    return activePeriod === 'all'
      ? relevant
      : relevant.filter((p) => p.key === activePeriod);
  }, [activePeriod, state?.routines]);

  if (!state || !todayRecord) return null;

  const sleepEntry = todayRecord.sleep ?? {
    intendedBedtime: state.preferences.intendedBedtime ?? '22:30',
    intendedWakeTime: state.preferences.intendedWakeTime ?? '06:30',
  };

  const openCreate = (period: RoutinePeriod = 'morning') => {
    setEditing(null);
    setDefaultPeriod(period);
    setModalOpen(true);
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <PageHeader
        eyebrow="Daily Architecture"
        title="My Routine"
        subtitle="Organize Morning, Learning & Productivity, Evening, and Sleep & Recovery. Adjust timings freely."
        action={
          <Button variant="primary" onClick={() => openCreate('morning')}>
            <Plus className="w-4 h-4" />
            New routine
          </Button>
        }
      />

      {/* Live Overlap Warning Banner */}
      {overlaps.length > 0 && (
        <div
          role="alert"
          className="rounded-[16px] border border-accent-clay/45 bg-accent-clay/10 p-4 space-y-1.5"
        >
          <p className="text-xs font-medium text-[#e0b298] flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            Overlapping scheduled activities ({overlaps.length}) — nothing was overwritten automatically
          </p>
          <ul className="text-[11.5px] text-text-secondary space-y-0.5 pl-6 list-disc">
            {overlaps.slice(0, 5).map((w, i) => (
              <li key={i}>{w.message}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Active Workout Plan integration */}
      {scheduledWorkout && !scheduledWorkout.day.isRestDay && (
        <Link
          to="/fitness"
          className="card-surface p-4 flex items-center justify-between gap-3 border-border-default hover:border-accent-beige/40 transition-colors"
        >
          <div className="flex items-center gap-3 min-w-0">
            <span className="h-9 w-9 rounded-full bg-accent-clay/15 border border-accent-clay/30 text-[#dca78a] flex items-center justify-center shrink-0">
              <Dumbbell className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <p className="text-[10.5px] uppercase tracking-[0.14em] text-text-muted">
                Scheduled Workout · {scheduledWorkout.plan.name}
              </p>
              <p className="text-sm font-medium text-text-primary truncate">
                {scheduledWorkout.day.label} ({scheduledWorkout.day.exercises.length} exercises)
              </p>
            </div>
          </div>
          <span className="inline-flex items-center gap-1 text-xs text-accent-beige shrink-0">
            Open
            <ArrowUpRight className="w-3.5 h-3.5" />
          </span>
        </Link>
      )}

      {/* Filter Pills */}
      <div className="flex flex-wrap gap-2">
        {[
          { key: 'all' as const, label: 'All sections' },
          ...PERIODS.filter(
            (p) =>
              p.key !== 'afternoon' ||
              state.routines.some((r) => r.period === 'afternoon')
          ),
        ].map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setActivePeriod(tab.key)}
            className={cn(
              'px-4 py-2 rounded-full text-xs border transition-all cursor-pointer',
              activePeriod === tab.key
                ? 'bg-bg-elevated border-border-strong text-text-primary'
                : 'bg-bg-card border-border-subtle text-text-secondary hover:text-text-primary'
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {state.routines.length === 0 ? (
        <EmptyState
          icon={<CalendarClock className="w-5 h-5" />}
          title="No routines yet"
          description="Add the 12 essential recurring daily activities in one click, or create your own custom routine."
          action={
            <div className="flex flex-wrap items-center justify-center gap-2">
              <Button
                variant="primary"
                size="sm"
                onClick={() => void addEssentialStarterRoutines()}
              >
                <Sparkles className="w-3.5 h-3.5" />
                Add essential starter tasks
              </Button>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => openCreate('morning')}
              >
                <Plus className="w-3.5 h-3.5" />
                Create custom routine
              </Button>
            </div>
          }
          className="py-12"
        />
      ) : (
        <div className="space-y-8">
          {visiblePeriods.map((period) => {
            const list = state.routines
              .filter((r) => r.period === period.key)
              .sort((a, b) => a.startTime.localeCompare(b.startTime));

            return (
              <section key={period.key} className="space-y-3.5">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <span className="h-8 w-8 rounded-full border border-border-subtle bg-bg-card flex items-center justify-center text-accent-beige">
                      {period.icon}
                    </span>
                    <div>
                      <h2 className="font-editorial text-2xl text-text-primary leading-none">
                        {period.label}
                      </h2>
                      <p className="text-xs text-text-muted mt-0.5">{period.desc}</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => openCreate(period.key)}
                    className="text-xs text-accent-beige hover:text-text-primary inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add
                  </button>
                </div>

                {list.length === 0 && period.key !== 'sleep-recovery' ? (
                  <div className="rounded-[18px] border border-dashed border-border-default p-5 text-xs text-text-muted">
                    No {period.label.toLowerCase()} routine configured yet.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    {list.map((routine) => (
                      <RoutineBlockCard
                        key={routine.id}
                        routine={routine}
                        completedStepIds={todayRecord.completedRoutineStepIds}
                        scheduledToday={isRoutineScheduledForDate(routine, todayKey)}
                        onToggleStep={toggleRoutineStep}
                        onToggleStepEnabled={toggleRoutineStepEnabled}
                        onReorderStep={reorderRoutineStep}
                        onEdit={(r) => {
                          setEditing(r);
                          setDefaultPeriod(r.period);
                          setModalOpen(true);
                        }}
                        onDelete={setDeleting}
                      />
                    ))}
                    {period.key === 'sleep-recovery' && (
                      <SleepScheduleCard
                        sleep={sleepEntry}
                        onUpdateSleep={updateSleep}
                      />
                    )}
                  </div>
                )}
              </section>
            );
          })}
        </div>
      )}

      <RoutineModal
        open={modalOpen}
        initialRoutine={editing}
        defaultPeriod={defaultPeriod}
        onClose={() => setModalOpen(false)}
        onSave={saveRoutine}
      />

      <ConfirmDialog
        open={Boolean(deleting)}
        title="Delete routine?"
        description={
          deleting
            ? `“${deleting.title}” will be removed from your schedules. Historical completion records remain preserved.`
            : ''
        }
        confirmLabel="Delete Routine"
        cancelLabel="Cancel"
        destructive
        onConfirm={() => {
          if (deleting) deleteRoutine(deleting.id);
        }}
        onCancel={() => setDeleting(null)}
      />
    </div>
  );
}
