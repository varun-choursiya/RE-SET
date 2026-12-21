import { Feather } from 'lucide-react';
import { Card, CardHeader } from '@/components/ui/Card';
import { cn } from '@/lib/cn';
import type { DailyReflection } from '@/types/domain';

interface DailyReflectionCardProps {
  reflection: DailyReflection;
  onUpdate: (patch: Partial<DailyReflection>) => void;
}

const MOODS: { value: NonNullable<DailyReflection['mood']>; label: string }[] = [
  { value: 'grounded', label: 'Grounded' },
  { value: 'calm', label: 'Calm' },
  { value: 'energized', label: 'Energized' },
  { value: 'stretched', label: 'Stretched' },
  { value: 'tired', label: 'Tired' },
];

export function DailyReflectionCard({
  reflection,
  onUpdate,
}: DailyReflectionCardProps) {
  return (
    <Card>
      <CardHeader
        eyebrow="Evening Journal"
        title="Daily reflection"
        subtitle="Saved automatically as you write. Preserved with today's history."
        action={<Feather className="w-4 h-4 text-accent-beige/75" />}
      />

      <div className="mb-4">
        <p className="text-[11px] text-text-muted mb-2">How did today feel?</p>
        <div className="flex flex-wrap gap-2">
          {MOODS.map((m) => (
            <button
              key={m.value}
              type="button"
              onClick={() =>
                onUpdate({ mood: reflection.mood === m.value ? null : m.value })
              }
              className={cn(
                'px-3.5 py-1.5 rounded-full text-xs border transition-all cursor-pointer',
                reflection.mood === m.value
                  ? 'bg-accent-beige/15 border-accent-beige/40 text-accent-beige'
                  : 'bg-bg-input border-border-subtle text-text-secondary hover:border-border-default hover:text-text-primary'
              )}
            >
              {m.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
        <label className="block">
          <span className="text-[11px] uppercase tracking-[0.1em] text-text-muted">
            What did I accomplish today?
          </span>
          <textarea
            rows={3}
            value={reflection.highlight}
            onChange={(e) => onUpdate({ highlight: e.target.value })}
            placeholder="Wins, progress, or moments completed…"
            className="mt-1.5 w-full rounded-[14px] bg-bg-input border border-border-subtle px-3.5 py-2.5 text-[13px] text-text-primary placeholder:text-text-muted focus:border-accent-beige/45 resize-none leading-relaxed"
          />
        </label>
        <label className="block">
          <span className="text-[11px] uppercase tracking-[0.1em] text-text-muted">
            What could I improve?
          </span>
          <textarea
            rows={3}
            value={reflection.tomorrowIntent}
            onChange={(e) => onUpdate({ tomorrowIntent: e.target.value })}
            placeholder="One gentle adjustment for tomorrow…"
            className="mt-1.5 w-full rounded-[14px] bg-bg-input border border-border-subtle px-3.5 py-2.5 text-[13px] text-text-primary placeholder:text-text-muted focus:border-accent-beige/45 resize-none leading-relaxed"
          />
        </label>
        <label className="block">
          <span className="text-[11px] uppercase tracking-[0.1em] text-text-muted">
            What am I grateful for?
          </span>
          <textarea
            rows={3}
            value={reflection.gratitude}
            onChange={(e) => onUpdate({ gratitude: e.target.value })}
            placeholder="One quiet moment or person…"
            className="mt-1.5 w-full rounded-[14px] bg-bg-input border border-border-subtle px-3.5 py-2.5 text-[13px] text-text-primary placeholder:text-text-muted focus:border-accent-beige/45 resize-none leading-relaxed"
          />
        </label>
      </div>
    </Card>
  );
}
