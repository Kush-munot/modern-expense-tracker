'use client';

import React from 'react';
import { Badge } from '@astryxdesign/core/Badge';
import { Card } from '@astryxdesign/core/Card';
import { Divider } from '@astryxdesign/core/Divider';
import { Heading } from '@astryxdesign/core/Heading';
import { HStack } from '@astryxdesign/core/HStack';
import { Text } from '@astryxdesign/core/Text';
import { VStack } from '@astryxdesign/core/VStack';
import type { TransactionData } from '../../types/transaction';
import { isSavedOutflow } from '../../utils/analytics';
import { analyzeCycleChanges } from '../../utils/cycleAnalysis';
import type { CategoryDelta } from '../../utils/cycleAnalysis';
import { formatRupees } from '../../utils/format';

interface CycleChangesCardProps {
  transactions: TransactionData[];
  cycleStart: Date;
  asOf: Date;
}

interface DeltaListProps {
  title: string;
  items: CategoryDelta[];
  emptyText: string;
  sign: '+' | '-';
}

// A short list of categories with the size of their change.
function DeltaList({ title, items, emptyText, sign }: DeltaListProps) {
  return (
    <VStack gap={1.5}>
      <Text type="label" color="secondary">
        {title}
      </Text>
      {items.length === 0 ? (
        <Text type="supporting" color="secondary">
          {emptyText}
        </Text>
      ) : (
        items.map((item) => (
          <HStack key={item.category} justify="between" gap={2}>
            <Text maxLines={1}>{item.category || 'Other'}</Text>
            <Text weight="semibold" hasTabularNumbers>
              {sign}
              {formatRupees(Math.abs(item.delta))}
            </Text>
          </HStack>
        ))
      )}
    </VStack>
  );
}

// Which categories moved the most compared with the previous cycle. Savings and investments are left out.
export function CycleChangesCard({ transactions, cycleStart, asOf }: CycleChangesCardProps) {
  const analysis = React.useMemo(
    () => analyzeCycleChanges(transactions.filter((transaction) => !isSavedOutflow(transaction)), cycleStart, asOf),
    [transactions, cycleStart, asOf]
  );

  const hasData = analysis.currentTransactions.length > 0 || analysis.previousTransactions.length > 0;
  const difference = analysis.currentTotal - analysis.previousTotal;
  const comparisonText =
    analysis.comparedDays === null
      ? 'Compared with the cycle before it.'
      : `Day ${analysis.comparedDays} of this cycle against the same ${analysis.comparedDays} days of the last one.`;

  return (
    <Card>
      <VStack gap={3}>
        <VStack gap={0.5}>
          <Heading level={3}>What changed</Heading>
          <Text type="supporting" color="secondary">
            {comparisonText}
          </Text>
        </VStack>

        {!hasData ? (
          <Text color="secondary">Not enough data yet to compare.</Text>
        ) : (
          <VStack gap={3}>
            <HStack gap={2} align="center" wrap="wrap">
              <Text hasTabularNumbers>
                Spent <Text weight="bold">{formatRupees(analysis.currentTotal)}</Text> against {formatRupees(analysis.previousTotal)}
              </Text>
              <Badge
                label={`${difference >= 0 ? '+' : '-'}${formatRupees(Math.abs(difference))}`}
                variant={difference > 0 ? 'warning' : 'success'}
              />
            </HStack>
            <Divider />
            <DeltaList title="Up the most" items={analysis.topIncreases} emptyText="Nothing went up." sign="+" />
            <DeltaList title="Down the most" items={analysis.topDecreases} emptyText="Nothing went down." sign="-" />
          </VStack>
        )}
      </VStack>
    </Card>
  );
}
