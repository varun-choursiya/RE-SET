import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { Calendar, ChevronLeft, ChevronRight, X } from 'lucide-react';
import { cn } from '@/lib/cn';

interface DatePickerFieldProps {
  value: string; // YYYY-MM-DD or ''
  onChange: (value: string) => void;
  placeholder?: string;
  label?: string;
  allowClear?: boolean;
  min?: string; // YYYY-MM-DD
  max?: string; // YYYY-MM-DD
  className?: string;
  ariaLabel?: string;
}

const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];
const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

function toKey(year: number, monthIndex: number, day: number): string {
  return `${year}-${String(monthIndex + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

function getTodayKey(): string {
  const now = new Date();
  return toKey(now.getFullYear(), now.getMonth(), now.getDate());
}

function parseDateKey(key: string): { year: number; month: number; day: number } {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec((key || '').trim());
  if (!m) {
    const now = new Date();
    return { year: now.getFullYear(), month: now.getMonth(), day: now.getDate() };
  }
  return {
    year: Number(m[1]),
    month: Math.max(0, Math.min(11, Number(m[2]) - 1)),
    day: Math.max(1, Math.min(31, Number(m[3]))),
  };
}

function formatDisplay(key: string): string {
  if (!key || !/^\d{4}-\d{2}-\d{2}$/.test(key.trim())) return '';
  const { year, month, day } = parseDateKey(key);
  return `${day} ${MONTHS[month].slice(0, 3)} ${year}`;
}

/**
 * Compact dark RE:SET calendar picker replacing Android WebView's native
 * <input type="date"> dialog (which renders excessive empty space & misaligns).
 */
export function DatePickerField({
  value,
  onChange,
  placeholder = 'Select date',
  label = 'Select date',
  allowClear = true,
  min,
  max,
  className,
  ariaLabel,
}: DatePickerFieldProps) {
  const [open, setOpen] = useState(false);
  const [viewYear, setViewYear] = useState(() => parseDateKey(value).year);
  const [viewMonth, setViewMonth] = useState(() => parseDateKey(value).month);
  const todayKey = useMemo(() => getTodayKey(), []);

  useEffect(() => {
    if (!open) return;
    const parsed = parseDateKey(value || todayKey);
    setViewYear(parsed.year);
    setViewMonth(parsed.month);
  }, [open, value, todayKey]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  const calendarCells = useMemo(() => {
    const firstDay = new Date(viewYear, viewMonth, 1).getDay();
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const cells: (number | null)[] = [];
    for (let i = 0; i < firstDay; i += 1) cells.push(null);
    for (let d = 1; d <= daysInMonth; d += 1) cells.push(d);
    return cells;
  }, [viewYear, viewMonth]);

  const shiftMonth = (delta: number) => {
    let nextM = viewMonth + delta;
    let nextY = viewYear;
    if (nextM < 0) {
      nextM = 11;
      nextY -= 1;
    } else if (nextM > 11) {
      nextM = 0;
      nextY += 1;
    }
    setViewMonth(nextM);
    setViewYear(nextY);
  };

  const display = formatDisplay(value);

  return (
    <>
      <button
        type="button"
        aria-label={ariaLabel ?? label}
        onClick={() => setOpen(true)}
        className={cn(
          'inline-flex items-center justify-between gap-2 text-left rounded-[12px] bg-bg-input border border-border-default px-3 py-2 text-xs font-mono tabular-nums transition-colors cursor-pointer hover:border-accent-beige/40 focus-visible:border-accent-beige/55',
          display ? 'text-text-primary' : 'text-text-muted',
          className
        )}
      >
        <span className="truncate">{display || placeholder}</span>
        <Calendar className="w-3.5 h-3.5 text-text-muted shrink-0" />
      </button>

      {open &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label={label}
            className="fixed inset-0 z-[80] flex items-center justify-center animate-fade-in"
            style={{
              paddingTop: 'max(0.75rem, env(safe-area-inset-top, 0px))',
              paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom, 0px))',
              paddingLeft: 'max(0.75rem, env(safe-area-inset-left, 0px))',
              paddingRight: 'max(0.75rem, env(safe-area-inset-right, 0px))',
            }}
          >
            <div
              className="absolute inset-0 bg-black/75"
              onClick={() => setOpen(false)}
            />

            <div className="relative z-10 w-full max-w-[332px] max-h-[calc(100dvh-1.5rem)] overflow-y-auto rounded-[22px] border border-border-default bg-[#191917] shadow-2xl p-4 sm:p-5 animate-scale-in">
              {/* Header */}
              <div className="flex items-start justify-between gap-3 mb-3">
                <div className="min-w-0">
                  <p className="text-[10px] uppercase tracking-[0.16em] text-text-muted">
                    Date
                  </p>
                  <h3 className="font-editorial text-xl font-medium text-text-primary leading-tight">
                    {label}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Close date picker"
                  className="h-8 w-8 rounded-full flex items-center justify-center text-text-muted hover:text-text-primary hover:bg-white/[0.06] cursor-pointer shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Month Navigation */}
              <div className="flex items-center justify-between gap-2 mb-3">
                <button
                  type="button"
                  onClick={() => shiftMonth(-1)}
                  aria-label="Previous month"
                  className="h-8 w-8 rounded-full border border-border-subtle bg-bg-input flex items-center justify-center text-text-secondary hover:text-text-primary cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <span className="text-sm font-medium text-text-primary tabular-nums">
                  {MONTHS[viewMonth]} {viewYear}
                </span>
                <button
                  type="button"
                  onClick={() => shiftMonth(1)}
                  aria-label="Next month"
                  className="h-8 w-8 rounded-full border border-border-subtle bg-bg-input flex items-center justify-center text-text-secondary hover:text-text-primary cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>

              {/* Weekday Labels */}
              <div className="grid grid-cols-7 gap-1 mb-1">
                {WEEKDAYS.map((wd) => (
                  <div
                    key={wd}
                    className="text-center text-[10px] font-medium uppercase tracking-[0.08em] text-text-muted py-1"
                  >
                    {wd}
                  </div>
                ))}
              </div>

              {/* Calendar Grid */}
              <div className="grid grid-cols-7 gap-1">
                {calendarCells.map((day, idx) => {
                  if (day === null) {
                    return <div key={`empty-${idx}`} className="h-9" />;
                  }
                  const key = toKey(viewYear, viewMonth, day);
                  const isSelected = key === value;
                  const isToday = key === todayKey;
                  const disabled =
                    (Boolean(min) && key < min!) || (Boolean(max) && key > max!);
                  return (
                    <button
                      key={key}
                      type="button"
                      disabled={disabled}
                      onClick={() => {
                        onChange(key);
                        setOpen(false);
                      }}
                      className={cn(
                        'h-9 w-full rounded-[10px] text-xs font-mono tabular-nums flex items-center justify-center transition-colors cursor-pointer disabled:opacity-25 disabled:cursor-not-allowed',
                        isSelected
                          ? 'bg-accent-beige text-bg-base font-semibold'
                          : isToday
                            ? 'border border-accent-olive/55 text-accent-olive-soft bg-accent-olive/10'
                            : 'text-text-secondary hover:bg-white/[0.06] hover:text-text-primary'
                      )}
                    >
                      {day}
                    </button>
                  );
                })}
              </div>

              {/* Footer Actions */}
              <div className="mt-4 pt-3 border-t border-border-subtle flex items-center justify-between gap-2">
                {allowClear ? (
                  <button
                    type="button"
                    onClick={() => {
                      onChange('');
                      setOpen(false);
                    }}
                    className="h-8 px-3 rounded-full text-xs font-medium uppercase tracking-[0.08em] text-text-muted hover:text-text-primary hover:bg-white/[0.05] cursor-pointer"
                  >
                    Clear
                  </button>
                ) : (
                  <span />
                )}
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={
                      (Boolean(min) && todayKey < min!) ||
                      (Boolean(max) && todayKey > max!)
                    }
                    onClick={() => {
                      onChange(todayKey);
                      setOpen(false);
                    }}
                    className="h-8 px-3 rounded-full border border-border-default text-xs font-medium text-accent-beige hover:border-border-strong disabled:opacity-35 cursor-pointer"
                  >
                    Today
                  </button>
                  <button
                    type="button"
                    onClick={() => setOpen(false)}
                    className="h-8 px-3 rounded-full text-xs font-medium text-text-secondary hover:text-text-primary cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
