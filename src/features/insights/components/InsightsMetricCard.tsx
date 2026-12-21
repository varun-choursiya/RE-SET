import { Card } from '@/components/ui/Card';

interface InsightsMetricCardProps {
  label: string;
  value: string;
  detail: string;
  toneClass?: string;
}

export function InsightsMetricCard({
  label,
  value,
  detail,
  toneClass = 'text-text-primary',
}: InsightsMetricCardProps) {
  return (
    <Card padding="sm" className="flex flex-col justify-between">
      <p className="text-[10.5px] uppercase tracking-[0.14em] text-text-muted">
        {label}
      </p>
      <p className={`font-editorial text-[34px] leading-tight mt-1 tabular-nums ${toneClass}`}>
        {value}
      </p>
      <p className="text-[11px] text-text-secondary mt-1">{detail}</p>
    </Card>
  );
}
