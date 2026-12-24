'use client';

import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type { NamedAmount } from '../../../utils/trends';
import { formatCompactRupees, formatRupees } from '../../../utils/format';
import {
  AXIS_COLOR,
  GRID_COLOR,
  TOOLTIP_ITEM_STYLE,
  TOOLTIP_LABEL_STYLE,
  TOOLTIP_STYLE,
  seriesColor,
} from './chartTheme';

interface WeekdayChartProps {
  data: NamedAmount[];
}

// Total spend on each day of the week.
export function WeekdayChart({ data }: WeekdayChartProps) {
  return (
    <ResponsiveContainer width="100%" height={240}>
      <BarChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
        <CartesianGrid stroke={GRID_COLOR} strokeDasharray="3 3" vertical={false} />
        <XAxis dataKey="name" stroke={AXIS_COLOR} tickLine={false} fontSize={12} />
        <YAxis stroke={AXIS_COLOR} tickLine={false} axisLine={false} fontSize={12} tickFormatter={(value) => formatCompactRupees(Number(value))} width={56} />
        <Tooltip
          formatter={(value) => formatRupees(Number(value))}
          contentStyle={TOOLTIP_STYLE}
          labelStyle={TOOLTIP_LABEL_STYLE}
          itemStyle={TOOLTIP_ITEM_STYLE}
          cursor={{ fill: 'var(--color-background-hover)', opacity: 0.4 }}
        />
        <Bar dataKey="value" name="Spend" fill={seriesColor(1)} radius={[4, 4, 0, 0]} isAnimationActive={false} />
      </BarChart>
    </ResponsiveContainer>
  );
}
