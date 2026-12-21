import { useMemo, useState } from 'react';
import { Sparkles } from 'lucide-react';
import { useApp } from '@/app/AppContext';
import { PageHeader } from '@/components/layout/PageHeader';
import { Badge } from '@/components/ui/Badge';
import { cn } from '@/lib/cn';
import {
  buildInsightSeries,
  calculateAverageWaterMl,
  calculateOverallHabitConsistency,
  calculateStudyHoursInRange,
  calculateWorkoutStats,
} from '@/lib/calculations';
import { InsightsMetricCard } from '@/features/insights/components/InsightsMetricCard';
import { ConsistencyChart } from '@/features/insights/components/ConsistencyChart';
import { LearningHoursChart } from '@/features/insights/components/LearningHoursChart';
import { WorkoutChart } from '@/features/insights/components/WorkoutChart';
import { WaterTrendChart } from '@/features/insights/components/WaterTrendChart';

type RangeKey = 'daily' | 'weekly' | 'monthly';

const RANGE_META: Record<RangeKey, { label: string; days: number }> = {
  daily: { label: 'Daily', days: 1 },
  weekly: { label: 'Weekly', days: 7 },
  monthly: { label: 'Monthly', days: 30 },
};

export function InsightsPage() {
  const { state, todayKey } = useApp();
  const [range, setRange] = useState<RangeKey>('weekly');
  const days = RANGE_META[range].days;

  const series = useMemo(
    () => (state ? buildInsightSeries(state, todayKey, days) : []),
    [state, todayKey, days]
  );

  const metrics = useMemo(() => {
    if (!state) return null;
    const habitRate = calculateOverallHabitConsistency(state, todayKey, days);
    const studyHours = calculateStudyHoursInRange(state.studySessions, todayKey, days);
    const workout = calculateWorkoutStats(state, todayKey, days);
    const avgWaterMl = calculateAverageWaterMl(state, todayKey, days);
    return { habitRate, studyHours, workout, avgWaterMl };
  }, [state, todayKey, days]);

  if (!state || !metrics) return null;

  const goalLiters = Math.round((state.preferences.waterGoalMl / 1000) * 10) / 10;

  return (
    <div className="space-y-6 animate-fade-in">
      <PageHeader
        eyebrow="Honest Reflection"
        title="Insights"
        subtitle="Every chart and metric is calculated directly from your recorded history — never estimated or hardcoded."
        action={
          <div className="flex items-center gap-2">
            {state.dataOrigin === 'sample' && (
              <Badge tone="beige" className="hidden sm:inline-flex">
                <Sparkles className="w-3 h-3" />
                Sample History
              </Badge>
            )}
            <div className="flex items-center rounded-full border border-border-subtle bg-bg-card p-1">
              {(['daily', 'weekly', 'monthly'] as const).map((key) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setRange(key)}
                  className={cn(
                    'px-3.5 py-1.5 rounded-full text-xs font-medium transition-all cursor-pointer',
                    range === key
                      ? 'bg-accent-beige text-bg-base'
                      : 'text-text-secondary hover:text-text-primary'
                  )}
                >
                  {RANGE_META[key].label}
                </button>
              ))}
            </div>
          </div>
        }
      />

      {/* Computed KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <InsightsMetricCard
          label="Habit consistency"
          value={`${metrics.habitRate}%`}
          detail={`Across ${days === 1 ? 'today' : `past ${days} days`}`}
          toneClass="text-accent-olive-soft"
        />
        <InsightsMetricCard
          label="Learning hours"
          value={`${metrics.studyHours}h`}
          detail="Focused study logged"
          toneClass="text-accent-beige"
        />
        <InsightsMetricCard
          label="Workouts"
          value={`${metrics.workout.sessions}`}
          detail={
            metrics.workout.sessions > 0
              ? `${metrics.workout.totalMinutes} min · avg ${metrics.workout.avgMinutes}m`
              : 'No workouts completed yet'
          }
          toneClass="text-[#d4a58b]"
        />
        <InsightsMetricCard
          label="Avg hydration"
          value={`${(metrics.avgWaterMl / 1000).toFixed(2)}L`}
          detail={`Target ${goalLiters.toFixed(1)} L / day`}
          toneClass="text-[#9cb1b8]"
        />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <ConsistencyChart data={series} />
        <LearningHoursChart data={series} />
        <WorkoutChart data={series} />
        <WaterTrendChart data={series} goalLiters={goalLiters} />
      </div>
    </div>
  );
}
