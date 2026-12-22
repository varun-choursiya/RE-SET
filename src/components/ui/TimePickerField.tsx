import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { ChevronDown, ChevronUp, Clock, X } from 'lucide-react';
import { cn } from '@/lib/cn';

interface TimePickerFieldProps {
  value: string; // HH:mm (24h) or ''
  onChange: (value: string) => void;
  placeholder?: string;
  label?: string;
  allowClear?: boolean;
  disabled?: boolean;
  className?: string;
  ariaLabel?: string;
}

function parseTime24(value: string): { hour12: number; minute: number; period: 'AM' | 'PM' } {
  const match = /^(\d{1,2}):(\d{2})$/.exec((value || '').trim());
  if (!match) {
    return { hour12: 7, minute: 0, period: 'AM' };
  }
  const h24 = Math.max(0, Math.min(23, Number(match[1]) || 0));
  const m = Math.max(0, Math.min(59, Number(match[2]) || 0));
  const period: 'AM' | 'PM' = h24 >= 12 ? 'PM' : 'AM';
  const hour12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return { hour12, minute: m, period };
}

function toTime24(hour12: number, minute: number, period: 'AM' | 'PM'): string {
  let h24 = hour12 % 12;
  if (period === 'PM') h24 += 12;
  return `${String(h24).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
}

function formatDisplay(value: string): string {
  if (!value || !/^\d{1,2}:\d{2}$/.test(value.trim())) return '';
  const { hour12, minute, period } = parseTime24(value);
  return `${String(hour12).padStart(2, '0')}:${String(minute).padStart(2, '0')} ${period}`;
}

const QUICK_MINUTES = [0, 15, 30, 45];

/**
 * Custom viewport-safe RE:SET time picker dialog.
 * Replaces Android WebView's native <input type="time"> dialog which clips
 * horizontally (SET / CANCEL / CLEAR) under Edge-to-Edge & display scaling.
 */
export function TimePickerField({
  value,
  onChange,
  placeholder = 'Set time',
  label = 'Select time',
  allowClear = true,
  disabled = false,
  className,
  ariaLabel,
}: TimePickerFieldProps) {
  const [open, setOpen] = useState(false);
  const [hour12, setHour12] = useState(7);
  const [minute, setMinute] = useState(0);
  const [period, setPeriod] = useState<'AM' | 'PM'>('AM');

  useEffect(() => {
    if (!open) return;
    const parsed = parseTime24(value);
    setHour12(parsed.hour12);
    setMinute(parsed.minute);
    setPeriod(parsed.period);
  }, [open, value]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  const stepHour = (delta: number) => {
    setHour12((prev) => {
      const next = prev + delta;
      if (next > 12) return 1;
      if (next < 1) return 12;
      return next;
    });
  };

  const stepMinute = (delta: number) => {
    setMinute((prev) => (prev + delta + 60) % 60);
  };

  const display = formatDisplay(value);

  return (
    <>
      <button
        type="button"
        disabled={disabled}
        aria-label={ariaLabel ?? label}
        onClick={() => setOpen(true)}
        className={cn(
          'inline-flex items-center justify-between gap-2 text-left rounded-[11px] bg-bg-input border border-border-default px-3 py-2 text-xs font-mono tabular-nums transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed hover:border-accent-beige/40 focus-visible:border-accent-beige/55',
          display ? 'text-text-primary' : 'text-text-muted',
          className
        )}
      >
        <span className="truncate">{display || placeholder}</span>
        <Clock className="w-3.5 h-3.5 text-text-muted shrink-0" />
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
              paddingTop: 'max(1rem, env(safe-area-inset-top, 0px))',
              paddingBottom: 'max(1rem, env(safe-area-inset-bottom, 0px))',
              paddingLeft: 'max(1rem, env(safe-area-inset-left, 0px))',
              paddingRight: 'max(1rem, env(safe-area-inset-right, 0px))',
            }}
          >
            <div
              className="absolute inset-0 bg-black/75"
              onClick={() => setOpen(false)}
            />

            <div className="relative z-10 w-full max-w-[332px] max-h-[calc(100dvh-1.5rem)] overflow-y-auto rounded-[22px] border border-border-default bg-[#191917] shadow-2xl p-4 sm:p-5 animate-scale-in">
              {/* Header */}
              <div className="flex items-start justify-between gap-3 mb-4">
                <div className="min-w-0">
                  <p className="text-[10px] uppercase tracking-[0.16em] text-text-muted">
                    Time
                  </p>
                  <h3 className="font-editorial text-xl font-medium text-text-primary leading-tight">
                    {label}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Close time picker"
                  className="h-8 w-8 rounded-full flex items-center justify-center text-text-muted hover:text-text-primary hover:bg-white/[0.06] transition-colors cursor-pointer shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Hour : Minute + AM/PM Controls */}
              <div className="flex items-center justify-center gap-2.5 py-2">
                {/* Hour Column */}
                <div className="flex flex-col items-center gap-1.5">
                  <button
                    type="button"
                    aria-label="Increase hour"
                    onClick={() => stepHour(1)}
                    className="h-9 w-16 rounded-[10px] border border-border-subtle bg-bg-input flex items-center justify-center text-text-secondary hover:text-text-primary hover:border-border-default cursor-pointer"
                  >
                    <ChevronUp className="w-4 h-4" />
                  </button>
                  <div className="h-14 w-16 rounded-[14px] border border-accent-beige/30 bg-bg-surface flex items-center justify-center font-mono text-2xl font-medium text-text-primary tabular-nums">
                    {String(hour12).padStart(2, '0')}
                  </div>
                  <button
                    type="button"
                    aria-label="Decrease hour"
                    onClick={() => stepHour(-1)}
                    className="h-9 w-16 rounded-[10px] border border-border-subtle bg-bg-input flex items-center justify-center text-text-secondary hover:text-text-primary hover:border-border-default cursor-pointer"
                  >
                    <ChevronDown className="w-4 h-4" />
                  </button>
                </div>

                <span className="font-mono text-2xl text-text-muted pb-1 select-none">:</span>

                {/* Minute Column */}
                <div className="flex flex-col items-center gap-1.5">
                  <button
                    type="button"
                    aria-label="Increase minute"
                    onClick={() => stepMinute(1)}
                    className="h-9 w-16 rounded-[10px] border border-border-subtle bg-bg-input flex items-center justify-center text-text-secondary hover:text-text-primary hover:border-border-default cursor-pointer"
                  >
                    <ChevronUp className="w-4 h-4" />
                  </button>
                  <div className="h-14 w-16 rounded-[14px] border border-accent-beige/30 bg-bg-surface flex items-center justify-center font-mono text-2xl font-medium text-text-primary tabular-nums">
                    {String(minute).padStart(2, '0')}
                  </div>
                  <button
                    type="button"
                    aria-label="Decrease minute"
                    onClick={() => stepMinute(-1)}
                    className="h-9 w-16 rounded-[10px] border border-border-subtle bg-bg-input flex items-center justify-center text-text-secondary hover:text-text-primary hover:border-border-default cursor-pointer"
                  >
                    <ChevronDown className="w-4 h-4" />
                  </button>
                </div>

                {/* AM / PM Column */}
                <div className="flex flex-col gap-2 pl-1">
                  {(['AM', 'PM'] as const).map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => setPeriod(p)}
                      className={cn(
                        'h-11 w-13 rounded-[11px] border text-xs font-mono font-medium transition-colors cursor-pointer',
                        period === p
                          ? 'bg-accent-olive/20 border-accent-olive/50 text-accent-olive-soft'
                          : 'bg-bg-input border-border-subtle text-text-muted hover:text-text-secondary'
                      )}
                    >
                      {p}
                    </button>
                  ))}
                </div>
              </div>

              {/* Quick Minute Snap Chips */}
              <div className="grid grid-cols-4 gap-1.5 mt-3">
                {QUICK_MINUTES.map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setMinute(m)}
                    className={cn(
                      'h-8 rounded-full border text-[11px] font-mono tabular-nums transition-colors cursor-pointer',
                      minute === m
                        ? 'bg-accent-beige/15 border-accent-beige/40 text-accent-beige'
                        : 'bg-bg-input border-border-subtle text-text-muted hover:text-text-secondary'
                    )}
                  >
                    :{String(m).padStart(2, '0')}
                  </button>
                ))}
              </div>

              {/* Action Buttons — Always Fully Visible Within Viewport */}
              <div className="mt-5 pt-3.5 border-t border-border-subtle flex items-center justify-between gap-2">
                {allowClear ? (
                  <button
                    type="button"
                    onClick={() => {
                      onChange('');
                      setOpen(false);
                    }}
                    className="h-9 px-3 rounded-full text-xs font-medium uppercase tracking-[0.08em] text-text-muted hover:text-text-primary hover:bg-white/[0.05] transition-colors cursor-pointer shrink-0"
                  >
                    Clear
                  </button>
                ) : (
                  <span />
                )}

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setOpen(false)}
                    className="h-9 px-3.5 rounded-full border border-border-default bg-transparent text-xs font-medium uppercase tracking-[0.08em] text-text-secondary hover:text-text-primary transition-colors cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onChange(toTime24(hour12, minute, period));
                      setOpen(false);
                    }}
                    className="h-9 px-4 rounded-full bg-accent-beige text-bg-base text-xs font-semibold uppercase tracking-[0.08em] hover:opacity-90 transition-opacity cursor-pointer"
                  >
                    Set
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
