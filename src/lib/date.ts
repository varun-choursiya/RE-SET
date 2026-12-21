import type { ISODateKey, WeekdayIndex } from '@/types/domain';

const pad = (value: number): string => String(value).padStart(2, '0');

export function toDateKey(date: Date = new Date()): ISODateKey {
  const year = date.getFullYear();
  const month = pad(date.getMonth() + 1);
  const day = pad(date.getDate());
  return `${year}-${month}-${day}`;
}

export function parseDateKey(dateKey: ISODateKey): Date {
  const [year, month, day] = dateKey.split('-').map(Number);
  return new Date(year, (month ?? 1) - 1, day ?? 1);
}

export function addDays(dateKey: ISODateKey, delta: number): ISODateKey {
  const date = parseDateKey(dateKey);
  date.setDate(date.getDate() + delta);
  return toDateKey(date);
}

export function getWeekdayIndex(dateKey: ISODateKey): WeekdayIndex {
  return parseDateKey(dateKey).getDay() as WeekdayIndex;
}

export function getRecentDateKeys(
  endDateKey: ISODateKey,
  count: number
): ISODateKey[] {
  const keys: ISODateKey[] = [];
  for (let i = count - 1; i >= 0; i -= 1) {
    keys.push(addDays(endDateKey, -i));
  }
  return keys;
}

export function formatLongDate(dateKey: ISODateKey): string {
  return parseDateKey(dateKey).toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  });
}

export function formatShortDate(dateKey: ISODateKey): string {
  return parseDateKey(dateKey).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });
}

export function formatWeekdayShort(dateKey: ISODateKey): string {
  return parseDateKey(dateKey).toLocaleDateString('en-US', {
    weekday: 'short',
  });
}

export function formatMonthYear(year: number, monthIndex: number): string {
  return new Date(year, monthIndex, 1).toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  });
}

export function formatTimeLabel(time24: string): string {
  const [hourStr, minuteStr] = time24.split(':');
  const hour = Number(hourStr);
  const minute = Number(minuteStr ?? '0');
  if (Number.isNaN(hour) || Number.isNaN(minute)) return time24;
  const period = hour >= 12 ? 'PM' : 'AM';
  const hour12 = hour % 12 === 0 ? 12 : hour % 12;
  return `${hour12}:${pad(minute)} ${period}`;
}

export function getGreeting(date: Date = new Date()): string {
  const hour = date.getHours();
  if (hour < 5) return 'Quiet hours';
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  if (hour < 21) return 'Good evening';
  return 'Wind down';
}

export function getMonthCalendarDays(year: number, monthIndex: number): {
  dateKey: ISODateKey;
  inCurrentMonth: boolean;
  dayNumber: number;
}[] {
  const firstOfMonth = new Date(year, monthIndex, 1);
  const startWeekday = firstOfMonth.getDay();
  const gridStart = new Date(year, monthIndex, 1 - startWeekday);

  const cells: { dateKey: ISODateKey; inCurrentMonth: boolean; dayNumber: number }[] = [];
  for (let i = 0; i < 42; i += 1) {
    const current = new Date(
      gridStart.getFullYear(),
      gridStart.getMonth(),
      gridStart.getDate() + i
    );
    cells.push({
      dateKey: toDateKey(current),
      inCurrentMonth: current.getMonth() === monthIndex,
      dayNumber: current.getDate(),
    });
  }
  return cells;
}
