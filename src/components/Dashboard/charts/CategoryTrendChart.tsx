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
import { formatCompactRupees, formatRupees } from '../../../utils/format';
import {
  AXIS_COLOR,
  GRID_COLOR,
  TOOLTIP_ITEM_STYLE,
  TOOLTIP_LABEL_STYLE,
  TOOLTIP_STYLE,
  seriesColor,
} from './chartTheme';

interface CategoryTrendChartProps {
  data: Record<string, number | string | null>[];
  keys: string[];
}

// One line per category, so a rising category stands out across cycles.
export function CategoryTrendChart({ data, keys }: CategoryTrendChartProps) {
  return (
    <ResponsiveContainer width="100%" height={300}>
      <LineChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
        <CartesianGrid stroke={GRID_COLOR} strokeDasharray="3 3" vertical={false} />
        <XAxis dataKey="label" stroke={AXIS_COLOR} tickLine={false} fontSize={12} />
        <YAxis stroke={AXIS_COLOR} tickLine={false} axisLine={false} fontSize={12} tickFormatter={(value) => formatCompactRupees(Number(value))} width={56} />
        <Tooltip
          formatter={(value) => formatRupees(Number(value))}
          contentStyle={TOOLTIP_STYLE}
          labelStyle={TOOLTIP_LABEL_STYLE}
          itemStyle={TOOLTIP_ITEM_STYLE}
        />
        <Legend />
        {keys.map((key, index) => (
          <Line key={key} type="monotone" dataKey={key} stroke={seriesColor(index)} strokeWidth={2} dot={false} isAnimationActive={false} />
        ))}
      </LineChart>
    </ResponsiveContainer>
  );
}
