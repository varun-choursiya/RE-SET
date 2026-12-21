import {
  Area,
  AreaChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Card, CardHeader } from '@/components/ui/Card';
import type { RangeInsightPoint } from '@/lib/calculations';

interface WaterTrendChartProps {
  data: RangeInsightPoint[];
  goalLiters: number;
}

export function WaterTrendChart({ data, goalLiters }: WaterTrendChartProps) {
  return (
    <Card>
      <CardHeader
        eyebrow="Hydration"
        title="Water intake trends"
        subtitle={`Daily liters relative to your ${goalLiters.toFixed(1)} L target.`}
      />
      <div className="h-[240px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
            <defs>
              <linearGradient id="waterGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#7D9199" stopOpacity={0.35} />
                <stop offset="95%" stopColor="#7D9199" stopOpacity={0} />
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
              tick={{ fill: '#726C62', fontSize: 10.5 }}
              axisLine={false}
              tickLine={false}
              tickFormatter={(v: number) => `${Math.round(v * 10) / 10}L`}
            />
            <ReferenceLine
              y={goalLiters}
              stroke="rgba(214,203,185,0.4)"
              strokeDasharray="4 4"
            />
            <Tooltip
              contentStyle={{
                backgroundColor: '#1E1E1B',
                border: '1px solid rgba(214,203,185,0.18)',
                borderRadius: '12px',
                fontSize: '12px',
                color: '#F0EBE3',
              }}
              formatter={(value: number) => [`${value} L`, 'Water intake']}
            />
            <Area
              type="monotone"
              dataKey="waterLiters"
              stroke="#7D9199"
              strokeWidth={2}
              fill="url(#waterGrad)"
              activeDot={{ r: 4, fill: '#bdd0d6', stroke: '#0F0F0E', strokeWidth: 2 }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </Card>
  );
}
