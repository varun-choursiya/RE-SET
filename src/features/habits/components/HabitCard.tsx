import { Archive, Check, Flame, Pencil } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { cn } from '@/lib/cn';
import {
  calculateHabitCompletionRate,
  calculateHabitStreak,
} from '@/lib/calculations';
import { getRecentDateKeys } from '@/lib/date';
import type { DailyRecord, HabitCategory, HabitDefinition, ISODateKey } from '@/types/domain';

const CATEGORY_TONES: Record<HabitCategory, 'olive' | 'clay' | 'beige' | 'slate' | 'dusk'> = {
  mind: 'dusk',
  body: 'clay',
  focus: 'beige',
  learning: 'slate',
  recovery: 'olive',
};

interface HabitCardProps {
  habit: HabitDefinition;
  dailyRecords: Record<ISODateKey, DailyRecord>;
  todayKey: ISODateKey;
  onToggleToday: (habitId: string) => void;
  onToggleDate: (habitId: string, dateKey: ISODateKey) => void;
  onEdit: (habit: HabitDefinition) => void;
  onDelete: (habit: HabitDefinition) => void;
}

export function HabitCard({
  habit,
  dailyRecords,
  todayKey,
  onToggleToday,
  onToggleDate,
  onEdit,
  onDelete,
}: HabitCardProps) {
  const doneToday = Boolean(dailyRecords[todayKey]?.completedHabitIds.includes(habit.id));
  const streak = calculateHabitStreak(habit.id, dailyRecords, todayKey);
  const rate30 = calculateHabitCompletionRate(habit.id, dailyRecords, todayKey, 30);
  const last14 = getRecentDateKeys(todayKey, 14);

  return (
    <Card className="flex flex-col gap-4">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3 min-w-0">
          <button
            type="button"
            onClick={() => onToggleToday(habit.id)}
            aria-label={doneToday ? `Uncheck ${habit.title}` : `Complete ${habit.title}`}
            className={cn(
              'mt-0.5 h-6 w-6 rounded-full border flex items-center justify-center shrink-0 transition-all cursor-pointer',
              doneToday
                ? 'bg-accent-olive border-accent-olive text-bg-base'
                : 'border-border-strong hover:border-accent-beige'
            )}
          >
            {doneToday && <Check className="w-3.5 h-3.5" strokeWidth={2.6} />}
          </button>

          <div className="min-w-0">
            <h3
              className={cn(
                'text-[15px] font-medium leading-snug',
                doneToday ? 'text-text-secondary' : 'text-text-primary'
              )}
            >
              {habit.title}
            </h3>
            {habit.description && (
              <p className="text-xs text-text-muted mt-0.5 leading-relaxed">
                {habit.description}
              </p>
            )}
            <div className="flex flex-wrap items-center gap-2 mt-2">
              <Badge tone={CATEGORY_TONES[habit.category]} className="capitalize">
                {habit.category}
              </Badge>
              <span className="text-[11px] font-mono text-text-muted">
                {habit.targetDaysPerWeek}d/wk target
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => onEdit(habit)}
            aria-label={`Edit ${habit.title}`}
            className="h-8 w-8 rounded-full flex items-center justify-center text-text-muted hover:text-text-primary hover:bg-white/[0.05] cursor-pointer"
          >
            <Pencil className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onDelete(habit)}
            aria-label={`Archive ${habit.title}`}
            title="Archive habit (history preserved)"
            className="h-8 w-8 rounded-full flex items-center justify-center text-text-muted hover:text-accent-beige hover:bg-white/[0.05] cursor-pointer"
          >
            <Archive className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Interactive 14-day mini heatmap */}
      <div>
        <div className="flex items-center justify-between text-[11px] mb-1.5">
          <span className="text-text-muted">Last 14 days (tap to toggle)</span>
          <span className="font-mono text-text-secondary tabular-nums">
            {rate30.rate}% (30d)
          </span>
        </div>
        <div className="grid grid-cols-14 gap-1">
          {last14.map((key) => {
            const done = Boolean(dailyRecords[key]?.completedHabitIds.includes(habit.id));
            return (
              <button
                key={key}
                type="button"
                onClick={() => onToggleDate(habit.id, key)}
                title={`${key} — ${done ? 'Completed' : 'Not completed'}`}
                className={cn(
                  'h-6 rounded-[5px] border transition-all cursor-pointer',
                  done
                    ? 'bg-accent-olive/75 border-accent-olive'
                    : 'bg-bg-input border-border-subtle hover:border-border-default',
                  key === todayKey && 'ring-1 ring-accent-beige/60 ring-offset-1 ring-offset-bg-card'
                )}
              />
            );
          })}
        </div>
      </div>

      {/* Streaks */}
      <div className="flex items-center justify-between pt-2 border-t border-border-subtle text-xs">
        <span className="inline-flex items-center gap-1.5 text-[#d6a78d] font-mono tabular-nums">
          <Flame className="w-3.5 h-3.5" />
          {streak.current} day streak
        </span>
        <span className="text-text-muted font-mono tabular-nums">
          Best: {streak.longest}d
        </span>
      </div>
    </Card>
  );
}
