import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Check,
  Clock,
  Moon,
  Sparkles,
  Square,
  Sun,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { cn } from '@/lib/cn';
import { buildRecommendedRoutines } from '@/services/seed/recommendedRoutine';
import { calculateSleepDuration, detectScheduleOverlaps } from '@/lib/schedule';
import { formatTimeLabel } from '@/lib/date';

export interface OnboardingResult {
  choice: 'recommended' | 'blank';
  wakeTime: string;
  bedTime: string;
  waterGoalMl: number;
  stepTimes: Record<string, string>;
  stepDurations: Record<string, number>;
}

interface OnboardingScreenProps {
  userName: string;
  busy?: boolean;
  onComplete: (result: OnboardingResult) => Promise<void>;
}

export function OnboardingScreen({
  userName,
  busy = false,
  onComplete,
}: OnboardingScreenProps) {
  const [step, setStep] = useState<'choose' | 'schedule'>('choose');
  const [choice, setChoice] = useState<'recommended' | 'blank'>('recommended');
  const [wakeTime, setWakeTime] = useState('06:30');
  const [bedTime, setBedTime] = useState('22:30');
  const [waterGoalMl, setWaterGoalMl] = useState(2500);
  const [stepTimes, setStepTimes] = useState<Record<string, string>>({});
  const [stepDurations, setStepDurations] = useState<Record<string, number>>({});

  const previewRoutines = useMemo(
    () =>
      buildRecommendedRoutines({
        wakeTime,
        bedTime,
        stepTimes,
        stepDurations,
      }),
    [wakeTime, bedTime, stepTimes, stepDurations]
  );

  const overlaps = useMemo(
    () => detectScheduleOverlaps(previewRoutines),
    [previewRoutines]
  );

  const sleepInfo = useMemo(
    () => calculateSleepDuration(bedTime, wakeTime),
    [bedTime, wakeTime]
  );

  const handleConfirm = async () => {
    await onComplete({
      choice,
      wakeTime,
      bedTime,
      waterGoalMl: Math.max(500, Math.min(6000, waterGoalMl || 2500)),
      stepTimes,
      stepDurations,
    });
  };

  return (
    <div className="min-h-[100dvh] px-4 py-10 sm:py-14 flex flex-col items-center">
      <div className="w-full max-w-[780px] space-y-7 animate-fade-in">
        {/* Header */}
        <div className="text-center space-y-2">
          <div className="relative h-11 w-11 mx-auto rounded-full border border-accent-beige/25 bg-bg-card flex items-center justify-center">
            <span className="absolute inset-[3px] rounded-full border-t border-r border-accent-olive/80 rotate-12" />
            <span className="font-editorial text-xl text-accent-beige leading-none">
              R
            </span>
          </div>
          <p className="text-[10.5px] uppercase tracking-[0.22em] text-text-muted pt-1">
            Welcome, {userName}
          </p>
          <h1 className="font-editorial text-[34px] sm:text-[42px] leading-[1.08] text-text-primary font-normal">
            {step === 'choose'
              ? 'Shape your daily rhythm.'
              : 'Personalize your schedule.'}
          </h1>
          <p className="text-sm text-text-secondary max-w-lg mx-auto leading-relaxed">
            {step === 'choose'
              ? 'Choose a calm ready-to-use routine or start with an open blank workspace. Everything stays editable later.'
              : 'Suggested durations are prefilled. Adjust timings to fit your real day — we’ll flag any overlaps.'}
          </p>
        </div>

        {step === 'choose' ? (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Option A: Recommended */}
              <button
                type="button"
                onClick={() => setChoice('recommended')}
                className={cn(
                  'card-surface p-6 text-left flex flex-col justify-between gap-4 cursor-pointer transition-colors',
                  choice === 'recommended'
                    ? 'border-accent-beige/55 bg-bg-elevated/70'
                    : 'border-border-subtle hover:border-border-default'
                )}
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="h-9 w-9 rounded-full bg-accent-beige/12 border border-accent-beige/25 text-accent-beige flex items-center justify-center">
                      <Sparkles className="w-4 h-4" />
                    </span>
                    <span
                      className={cn(
                        'h-5 w-5 rounded-full border flex items-center justify-center',
                        choice === 'recommended'
                          ? 'bg-accent-olive border-accent-olive text-bg-base'
                          : 'border-border-strong'
                      )}
                    >
                      {choice === 'recommended' && (
                        <Check className="w-3 h-3" strokeWidth={2.8} />
                      )}
                    </span>
                  </div>
                  <div>
                    <Badge tone="olive" className="mb-2">
                      Recommended
                    </Badge>
                    <h2 className="font-editorial text-2xl text-text-primary">
                      Recommended Daily Routine
                    </h2>
                    <p className="text-xs text-text-secondary mt-1 leading-relaxed">
                      18 balanced recurring activities across Morning, Learning & Productivity, Evening, and Sleep & Recovery.
                    </p>
                  </div>
                </div>
                <p className="text-[11px] font-mono text-text-muted">
                  Created once · fully customizable · no duplicate tasks
                </p>
              </button>

              {/* Option B: Start Blank */}
              <button
                type="button"
                onClick={() => setChoice('blank')}
                className={cn(
                  'card-surface p-6 text-left flex flex-col justify-between gap-4 cursor-pointer transition-colors',
                  choice === 'blank'
                    ? 'border-accent-beige/55 bg-bg-elevated/70'
                    : 'border-border-subtle hover:border-border-default'
                )}
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="h-9 w-9 rounded-full bg-bg-input border border-border-default text-text-secondary flex items-center justify-center">
                      <Square className="w-4 h-4" />
                    </span>
                    <span
                      className={cn(
                        'h-5 w-5 rounded-full border flex items-center justify-center',
                        choice === 'blank'
                          ? 'bg-accent-olive border-accent-olive text-bg-base'
                          : 'border-border-strong'
                      )}
                    >
                      {choice === 'blank' && (
                        <Check className="w-3 h-3" strokeWidth={2.8} />
                      )}
                    </span>
                  </div>
                  <div>
                    <Badge tone="neutral" className="mb-2">
                      Minimal
                    </Badge>
                    <h2 className="font-editorial text-2xl text-text-primary">
                      Start Blank
                    </h2>
                    <p className="text-xs text-text-secondary mt-1 leading-relaxed">
                      Open a clean sanctuary with zero default tasks, routines, or habits. Build your own rhythm from scratch.
                    </p>
                  </div>
                </div>
                <p className="text-[11px] font-mono text-text-muted">
                  Empty dashboard · complete creative freedom
                </p>
              </button>
            </div>

            {/* Preview of Recommended Routine */}
            {choice === 'recommended' && (
              <div className="card-surface p-5 sm:p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-[10.5px] uppercase tracking-[0.14em] text-text-muted">
                      Preview before confirmation
                    </p>
                    <h3 className="text-sm font-medium text-text-primary mt-0.5">
                      RE:SET Recommended Daily Routine (18 activities)
                    </h3>
                  </div>
                  <Badge tone="beige">4 sections</Badge>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {previewRoutines.map((block) => (
                    <div
                      key={block.id}
                      className="rounded-[14px] border border-border-subtle bg-bg-input/55 p-3.5 space-y-2"
                    >
                      <p className="text-xs font-medium text-accent-beige">
                        {block.title}
                      </p>
                      <ul className="space-y-1.5">
                        {block.steps.map((s) => (
                          <li
                            key={s.id}
                            className="flex items-center justify-between gap-2 text-xs"
                          >
                            <span className="text-text-secondary truncate">
                              {s.title}
                              {s.isSleepTracking && (
                                <span className="text-[10px] text-text-muted ml-1.5">
                                  (tracker)
                                </span>
                              )}
                            </span>
                            <span className="font-mono text-[10.5px] text-text-muted shrink-0 tabular-nums">
                              {s.isSleepTracking
                                ? sleepInfo.label
                                : `${s.durationMinutes}m`}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="flex justify-end">
              {choice === 'recommended' ? (
                <Button variant="primary" size="lg" onClick={() => setStep('schedule')}>
                  Customize timings
                  <ArrowRight className="w-4 h-4" />
                </Button>
              ) : (
                <Button
                  variant="primary"
                  size="lg"
                  disabled={busy}
                  onClick={() => void handleConfirm()}
                >
                  {busy ? 'Preparing…' : 'Open clean workspace'}
                  <ArrowRight className="w-4 h-4" />
                </Button>
              )}
            </div>
          </>
        ) : (
          /* Step 2: First-Time Schedule Setup with Overlap Detection */
          <div className="space-y-5">
            <div className="card-surface p-5 sm:p-6 grid grid-cols-1 sm:grid-cols-3 gap-4">
              <label className="block">
                <span className="text-xs text-text-secondary flex items-center gap-1.5">
                  <Sun className="w-3.5 h-3.5 text-accent-beige" />
                  Wake-up time
                </span>
                <input
                  type="time"
                  value={wakeTime}
                  onChange={(e) => {
                    setWakeTime(e.target.value);
                    setStepTimes((prev) => ({
                      ...prev,
                      rec_s01_wake: e.target.value,
                    }));
                  }}
                  className="mt-1.5 w-full rounded-[12px] bg-bg-input border border-border-default px-3.5 py-2 text-sm font-mono text-text-primary"
                />
              </label>

              <label className="block">
                <span className="text-xs text-text-secondary flex items-center gap-1.5">
                  <Moon className="w-3.5 h-3.5 text-accent-dusk" />
                  Intended bedtime
                </span>
                <input
                  type="time"
                  value={bedTime}
                  onChange={(e) => {
                    setBedTime(e.target.value);
                    setStepTimes((prev) => ({
                      ...prev,
                      rec_s17_prepare_sleep: e.target.value,
                    }));
                  }}
                  className="mt-1.5 w-full rounded-[12px] bg-bg-input border border-border-default px-3.5 py-2 text-sm font-mono text-text-primary"
                />
              </label>

              <label className="block">
                <span className="text-xs text-text-secondary">
                  Daily water target (ml)
                </span>
                <input
                  type="number"
                  min={500}
                  max={6000}
                  step={100}
                  value={waterGoalMl}
                  onChange={(e) => setWaterGoalMl(Number(e.target.value))}
                  className="mt-1.5 w-full rounded-[12px] bg-bg-input border border-border-default px-3.5 py-2 text-sm font-mono text-text-primary"
                />
              </label>
              <p className="sm:col-span-3 text-[11.5px] text-text-muted font-mono">
                Estimated sleep window: {formatTimeLabel(bedTime)} → {formatTimeLabel(wakeTime)} ({sleepInfo.label} · tracked as recovery, not a task)
              </p>
            </div>

            {overlaps.length > 0 && (
              <div
                role="alert"
                className="rounded-[14px] border border-accent-clay/45 bg-accent-clay/10 p-4 space-y-1.5"
              >
                <p className="text-xs font-medium text-[#e0b298] flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  Schedule overlap detected ({overlaps.length})
                </p>
                <ul className="text-[11.5px] text-text-secondary space-y-0.5 pl-6 list-disc">
                  {overlaps.slice(0, 4).map((w, i) => (
                    <li key={i}>{w.message}</li>
                  ))}
                </ul>
              </div>
            )}

            <div className="space-y-4">
              {previewRoutines.map((block) => (
                <div key={block.id} className="card-surface p-4 sm:p-5 space-y-2.5">
                  <p className="text-xs uppercase tracking-[0.14em] text-accent-beige font-medium">
                    {block.title}
                  </p>
                  <div className="divide-y divide-border-subtle">
                    {block.steps
                      .filter((s) => !s.isSleepTracking)
                      .map((s) => (
                        <div
                          key={s.id}
                          className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                        >
                          <div className="min-w-0">
                            <p className="text-[13px] text-text-primary">{s.title}</p>
                            <p className="text-[11px] text-text-muted">{s.category}</p>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <Clock className="w-3.5 h-3.5 text-text-muted" />
                            <input
                              type="time"
                              value={s.startTime ?? block.startTime}
                              onChange={(e) =>
                                setStepTimes((prev) => ({
                                  ...prev,
                                  [s.id]: e.target.value,
                                }))
                              }
                              aria-label={`Start time for ${s.title}`}
                              className="rounded-[10px] bg-bg-input border border-border-default px-2.5 py-1 text-xs font-mono text-text-primary"
                            />
                            <input
                              type="number"
                              min={5}
                              max={240}
                              step={5}
                              value={s.durationMinutes}
                              onChange={(e) =>
                                setStepDurations((prev) => ({
                                  ...prev,
                                  [s.id]: Math.max(5, Math.min(240, Number(e.target.value) || 5)),
                                }))
                              }
                              aria-label={`Duration for ${s.title}`}
                              className="w-16 rounded-[10px] bg-bg-input border border-border-default px-2 py-1 text-xs font-mono text-center text-text-primary"
                            />
                            <span className="text-[10.5px] text-text-muted">m</span>
                          </div>
                        </div>
                      ))}
                  </div>
                </div>
              ))}
            </div>

            <div className="flex items-center justify-between gap-3 pt-2">
              <Button variant="ghost" onClick={() => setStep('choose')}>
                <ArrowLeft className="w-4 h-4" />
                Back
              </Button>
              <Button
                variant="primary"
                size="lg"
                disabled={busy}
                onClick={() => void handleConfirm()}
              >
                {busy ? 'Creating routine…' : 'Confirm & enter RE:SET'}
                <Check className="w-4 h-4" />
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
