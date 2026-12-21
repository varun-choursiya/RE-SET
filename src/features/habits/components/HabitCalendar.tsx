import { useState } from 'react';
import { Check, ChevronLeft, ChevronRight, X } from 'lucide-react';
import { Card, CardHeader } from '@/components/ui/Card';
import { cn } from '@/lib/cn';
import {
  formatLongDate,
  formatMonthYear,
  getMonthCalendarDays,
  parseDateKey,
} from '@/lib/date';
import type { DailyRecord, HabitDefinition, ISODateKey } from '@/types/domain';

interface HabitCalendarProps {
  habits: HabitDefinition[];
  allHabits?: HabitDefinition[];
  dailyRecords: Record<ISODateKey, DailyRecord>;
  todayKey: ISODateKey;
  onToggleDate: (habitId: string, dateKey: ISODateKey) => void;
}

const WEEKDAY_HEADERS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function HabitCalendar({
  habits,
  allHabits,
  dailyRecords,
  todayKey,
  onToggleDate,
}: HabitCalendarProps) {
  const todayDate = parseDateKey(todayKey);
  const [cursor, setCursor] = useState({
    year: todayDate.getFullYear(),
    month: todayDate.getMonth(),
  });
  const [selectedHabitId, setSelectedHabitId] = useState<string>('all');
  const [selectedDateKey, setSelectedDateKey] = useState<ISODateKey | null>(todayKey);

  const days = getMonthCalendarDays(cursor.year, cursor.month);
  const historyPool = allHabits ?? habits;

  const shiftMonth = (delta: number) => {
    setCursor((prev) => {
      const next = new Date(prev.year, prev.month + delta, 1);
      return { year: next.getFullYear(), month: next.getMonth() };
    });
  };

  const getIntensity = (dateKey: ISODateKey): number => {
    const rec = dailyRecords[dateKey];
    if (!rec || habits.length === 0) return 0;
    if (selectedHabitId === 'all') {
      const done = habits.filter((h) => rec.completedHabitIds.includes(h.id)).length;
      return done / habits.length;
    }
    return rec.completedHabitIds.includes(selectedHabitId) ? 1 : 0;
  };

  const selectedRecord = selectedDateKey ? dailyRecords[selectedDateKey] : undefined;
  const selectedHabitsForDay = selectedDateKey
    ? historyPool.filter(
        (h) => !h.archived || selectedRecord?.completedHabitIds.includes(h.id)
      )
    : [];
  const selectedDoneCount = selectedDateKey
    ? selectedHabitsForDay.filter((h) =>
        selectedRecord?.completedHabitIds.includes(h.id)
      ).length
    : 0;

  return (
    <Card>
      <CardHeader
        eyebrow="Historical Pattern"
        title="Habit calendar"
        subtitle="Tap any past date or today to inspect or update check-ins."
        action={
          <div className="flex items-center gap-2">
            <select
              value={selectedHabitId}
              onChange={(e) => setSelectedHabitId(e.target.value)}
              className="rounded-full bg-bg-input border border-border-default px-3 py-1.5 text-xs text-text-primary max-w-[160px]"
            >
              <option value="all" className="bg-[#191917]">
                All habits
              </option>
              {habits.map((h) => (
                <option key={h.id} value={h.id} className="bg-[#191917]">
                  {h.title}
                </option>
              ))}
            </select>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => shiftMonth(-1)}
                aria-label="Previous month"
                className="h-8 w-8 rounded-full border border-border-subtle bg-bg-input flex items-center justify-center text-text-secondary hover:text-text-primary cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => shiftMonth(1)}
                aria-label="Next month"
                className="h-8 w-8 rounded-full border border-border-subtle bg-bg-input flex items-center justify-center text-text-secondary hover:text-text-primary cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        }
      />

      <p className="font-editorial text-xl text-text-primary mb-3">
        {formatMonthYear(cursor.year, cursor.month)}
      </p>

      <div className="grid grid-cols-7 gap-1.5 mb-1.5">
        {WEEKDAY_HEADERS.map((wd) => (
          <div
            key={wd}
            className="text-center text-[10.5px] uppercase tracking-[0.1em] text-text-muted py-1"
          >
            {wd}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-1.5">
        {days.map((cell) => {
          const intensity = getIntensity(cell.dateKey);
          const isFuture = cell.dateKey > todayKey;
          const isToday = cell.dateKey === todayKey;
          const isSelected = cell.dateKey === selectedDateKey;
          const pct = Math.round(intensity * 100);

          let cellBg = 'bg-bg-input/50 border-border-subtle text-text-secondary';
          if (intensity >= 0.85) {
            cellBg = 'bg-accent-olive/80 border-accent-olive text-bg-base';
          } else if (intensity >= 0.5) {
            cellBg = 'bg-accent-olive/45 border-accent-olive/60 text-text-primary';
          } else if (intensity > 0) {
            cellBg = 'bg-accent-olive/20 border-accent-olive/35 text-text-primary';
          }

          return (
            <button
              key={cell.dateKey}
              type="button"
              disabled={isFuture}
              onClick={() => setSelectedDateKey(cell.dateKey)}
              aria-label={`${formatLongDate(cell.dateKey)} — ${pct}% completed`}
              title={
                isFuture
                  ? cell.dateKey
                  : `${cell.dateKey}: ${pct}% completed — tap to inspect`
              }
              className={cn(
                'h-9 sm:h-11 rounded-[10px] border flex items-center justify-center text-xs font-mono tabular-nums transition-colors cursor-pointer disabled:cursor-not-allowed',
                cellBg,
                !cell.inCurrentMonth && 'opacity-25',
                isFuture && 'opacity-30',
                isToday && !isSelected && 'border-accent-beige/55',
                isSelected && 'ring-1.5 ring-accent-beige ring-offset-1 ring-offset-bg-card'
              )}
            >
              {cell.dayNumber}
            </button>
          );
        })}
      </div>

      <div className="flex items-center justify-end gap-2 mt-4 text-[11px] text-text-muted">
        <span>Less</span>
        <span className="h-3 w-3 rounded-[3px] bg-bg-input border border-border-subtle" />
        <span className="h-3 w-3 rounded-[3px] bg-accent-olive/25 border border-accent-olive/40" />
        <span className="h-3 w-3 rounded-[3px] bg-accent-olive/50 border border-accent-olive/65" />
        <span className="h-3 w-3 rounded-[3px] bg-accent-olive/85 border border-accent-olive" />
        <span>More</span>
      </div>

      {/* Selected Day Inspector / Editor */}
      {selectedDateKey && selectedDateKey <= todayKey && (
        <div className="mt-5 pt-4 border-t border-border-subtle animate-fade-in">
          <div className="flex items-center justify-between gap-2 mb-3">
            <div>
              <p className="text-[10.5px] uppercase tracking-[0.14em] text-text-muted">
                {selectedDateKey === todayKey ? 'Today’s Record' : 'Historical Record'}
              </p>
              <p className="text-sm font-medium text-text-primary mt-0.5">
                {formatLongDate(selectedDateKey)}
                <span className="font-mono text-xs text-accent-beige ml-2 tabular-nums">
                  {selectedDoneCount}/{selectedHabitsForDay.length}
                </span>
              </p>
            </div>
            <button
              type="button"
              onClick={() => setSelectedDateKey(null)}
              aria-label="Close day details"
              className="h-7 w-7 rounded-full flex items-center justify-center text-text-muted hover:text-text-primary hover:bg-white/[0.05] cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {selectedHabitsForDay.map((habit) => {
              const done = Boolean(
                selectedRecord?.completedHabitIds.includes(habit.id)
              );
              return (
                <button
                  key={habit.id}
                  type="button"
                  onClick={() => onToggleDate(habit.id, selectedDateKey)}
                  className={cn(
                    'flex items-center gap-2.5 rounded-[12px] border px-3 py-2 text-left text-xs transition-colors cursor-pointer',
                    done
                      ? 'border-accent-olive/30 bg-accent-olive/[0.08] text-text-primary'
                      : 'border-border-subtle bg-bg-input/50 text-text-secondary hover:border-border-default'
                  )}
                >
                  <span
                    className={cn(
                      'h-4 w-4 rounded-full border flex items-center justify-center shrink-0',
                      done
                        ? 'bg-accent-olive border-accent-olive text-bg-base'
                        : 'border-border-strong'
                    )}
                  >
                    {done && <Check className="w-2.5 h-2.5" strokeWidth={2.8} />}
                  </span>
                  <span className="truncate flex-1 min-w-0">
                    {habit.title}
                    {habit.archived && (
                      <span className="text-[10px] text-text-muted ml-1.5">(archived)</span>
                    )}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </Card>
  );
}
