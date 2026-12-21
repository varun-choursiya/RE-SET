import { useState } from 'react';
import { Footprints, Pencil, RefreshCw, Timer } from 'lucide-react';
import { Card, CardHeader } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import type { DailyHealthSnapshot } from '@/services/health';
import { isNativeAndroid } from '@/services/native/bridge';

interface StepsCardProps {
  stepsCount: number;
  stepsGoal: number;
  walkingMinutes: number;
  walkingGoalMinutes: number;
  snapshot: DailyHealthSnapshot | null;
  onSetSteps: (count: number) => void;
  onSetWalkingMinutes: (minutes: number) => void;
  onSyncDemo: () => void;
}

export function StepsCard({
  stepsCount,
  stepsGoal,
  walkingMinutes,
  walkingGoalMinutes,
  snapshot,
  onSetSteps,
  onSetWalkingMinutes,
  onSyncDemo,
}: StepsCardProps) {
  const [editing, setEditing] = useState<'none' | 'steps' | 'duration'>('none');
  const [draft, setDraft] = useState('');

  const pct =
    stepsGoal > 0 ? Math.min(100, Math.round((stepsCount / stepsGoal) * 100)) : 0;
  const walkPct =
    walkingGoalMinutes > 0
      ? Math.min(100, Math.round((walkingMinutes / walkingGoalMinutes) * 100))
      : 0;
  const approxKm = (stepsCount * 0.00076).toFixed(1);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const num = Number(draft);
    if (!Number.isNaN(num) && num >= 0) {
      if (editing === 'steps') onSetSteps(num);
      if (editing === 'duration') onSetWalkingMinutes(num);
    }
    setEditing('none');
  };

  return (
    <Card className="h-full flex flex-col justify-between gap-4">
      <CardHeader
        eyebrow="Walking & Movement"
        title="Steps & walking time"
        action={
          snapshot?.isDemoData ? (
            <Badge tone="beige" title="Browser PWA cannot access Google Health Connect directly">
              Demo Preview
            </Badge>
          ) : isNativeAndroid() ? (
            <Badge tone="olive">Android Ready</Badge>
          ) : null
        }
      />

      <div className="space-y-4">
        {/* Step Count (tracked separately from duration) */}
        <div>
          <div className="flex items-baseline justify-between gap-2 mb-2">
            <div className="flex items-baseline gap-2">
              <span className="font-editorial text-[34px] leading-none text-text-primary tabular-nums">
                {stepsCount.toLocaleString()}
              </span>
              <span className="text-xs text-text-muted font-mono">
                / {stepsGoal.toLocaleString()} steps
              </span>
            </div>
            <span className="text-[11px] font-mono text-text-secondary tabular-nums">
              ~{approxKm} km
            </span>
          </div>
          <div className="h-2 rounded-full bg-white/[0.05] overflow-hidden border border-border-subtle">
            <div
              className="h-full rounded-full bg-accent-olive transition-all duration-500"
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>

        {/* Walking Duration (separate metric) */}
        <div className="rounded-[12px] border border-border-subtle bg-bg-input/55 px-3 py-2.5">
          <div className="flex items-center justify-between text-xs mb-1.5">
            <span className="inline-flex items-center gap-1.5 text-text-secondary">
              <Timer className="w-3.5 h-3.5 text-accent-beige" />
              Walking duration
            </span>
            <span className="font-mono text-text-primary tabular-nums">
              {walkingMinutes} / {walkingGoalMinutes} min ({walkPct}%)
            </span>
          </div>
          <div className="h-1.5 rounded-full bg-white/[0.06] overflow-hidden">
            <div
              className="h-full rounded-full bg-accent-beige transition-all duration-500"
              style={{ width: `${walkPct}%` }}
            />
          </div>
        </div>

        <p className="text-[11px] text-text-muted leading-relaxed flex items-center gap-1.5">
          <Footprints className="w-3 h-3 text-accent-beige shrink-0" />
          <span>
            {isNativeAndroid()
              ? 'Step count and walking time are stored separately. Use the Health Connect card below to sync Samsung Health.'
              : 'Step count and walking time are stored separately. Sync Samsung Health via the installed RE:SET Android app.'}
          </span>
        </p>
      </div>

      {editing !== 'none' ? (
        <form onSubmit={handleSave} className="flex gap-2">
          <input
            type="number"
            min={0}
            max={editing === 'steps' ? 100000 : 600}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder={editing === 'steps' ? 'Steps count' : 'Minutes walked'}
            autoFocus
            className="flex-1 min-w-0 rounded-full bg-bg-input border border-accent-beige/45 px-3.5 py-1.5 text-xs text-text-primary font-mono tabular-nums"
          />
          <button
            type="submit"
            className="h-8 px-3.5 rounded-full bg-accent-beige text-bg-base text-xs font-medium cursor-pointer"
          >
            Save
          </button>
          <button
            type="button"
            onClick={() => setEditing('none')}
            className="h-8 px-2.5 rounded-full text-xs text-text-muted hover:text-text-primary cursor-pointer"
          >
            Cancel
          </button>
        </form>
      ) : (
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setDraft(String(stepsCount));
              setEditing('steps');
            }}
            className="flex-1 h-9 rounded-full border border-border-default bg-bg-input text-xs text-text-secondary hover:text-text-primary hover:border-border-strong inline-flex items-center justify-center gap-1.5 transition-all cursor-pointer"
          >
            <Pencil className="w-3.5 h-3.5" />
            Log steps
          </button>
          <button
            type="button"
            onClick={() => {
              setDraft(String(walkingMinutes));
              setEditing('duration');
            }}
            className="flex-1 h-9 rounded-full border border-border-default bg-bg-input text-xs text-text-secondary hover:text-text-primary hover:border-border-strong inline-flex items-center justify-center gap-1.5 transition-all cursor-pointer"
          >
            <Timer className="w-3.5 h-3.5" />
            Log walk min
          </button>
          {snapshot && (
            <button
              type="button"
              onClick={onSyncDemo}
              title="Apply simulated demo snapshot (not live Health Connect)"
              className="h-9 px-3 rounded-full border border-border-subtle bg-white/[0.025] text-xs text-accent-beige hover:bg-white/[0.05] inline-flex items-center gap-1 transition-all cursor-pointer shrink-0"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Demo
            </button>
          )}
        </div>
      )}
    </Card>
  );
}
