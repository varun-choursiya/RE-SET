import { useEffect, useState } from 'react';
import { Check, Wind } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { OptionPickerField, type OptionItem } from '@/components/ui/OptionPickerField';
import { cn } from '@/lib/cn';
import type { MeditationEntry } from '@/types/domain';

interface WellnessTrackersCardProps {
  meditation: MeditationEntry;
  onUpdateMeditation: (patch: Partial<MeditationEntry>) => void;
}

const MEDITATION_PRESETS: OptionItem[] = [
  { value: 'Breath awareness', label: 'Breath awareness', subtitle: 'Anchor attention on natural breath' },
  { value: 'Body scan', label: 'Body scan', subtitle: 'Release tension head to toe' },
  { value: 'Open stillness', label: 'Open stillness', subtitle: 'Unforced quiet observation' },
  { value: 'Walking mindfulness', label: 'Walking mindfulness', subtitle: 'Steady paced awareness' },
];

export function WellnessTrackersCard({
  meditation,
  onUpdateMeditation,
}: WellnessTrackersCardProps) {
  const [meditationDraft, setMeditationDraft] = useState(String(meditation.durationMinutes));

  useEffect(() => {
    setMeditationDraft(String(meditation.durationMinutes));
  }, [meditation.durationMinutes]);

  const handleMeditationChange = (raw: string) => {
    setMeditationDraft(raw);
    if (raw.trim() === '') return;
    const parsed = Number(raw);
    if (!Number.isNaN(parsed) && parsed >= 1 && parsed <= 120) {
      onUpdateMeditation({ durationMinutes: Math.round(parsed) });
    }
  };

  const handleMeditationBlur = () => {
    const parsed = Number(meditationDraft);
    if (meditationDraft.trim() === '' || Number.isNaN(parsed)) {
      setMeditationDraft(String(meditation.durationMinutes));
      return;
    }
    const clamped = Math.max(1, Math.min(120, Math.round(parsed)));
    setMeditationDraft(String(clamped));
    onUpdateMeditation({ durationMinutes: clamped });
  };

  return (
    <Card className="flex flex-col justify-between gap-4">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div
            className={cn(
              'h-10 w-10 rounded-[13px] border flex items-center justify-center shrink-0 transition-colors',
              meditation.completed
                ? 'bg-accent-dusk/20 border-accent-dusk/40 text-[#c9b7ca]'
                : 'bg-bg-input border-border-subtle text-text-secondary'
            )}
          >
            <Wind className="w-4.5 h-4.5" strokeWidth={1.75} />
          </div>
          <div className="min-w-0">
            <p className="text-[10.5px] uppercase tracking-[0.14em] text-text-muted">
              Stillness
            </p>
            <h3 className="text-[15px] font-medium text-text-primary truncate">
              Meditation
            </h3>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onUpdateMeditation({ completed: !meditation.completed })}
          className={cn(
            'h-8 px-3.5 rounded-full border text-xs font-medium inline-flex items-center gap-1.5 transition-all cursor-pointer shrink-0',
            meditation.completed
              ? 'bg-accent-olive/20 border-accent-olive/40 text-accent-olive-soft'
              : 'bg-bg-elevated border-border-default text-text-primary hover:border-accent-beige/40'
          )}
        >
          {meditation.completed && <Check className="w-3.5 h-3.5" />}
          {meditation.completed ? 'Completed' : 'Mark done'}
        </button>
      </div>

      <div className="grid grid-cols-2 gap-2.5">
        <div className="block">
          <span className="text-[11px] text-text-muted block mb-1">Practice</span>
          <OptionPickerField
            value={meditation.style}
            title="Meditation practice"
            eyebrow="Stillness"
            options={MEDITATION_PRESETS}
            onChange={(next) => onUpdateMeditation({ style: next })}
            ariaLabel="Choose meditation practice"
          />
        </div>
        <label className="block">
          <span className="text-[11px] text-text-muted">Minutes</span>
          <input
            type="number"
            inputMode="numeric"
            min={1}
            max={120}
            value={meditationDraft}
            onChange={(e) => handleMeditationChange(e.target.value)}
            onBlur={handleMeditationBlur}
            className="mt-1 w-full rounded-[11px] bg-bg-input border border-border-default px-3 py-2 text-xs text-text-primary font-mono tabular-nums focus:border-accent-beige/45"
          />
        </label>
      </div>

      <div className="flex items-center justify-between gap-2">
        <div className="flex gap-1.5">
          {[5, 10, 15, 20].map((mins) => (
            <button
              key={mins}
              type="button"
              onClick={() => onUpdateMeditation({ durationMinutes: mins })}
              className={cn(
                'px-2.5 py-1 rounded-full text-[11px] font-mono border transition-all cursor-pointer tabular-nums',
                meditation.durationMinutes === mins
                  ? 'bg-accent-dusk/15 border-accent-dusk/35 text-[#cab8cb]'
                  : 'bg-transparent border-border-subtle text-text-muted hover:text-text-secondary'
              )}
            >
              {mins}m
            </button>
          ))}
        </div>
        {meditation.completed && (
          <Badge tone="dusk" className="font-mono">
            {meditation.durationMinutes}m calm
          </Badge>
        )}
      </div>
    </Card>
  );
}
