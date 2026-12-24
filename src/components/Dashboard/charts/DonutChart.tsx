'use client';

import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import { HStack } from '@astryxdesign/core/HStack';
import { Text } from '@astryxdesign/core/Text';
import { VStack } from '@astryxdesign/core/VStack';
import type { NamedAmount } from '../../../utils/trends';
import { formatPercent, formatRupees } from '../../../utils/format';
import { TOOLTIP_ITEM_STYLE, TOOLTIP_LABEL_STYLE, TOOLTIP_STYLE, seriesColor } from './chartTheme';

interface DonutChartProps {
  data: NamedAmount[];
}

// A donut with a short legend listing each slice, its amount and its share.
export function DonutChart({ data }: DonutChartProps) {
  const total = data.reduce((sum, slice) => sum + slice.value, 0);

  if (total === 0) {
    return <Text color="secondary">No spending in this period.</Text>;
  }

  return (
    <VStack gap={3}>
      <ResponsiveContainer width="100%" height={200}>
        <PieChart>
          <Pie data={data} dataKey="value" nameKey="name" innerRadius={55} outerRadius={85} paddingAngle={2} stroke="none" isAnimationActive={false}>
            {data.map((slice, index) => (
              <Cell key={slice.name} fill={seriesColor(index)} />
            ))}
          </Pie>
          <Tooltip
            formatter={(value) => formatRupees(Number(value))}
            contentStyle={TOOLTIP_STYLE}
            labelStyle={TOOLTIP_LABEL_STYLE}
            itemStyle={TOOLTIP_ITEM_STYLE}
          />
        </PieChart>
      </ResponsiveContainer>
      <VStack gap={1}>
        {data.slice(0, 6).map((slice, index) => (
          <HStack key={slice.name} justify="between" gap={2}>
            <HStack gap={1.5} align="center">
              <svg width="10" height="10" aria-hidden="true">
                <circle cx="5" cy="5" r="5" fill={seriesColor(index)} />
              </svg>
              <Text type="supporting" maxLines={1}>
                {slice.name || 'Other'}
              </Text>
            </HStack>
            <Text type="supporting" color="secondary" hasTabularNumbers>
              {formatRupees(slice.value)} · {formatPercent((slice.value / total) * 100)}
            </Text>
          </HStack>
        ))}
      </VStack>
    </VStack>
  );
}
