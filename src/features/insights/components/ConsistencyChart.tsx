import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Card, CardHeader } from '@/components/ui/Card';
import type { RangeInsightPoint } from '@/lib/calculations';

interface ConsistencyChartProps {
  data: RangeInsightPoint[];
}

export function ConsistencyChart({ data }: ConsistencyChartProps) {
  return (
    <Card>
      <CardHeader
        eyebrow="Discipline"
        title="Habit consistency"
        subtitle="Percentage of active habits completed per day."
      />
      <div className="h-[240px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
            <defs>
              <linearGradient id="habitGrad" x1="0" y1="0" x2="0" y2="1">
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
              interval={data.length <= 7 ? 0 : 'preserveStartEnd'}
              minTickGap={data.length <= 7 ? 0 : 18}
            />
            <YAxis
              domain={[0, 100]}
              tick={{ fill: '#726C62', fontSize: 11 }}
              axisLine={false}
              tickLine={false}
              tickFormatter={(v) => `${v}%`}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: '#1E1E1B',
                border: '1px solid rgba(214,203,185,0.18)',
                borderRadius: '12px',
                fontSize: '12px',
                color: '#F0EBE3',
              }}
              formatter={(value: number) => [`${value}%`, 'Habits completed']}
            />
            <Area
              type="monotone"
              dataKey="habitRate"
              stroke="#99A784"
              strokeWidth={2}
              fill="url(#habitGrad)"
              activeDot={{ r: 4, fill: '#D6CBB9', stroke: '#0F0F0E', strokeWidth: 2 }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </Card>
  );
}
