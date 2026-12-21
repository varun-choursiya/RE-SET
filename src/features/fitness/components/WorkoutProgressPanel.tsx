import { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { TrendingUp, Trophy } from 'lucide-react';
import { Card, CardHeader } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import {
  calculateExercisePRs,
  getExerciseHistorySeries,
  getUniqueExerciseNames,
} from '@/lib/workoutAnalytics';
import type { WorkoutSessionLog } from '@/types/domain';

interface WorkoutProgressPanelProps {
  sessions: WorkoutSessionLog[];
}

export function WorkoutProgressPanel({ sessions }: WorkoutProgressPanelProps) {
  const exerciseNames = useMemo(() => getUniqueExerciseNames(sessions), [sessions]);
  const [selectedExercise, setSelectedExercise] = useState<string>('');

  const activeExercise = selectedExercise || exerciseNames[0] || '';
  const prs = useMemo(() => calculateExercisePRs(sessions), [sessions]);
  const comparisonSeries = useMemo(
    () =>
      activeExercise ? getExerciseHistorySeries(sessions, activeExercise) : [],
    [sessions, activeExercise]
  );

  const sessionSeries = useMemo(() => {
    return [...sessions]
      .sort((a, b) => a.date.localeCompare(b.date))
      .slice(-14)
      .map((s) => ({
        label: s.date.slice(5),
        duration: s.durationMinutes,
        volume: s.totalVolumeKg,
      }));
  }, [sessions]);

  if (sessions.length === 0) {
    return (
      <EmptyState
        icon={<TrendingUp className="w-5 h-5" />}
        title="No workout progress data yet"
        description="Finish your first recorded session to unlock real volume charts, personal records, and exercise-by-exercise comparisons."
        className="py-12"
      />
    );
  }

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <Card>
          <CardHeader
            eyebrow="Consistency"
            title="Session duration"
            subtitle="Minutes trained across your latest recorded sessions."
          />
          <div className="h-[220px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={sessionSeries}
                margin={{ top: 8, right: 8, left: -20, bottom: 0 }}
              >
                <CartesianGrid stroke="rgba(214,203,185,0.06)" vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fill: '#726C62', fontSize: 10.5 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fill: '#726C62', fontSize: 10.5 }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) => `${v}m`}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#1E1E1B',
                    border: '1px solid rgba(214,203,185,0.18)',
                    borderRadius: '12px',
                    fontSize: '12px',
                    color: '#F0EBE3',
                  }}
                  formatter={(v: number) => [`${v} min`, 'Duration']}
                />
                <Bar dataKey="duration" fill="#B8866B" radius={[6, 6, 0, 0]} maxBarSize={28} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card>
          <CardHeader
            eyebrow="Load"
            title="Training volume (kg)"
            subtitle="Total weight × reps lifted per recorded session."
          />
          <div className="h-[220px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={sessionSeries}
                margin={{ top: 8, right: 8, left: -12, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="volGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#99A784" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#99A784" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="rgba(214,203,185,0.06)" vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fill: '#726C62', fontSize: 10.5 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fill: '#726C62', fontSize: 10.5 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#1E1E1B',
                    border: '1px solid rgba(214,203,185,0.18)',
                    borderRadius: '12px',
                    fontSize: '12px',
                    color: '#F0EBE3',
                  }}
                  formatter={(v: number) => [`${v} kg`, 'Total volume']}
                />
                <Area
                  type="monotone"
                  dataKey="volume"
                  stroke="#99A784"
                  strokeWidth={2}
                  fill="url(#volGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      {/* Exercise Comparison */}
      {exerciseNames.length > 0 && (
        <Card>
          <CardHeader
            eyebrow="Progression"
            title="Compare exercise performance"
            subtitle="Inspect your actual recorded trend for any exercise."
            action={
              <select
                value={activeExercise}
                onChange={(e) => setSelectedExercise(e.target.value)}
                className="rounded-full bg-bg-input border border-border-default px-3 py-1.5 text-xs text-text-primary max-w-[200px]"
              >
                {exerciseNames.map((name) => (
                  <option key={name} value={name} className="bg-[#191917]">
                    {name}
                  </option>
                ))}
              </select>
            }
          />
          <div className="h-[200px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={comparisonSeries}
                margin={{ top: 8, right: 8, left: -16, bottom: 0 }}
              >
                <CartesianGrid stroke="rgba(214,203,185,0.06)" vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fill: '#726C62', fontSize: 10.5 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fill: '#726C62', fontSize: 10.5 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#1E1E1B',
                    border: '1px solid rgba(214,203,185,0.18)',
                    borderRadius: '12px',
                    fontSize: '12px',
                    color: '#F0EBE3',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="maxWeightKg"
                  name="Max weight (kg)"
                  stroke="#D6CBB9"
                  fill="rgba(214,203,185,0.14)"
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>
      )}

      {/* Personal Records */}
      {prs.length > 0 && (
        <Card>
          <CardHeader
            eyebrow="Milestones"
            title="Personal records"
            action={<Trophy className="w-4 h-4 text-accent-beige" />}
          />
          <div className="divide-y divide-border-subtle">
            {prs.map((pr) => (
              <div
                key={pr.exerciseName}
                className="py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs"
              >
                <span className="text-text-primary font-medium">
                  {pr.exerciseName}
                </span>
                <span className="font-mono text-accent-beige tabular-nums">
                  {pr.type === 'reps'
                    ? `${pr.maxWeightKg > 0 ? `${pr.maxWeightKg} kg max · ` : ''}${pr.maxReps} reps`
                    : pr.type === 'time'
                      ? `${pr.bestDurationSeconds}s best`
                      : `${pr.bestDistanceKm} km best`}
                </span>
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}
