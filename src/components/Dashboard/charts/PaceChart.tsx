'use client';

import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { PacePoint } from '../../../utils/trends';
import { formatCompactRupees, formatRupees } from '../../../utils/format';
import {
  AXIS_COLOR,
  GRID_COLOR,
  TOOLTIP_ITEM_STYLE,
  TOOLTIP_LABEL_STYLE,
  TOOLTIP_STYLE,
  seriesColor,
} from './chartTheme';

interface PaceChartProps {
  points: PacePoint[];
}

// Running spend this cycle against the cycle before it, day by day.
export function PaceChart({ points }: PaceChartProps) {
  return (
    <ResponsiveContainer width="100%" height={260}>
      <LineChart data={points} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
        <CartesianGrid stroke={GRID_COLOR} strokeDasharray="3 3" vertical={false} />
        <XAxis dataKey="day" stroke={AXIS_COLOR} tickLine={false} fontSize={12} />
        <YAxis stroke={AXIS_COLOR} tickLine={false} axisLine={false} fontSize={12} tickFormatter={(value) => formatCompactRupees(Number(value))} width={56} />
        <Tooltip
          formatter={(value) => formatRupees(Number(value))}
          labelFormatter={(label) => `Day ${label}`}
          contentStyle={TOOLTIP_STYLE}
          labelStyle={TOOLTIP_LABEL_STYLE}
          itemStyle={TOOLTIP_ITEM_STYLE}
        />
        <Legend />
        <Line type="monotone" dataKey="previous" name="Previous cycle" stroke={AXIS_COLOR} strokeWidth={2} strokeDasharray="5 5" dot={false} connectNulls isAnimationActive={false} />
        <Line type="monotone" dataKey="current" name="This cycle" stroke={seriesColor(0)} strokeWidth={3} dot={false} isAnimationActive={false} />
      </LineChart>
    </ResponsiveContainer>
  );
}
