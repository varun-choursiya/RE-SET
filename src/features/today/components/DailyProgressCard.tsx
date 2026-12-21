import { Card } from '@/components/ui/Card';
import { ProgressRing } from '@/components/ui/ProgressRing';
import type { DailyProgressSummary } from '@/types/domain';

interface DailyProgressCardProps {
  summary: DailyProgressSummary;
  userName: string;
}

export function DailyProgressCard({ summary, userName }: DailyProgressCardProps) {
  const remaining = Math.max(0, summary.totalCount - summary.completedCount);

  const pillars = [
    {
      label: 'Tasks',
      value: `${summary.breakdown.tasks.completed}/${summary.breakdown.tasks.total}`,
      ratio:
        summary.breakdown.tasks.total > 0
          ? (summary.breakdown.tasks.completed / summary.breakdown.tasks.total) * 100
          : 0,
      color: '#D6CBB9',
    },
    {
      label: 'Routines',
      value: `${summary.breakdown.routines.completed}/${summary.breakdown.routines.total}`,
      ratio:
        summary.breakdown.routines.total > 0
          ? (summary.breakdown.routines.completed / summary.breakdown.routines.total) * 100
          : 0,
      color: '#99A784',
    },
    {
      label: 'Habits',
      value: `${summary.breakdown.habits.completed}/${summary.breakdown.habits.total}`,
      ratio:
        summary.breakdown.habits.total > 0
          ? (summary.breakdown.habits.completed / summary.breakdown.habits.total) * 100
          : 0,
      color: '#B8866B',
    },
    {
      label: 'Wellness',
      value: `${summary.breakdown.wellness.completed}/${summary.breakdown.wellness.total}`,
      ratio:
        summary.breakdown.wellness.total > 0
          ? (summary.breakdown.wellness.completed / summary.breakdown.wellness.total) * 100
          : 0,
      color: '#7D9199',
    },
  ];

  const toneMessage =
    summary.totalCount === 0
      ? `Begin softly, ${userName}. Add your first task or habit to start tracking today.`
      : summary.percentage >= 85
        ? 'An exceptionally grounded day. Protect your evening calm.'
        : summary.percentage >= 50
          ? 'Steady momentum. Keep moving through what matters most.'
          : 'Small deliberate steps build quiet transformation.';

  return (
    <Card padding="lg" className="border-border-default">
      <div className="flex flex-col sm:flex-row items-center gap-6 sm:gap-8">
        <ProgressRing
          value={summary.percentage}
          size={164}
          strokeWidth={10}
          color={summary.percentage >= 75 ? '#99A784' : '#D6CBB9'}
          trackColor="rgba(214, 203, 185, 0.09)"
          ariaLabel={`Daily completion ${summary.percentage} percent`}
        >
          <span className="font-editorial text-[46px] leading-none text-text-primary tabular-nums">
            {summary.percentage}
            <span className="text-xl text-accent-beige/80 ml-0.5">%</span>
          </span>
          <span className="text-[10.5px] uppercase tracking-[0.16em] text-text-muted mt-1.5">
            Complete
          </span>
        </ProgressRing>

        <div className="flex-1 w-full min-w-0">
          <div className="flex flex-wrap items-baseline justify-between gap-2 mb-2">
            <div>
              <p className="text-[10.5px] uppercase tracking-[0.16em] text-text-muted">
                Daily Rhythm
              </p>
              <h2 className="font-editorial text-[26px] text-text-primary leading-tight mt-0.5">
                {summary.completedCount} completed · {remaining} remaining
              </h2>
            </div>
          </div>
          <p className="text-xs sm:text-[13px] text-text-secondary leading-relaxed mb-5">
            {toneMessage}
          </p>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {pillars.map((pillar) => (
              <div
                key={pillar.label}
                className="rounded-[14px] border border-border-subtle bg-bg-base/45 px-3 py-2.5"
              >
                <div className="flex items-center justify-between text-[11px] mb-1.5">
                  <span className="text-text-secondary">{pillar.label}</span>
                  <span className="font-mono text-text-primary tabular-nums">
                    {pillar.value}
                  </span>
                </div>
                <div className="h-1 rounded-full bg-white/[0.06] overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{
                      width: `${Math.round(pillar.ratio)}%`,
                      backgroundColor: pillar.color,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </Card>
  );
}
