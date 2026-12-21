import { Link } from 'react-router-dom';
import { ArrowUpRight, Check, Flame, Repeat } from 'lucide-react';
import { Card, CardHeader } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { cn } from '@/lib/cn';
import { calculateHabitStreak } from '@/lib/calculations';
import type { DailyRecord, HabitDefinition, ISODateKey } from '@/types/domain';

interface TodayHabitsCardProps {
  habits: HabitDefinition[];
  completedHabitIds: string[];
  dailyRecords: Record<ISODateKey, DailyRecord>;
  todayKey: ISODateKey;
  onToggleHabit: (habitId: string) => void;
}

export function TodayHabitsCard({
  habits,
  completedHabitIds,
  dailyRecords,
  todayKey,
  onToggleHabit,
}: TodayHabitsCardProps) {
  const doneCount = habits.filter((h) => completedHabitIds.includes(h.id)).length;

  return (
    <Card className="h-full flex flex-col">
      <CardHeader
        eyebrow="Consistency"
        title="Habit checklist"
        subtitle={`${doneCount} of ${habits.length} practiced today`}
        action={
          <Link
            to="/habits"
            className="inline-flex items-center gap-1 text-xs text-accent-beige hover:text-text-primary transition-colors"
          >
            Calendar
            <ArrowUpRight className="w-3.5 h-3.5" />
          </Link>
        }
      />

      {habits.length === 0 ? (
        <EmptyState
          icon={<Repeat className="w-4 h-4" />}
          title="No daily habits yet"
          description="Create gentle, repeatable rituals inside Habits to track streaks."
          action={
            <Link
              to="/habits"
              className="text-xs text-accent-beige underline underline-offset-4"
            >
              Add a habit
            </Link>
          }
          className="py-7"
        />
      ) : (
        <ul className="space-y-2 flex-1">
          {habits.map((habit) => {
            const done = completedHabitIds.includes(habit.id);
            const streak = calculateHabitStreak(habit.id, dailyRecords, todayKey);
            return (
              <li key={habit.id}>
                <button
                  type="button"
                  onClick={() => onToggleHabit(habit.id)}
                  className={cn(
                    'w-full flex items-center gap-3 rounded-[14px] border px-3.5 py-2.5 text-left transition-all duration-200 cursor-pointer',
                    done
                      ? 'border-accent-olive/30 bg-accent-olive/[0.08]'
                      : 'border-border-subtle bg-bg-input/50 hover:border-border-default'
                  )}
                >
                  <span
                    className={cn(
                      'h-5 w-5 rounded-full border flex items-center justify-center shrink-0 transition-all',
                      done
                        ? 'bg-accent-olive border-accent-olive text-bg-base'
                        : 'border-border-strong'
                    )}
                  >
                    {done && <Check className="w-3 h-3" strokeWidth={2.6} />}
                  </span>

                  <div className="min-w-0 flex-1">
                    <p
                      className={cn(
                        'text-[13px] truncate transition-colors',
                        done ? 'text-text-secondary line-through' : 'text-text-primary'
                      )}
                    >
                      {habit.title}
                    </p>
                    <p className="text-[11px] text-text-muted capitalize">
                      {habit.category} · {habit.targetDaysPerWeek}d/wk
                    </p>
                  </div>

                  {streak.current > 0 && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-accent-clay/12 border border-accent-clay/25 px-2 py-0.5 text-[10.5px] font-mono text-[#d4a58b] tabular-nums shrink-0">
                      <Flame className="w-3 h-3" />
                      {streak.current}d
                    </span>
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}
