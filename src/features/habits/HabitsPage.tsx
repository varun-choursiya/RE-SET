import { useMemo, useState } from 'react';
import { Archive, Plus, Repeat, RotateCcw } from 'lucide-react';
import { useApp } from '@/app/AppContext';
import { PageHeader } from '@/components/layout/PageHeader';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import {
  calculateHabitStreak,
  calculateOverallHabitConsistency,
} from '@/lib/calculations';
import type { HabitDefinition } from '@/types/domain';
import { HabitCard } from '@/features/habits/components/HabitCard';
import { HabitCalendar } from '@/features/habits/components/HabitCalendar';
import { HabitModal } from '@/features/habits/components/HabitModal';

export function HabitsPage() {
  const {
    state,
    todayKey,
    todayRecord,
    toggleHabit,
    saveHabit,
    deleteHabit,
    restoreHabit,
  } = useApp();

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<HabitDefinition | null>(null);
  const [deleting, setDeleting] = useState<HabitDefinition | null>(null);
  const [showArchived, setShowArchived] = useState(false);

  const activeHabits = useMemo(
    () => (state ? state.habits.filter((h) => !h.archived) : []),
    [state]
  );

  const archivedHabits = useMemo(
    () => (state ? state.habits.filter((h) => h.archived) : []),
    [state]
  );

  const summary = useMemo(() => {
    if (!state || !todayRecord) return null;
    const completedToday = activeHabits.filter((h) =>
      todayRecord.completedHabitIds.includes(h.id)
    ).length;
    const consistency7 = calculateOverallHabitConsistency(state, todayKey, 7);
    const consistency30 = calculateOverallHabitConsistency(state, todayKey, 30);
    const bestStreak = activeHabits.reduce((max, h) => {
      const s = calculateHabitStreak(h.id, state.dailyRecords, todayKey);
      return Math.max(max, s.longest);
    }, 0);
    return { completedToday, consistency7, consistency30, bestStreak };
  }, [state, todayRecord, activeHabits, todayKey]);

  if (!state || !todayRecord || !summary) return null;

  return (
    <div className="space-y-6 animate-fade-in">
      <PageHeader
        eyebrow="Quiet Discipline"
        title="Habits"
        subtitle="Track daily check-ins, build unbroken streaks, and notice your honest rhythm over time."
        action={
          <Button
            variant="primary"
            onClick={() => {
              setEditing(null);
              setModalOpen(true);
            }}
          >
            <Plus className="w-4 h-4" />
            New habit
          </Button>
        }
      />

      {/* Computed KPI strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        {[
          {
            label: 'Completed today',
            value: `${summary.completedToday}/${activeHabits.length}`,
            accent: 'text-text-primary',
          },
          {
            label: '7-day consistency',
            value: `${summary.consistency7}%`,
            accent: 'text-accent-olive-soft',
          },
          {
            label: '30-day consistency',
            value: `${summary.consistency30}%`,
            accent: 'text-accent-beige',
          },
          {
            label: 'Longest streak',
            value: `${summary.bestStreak}d`,
            accent: 'text-[#d4a58b]',
          },
        ].map((stat) => (
          <Card key={stat.label} padding="sm">
            <p className="text-[10.5px] uppercase tracking-[0.14em] text-text-muted">
              {stat.label}
            </p>
            <p className={`font-editorial text-[34px] leading-tight mt-1 tabular-nums ${stat.accent}`}>
              {stat.value}
            </p>
          </Card>
        ))}
      </div>

      {activeHabits.length === 0 ? (
        <EmptyState
          icon={<Repeat className="w-5 h-5" />}
          title="No habits tracked yet"
          description="Add your first keystone habit to begin building streaks and monthly history."
          action={
            <Button
              variant="primary"
              size="sm"
              onClick={() => {
                setEditing(null);
                setModalOpen(true);
              }}
            >
              <Plus className="w-3.5 h-3.5" />
              Add habit
            </Button>
          }
          className="py-14"
        />
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {activeHabits.map((habit) => (
              <HabitCard
                key={habit.id}
                habit={habit}
                dailyRecords={state.dailyRecords}
                todayKey={todayKey}
                onToggleToday={(id) => toggleHabit(id, todayKey)}
                onToggleDate={toggleHabit}
                onEdit={(h) => {
                  setEditing(h);
                  setModalOpen(true);
                }}
                onDelete={setDeleting}
              />
            ))}
          </div>

          <HabitCalendar
            habits={activeHabits}
            allHabits={state.habits}
            dailyRecords={state.dailyRecords}
            todayKey={todayKey}
            onToggleDate={toggleHabit}
          />
        </>
      )}

      {/* Archived Habits — Preserved History */}
      {archivedHabits.length > 0 && (
        <section className="space-y-3 pt-2">
          <button
            type="button"
            onClick={() => setShowArchived((prev) => !prev)}
            className="inline-flex items-center gap-2 text-xs text-text-secondary hover:text-text-primary transition-colors cursor-pointer"
          >
            <Archive className="w-3.5 h-3.5 text-text-muted" />
            <span>
              {showArchived ? 'Hide' : 'Show'} archived habits ({archivedHabits.length}) · history preserved
            </span>
          </button>

          {showArchived && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {archivedHabits.map((habit) => {
                const streak = calculateHabitStreak(
                  habit.id,
                  state.dailyRecords,
                  todayKey
                );
                return (
                  <Card
                    key={habit.id}
                    padding="sm"
                    className="flex items-center justify-between gap-3 opacity-85"
                  >
                    <div className="min-w-0">
                      <p className="text-sm text-text-primary truncate">
                        {habit.title}
                      </p>
                      <p className="text-[11px] text-text-muted font-mono mt-0.5 tabular-nums">
                        Archived · Best streak preserved: {streak.longest}d
                      </p>
                    </div>
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => restoreHabit(habit.id)}
                    >
                      <RotateCcw className="w-3 h-3" />
                      Restore
                    </Button>
                  </Card>
                );
              })}
            </div>
          )}
        </section>
      )}

      <HabitModal
        open={modalOpen}
        initialHabit={editing}
        onClose={() => setModalOpen(false)}
        onSave={saveHabit}
      />

      <ConfirmDialog
        open={Boolean(deleting)}
        title="Archive habit?"
        description={
          deleting
            ? `“${deleting.title}” will move out of your active checklist. All historical check-ins and streaks will remain preserved, and you can restore it anytime.`
            : ''
        }
        confirmLabel="Archive"
        onConfirm={() => {
          if (deleting) deleteHabit(deleting.id);
        }}
        onCancel={() => setDeleting(null)}
      />
    </div>
  );
}
