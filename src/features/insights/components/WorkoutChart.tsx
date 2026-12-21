import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Card, CardHeader } from '@/components/ui/Card';
import type { RangeInsightPoint } from '@/lib/calculations';

interface WorkoutChartProps {
  data: RangeInsightPoint[];
}

export function WorkoutChart({ data }: WorkoutChartProps) {
  return (
    <Card>
      <CardHeader
        eyebrow="Training"
        title="Workout duration"
        subtitle="Completed movement and strength minutes."
      />
      <div className="h-[240px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
            <CartesianGrid stroke="rgba(214,203,185,0.06)" vertical={false} />
            <XAxis
              dataKey="label"
              tick={{ fill: '#726C62', fontSize: 10.5 }}
              axisLine={false}
              tickLine={false}
              interval={data.length <= 7 ? 0 : 'preserveStartEnd'}
              minTickGap={data.length <= 7 ? 0 : 18}
            />
            <YAxis
              tick={{ fill: '#726C62', fontSize: 11 }}
              axisLine={false}
              tickLine={false}
              tickFormatter={(v) => `${v}m`}
            />
            <Tooltip
              cursor={{ fill: 'rgba(214,203,185,0.04)' }}
              contentStyle={{
                backgroundColor: '#1E1E1B',
                border: '1px solid rgba(214,203,185,0.18)',
                borderRadius: '12px',
                fontSize: '12px',
                color: '#F0EBE3',
              }}
              formatter={(value: number) => [`${value} min`, 'Workout']}
            />
            <Bar
              dataKey="workoutMinutes"
              fill="#B8866B"
              radius={[6, 6, 0, 0]}
              maxBarSize={28}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </Card>
  );
}
