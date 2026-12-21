import { Droplets, Minus, Plus } from 'lucide-react';
import { Card, CardHeader } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';

interface WaterTrackerCardProps {
  waterMl: number;
  goalMl: number;
  cupMl: number;
  onAdjust: (deltaMl: number) => void;
}

export function WaterTrackerCard({
  waterMl,
  goalMl,
  cupMl,
  onAdjust,
}: WaterTrackerCardProps) {
  const pct = goalMl > 0 ? Math.min(100, Math.round((waterMl / goalMl) * 100)) : 0;
  const liters = (waterMl / 1000).toFixed(2).replace(/\.00$/, '');
  const goalLiters = (goalMl / 1000).toFixed(1);
  const reached = goalMl > 0 && waterMl >= goalMl;

  return (
    <Card className="h-full flex flex-col justify-between">
      <CardHeader
        eyebrow="Hydration"
        title="Water intake"
        action={
          <Badge tone={reached ? 'olive' : 'slate'}>
            <Droplets className="w-3 h-3" />
            {pct}%
          </Badge>
        }
      />

      <div>
        <div className="flex items-baseline gap-2 mb-3">
          <span className="font-editorial text-[38px] leading-none text-text-primary tabular-nums">
            {liters}
          </span>
          <span className="text-xs text-text-muted font-mono">
            / {goalLiters} L
          </span>
        </div>

        {/* Calm mineral-slate fill bar */}
        <div className="h-2.5 rounded-full bg-white/[0.05] overflow-hidden border border-border-subtle">
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#5d727a] to-accent-slate transition-all duration-500"
            style={{ width: `${pct}%` }}
          />
        </div>

        <p className="text-[11px] text-text-muted mt-2 tabular-nums">
          {reached
            ? 'Daily hydration goal reached.'
            : `${Math.max(0, goalMl - waterMl)} ml remaining to target.`}
        </p>
      </div>

      <div className="flex items-center gap-2 mt-4">
        <button
          type="button"
          onClick={() => onAdjust(-cupMl)}
          disabled={waterMl <= 0}
          aria-label={`Subtract ${cupMl} ml`}
          className="h-9 w-9 rounded-full border border-border-default bg-bg-input flex items-center justify-center text-text-secondary hover:text-text-primary hover:border-border-strong disabled:opacity-35 transition-all cursor-pointer shrink-0"
        >
          <Minus className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={() => onAdjust(cupMl)}
          className="flex-1 h-9 rounded-full bg-accent-slate/18 border border-accent-slate/35 text-[#bdd0d6] text-xs font-medium inline-flex items-center justify-center gap-1.5 hover:bg-accent-slate/28 transition-all cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          {cupMl} ml
        </button>
        <button
          type="button"
          onClick={() => onAdjust(500)}
          className="h-9 px-3.5 rounded-full border border-border-default bg-bg-input text-xs text-text-secondary hover:text-text-primary hover:border-border-strong transition-all cursor-pointer font-mono shrink-0"
        >
          +500
        </button>
      </div>
    </Card>
  );
}
