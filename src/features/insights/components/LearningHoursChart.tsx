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

interface LearningHoursChartProps {
  data: RangeInsightPoint[];
}

export function LearningHoursChart({ data }: LearningHoursChartProps) {
  return (
    <Card>
      <CardHeader
        eyebrow="Growth"
        title="Learning hours"
        subtitle="Focused study hours logged across all five tracks."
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
              tickFormatter={(v) => `${v}h`}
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
              formatter={(value: number) => [`${value} h`, 'Study time']}
            />
            <Bar
              dataKey="learningHours"
              fill="#D6CBB9"
              radius={[6, 6, 0, 0]}
              maxBarSize={28}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </Card>
  );
}
