'use client';

import {
  Bar,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { formatCompactRupees, formatRupees } from '../../../utils/format';
import {
  AXIS_COLOR,
  GRID_COLOR,
  TOOLTIP_ITEM_STYLE,
  TOOLTIP_LABEL_STYLE,
  TOOLTIP_STYLE,
  seriesColor,
} from './chartTheme';

interface SpendIncomeChartProps {
  data: Record<string, number | string | null>[];
  bucketKeys: string[];
}

// Stacked bars show where the money went in each cycle; the line shows income.
export function SpendIncomeChart({ data, bucketKeys }: SpendIncomeChartProps) {
  return (
    <ResponsiveContainer width="100%" height={320}>
      <ComposedChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
        <CartesianGrid stroke={GRID_COLOR} strokeDasharray="3 3" vertical={false} />
        <XAxis dataKey="label" stroke={AXIS_COLOR} tickLine={false} fontSize={12} />
        <YAxis stroke={AXIS_COLOR} tickLine={false} axisLine={false} fontSize={12} tickFormatter={(value) => formatCompactRupees(Number(value))} width={56} />
        <Tooltip
          formatter={(value) => formatRupees(Number(value))}
          contentStyle={TOOLTIP_STYLE}
          labelStyle={TOOLTIP_LABEL_STYLE}
          itemStyle={TOOLTIP_ITEM_STYLE}
          cursor={{ fill: 'var(--color-background-hover)', opacity: 0.4 }}
        />
        <Legend />
        {bucketKeys.map((key, index) => (
          <Bar key={key} dataKey={key} stackId="outflow" fill={seriesColor(index)} isAnimationActive={false} />
        ))}
        <Line type="monotone" dataKey="income" name="Income" isAnimationActive={false} stroke={seriesColor(bucketKeys.length)} strokeWidth={2} dot={false} />
      </ComposedChart>
    </ResponsiveContainer>
  );
}
