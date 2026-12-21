import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, ChevronDown, X } from 'lucide-react';
import { cn } from '@/lib/cn';

export interface OptionItem {
  value: string;
  label: string;
  subtitle?: string;
}

interface OptionPickerFieldProps {
  value: string;
  options: OptionItem[];
  onChange: (value: string) => void;
  title: string;
  eyebrow?: string;
  placeholder?: string;
  className?: string;
  ariaLabel?: string;
}

/**
 * Compact dark RE:SET selection dialog replacing Android WebView's native <select>
 * radio sheet (which renders excessive vertical spacing and misaligned icons).
 */
export function OptionPickerField({
  value,
  options,
  onChange,
  title,
  eyebrow = 'Choose',
  placeholder = 'Select option',
  className,
  ariaLabel,
}: OptionPickerFieldProps) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  const selected = options.find((opt) => opt.value === value);

  return (
    <>
      <button
        type="button"
        aria-label={ariaLabel ?? title}
        onClick={() => setOpen(true)}
        className={cn(
          'w-full inline-flex items-center justify-between gap-2 rounded-[11px] bg-bg-input border border-border-default px-3 py-2 text-xs text-text-primary hover:border-accent-beige/40 focus-visible:border-accent-beige/55 transition-colors cursor-pointer text-left',
          className
        )}
      >
        <span className={cn('truncate', !selected && 'text-text-muted')}>
          {selected?.label ?? (value || placeholder)}
        </span>
        <ChevronDown className="w-3.5 h-3.5 text-text-muted shrink-0" />
      </button>

      {open &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label={title}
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

            <div className="relative z-10 w-full max-w-[360px] max-h-[min(72dvh,520px)] flex flex-col rounded-[22px] border border-border-default bg-[#191917] shadow-2xl overflow-hidden animate-scale-in">
              {/* Header */}
              <div className="shrink-0 flex items-start justify-between gap-3 px-5 pt-4 pb-3 border-b border-border-subtle">
                <div className="min-w-0">
                  <p className="text-[10px] uppercase tracking-[0.16em] text-text-muted">
                    {eyebrow}
                  </p>
                  <h3 className="font-editorial text-xl font-medium text-text-primary leading-tight">
                    {title}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Close options"
                  className="h-8 w-8 rounded-full flex items-center justify-center text-text-muted hover:text-text-primary hover:bg-white/[0.06] transition-colors cursor-pointer shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Compact Option Rows — never stretches to fill screen height */}
              <div className="overflow-y-auto overscroll-contain p-3 space-y-1.5">
                {options.map((opt) => {
                  const active = opt.value === value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => {
                        onChange(opt.value);
                        setOpen(false);
                      }}
                      className={cn(
                        'w-full flex items-center justify-between gap-3 rounded-[13px] border px-3.5 py-3 text-left transition-colors cursor-pointer',
                        active
                          ? 'bg-accent-olive/15 border-accent-olive/45 text-text-primary'
                          : 'bg-bg-input/65 border-border-subtle text-text-secondary hover:text-text-primary hover:border-border-default'
                      )}
                    >
                      <div className="min-w-0">
                        <p className="text-[13.5px] font-medium leading-snug">
                          {opt.label}
                        </p>
                        {opt.subtitle && (
                          <p className="text-[11px] text-text-muted leading-snug mt-0.5">
                            {opt.subtitle}
                          </p>
                        )}
                      </div>
                      <span
                        className={cn(
                          'h-5 w-5 rounded-full flex items-center justify-center shrink-0 border transition-colors',
                          active
                            ? 'bg-accent-olive border-accent-olive text-bg-base'
                            : 'border-border-strong bg-transparent'
                        )}
                      >
                        {active && <Check className="w-3 h-3" strokeWidth={2.75} />}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
