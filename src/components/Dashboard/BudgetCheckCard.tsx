'use client';

import React from 'react';
import { Badge } from '@astryxdesign/core/Badge';
import { Card } from '@astryxdesign/core/Card';
import { Divider } from '@astryxdesign/core/Divider';
import { Heading } from '@astryxdesign/core/Heading';
import { HStack } from '@astryxdesign/core/HStack';
import { ProgressBar } from '@astryxdesign/core/ProgressBar';
import { Text } from '@astryxdesign/core/Text';
import { VStack } from '@astryxdesign/core/VStack';
import type { TransactionData } from '../../types/transaction';
import { BUDGET_TARGETS, buildBudgetCheck } from '../../utils/budgetAdvice';
import type { AdviceLevel } from '../../utils/budgetAdvice';
import { formatPercent, formatRupees } from '../../utils/format';

interface BudgetCheckCardProps {
  transactions: TransactionData[];
  baseIncome: number;
  isCycleRunning: boolean;
}

const LEVEL_BADGE: Record<AdviceLevel, { label: string; variant: 'error' | 'warning' | 'info' }> = {
  error: { label: 'Act now', variant: 'error' },
  warning: { label: 'Watch', variant: 'warning' },
  info: { label: 'Note', variant: 'info' },
};

// The period's income split into needs, wants and saved (FDs, investments, leftover), with up to three warnings.
export function BudgetCheckCard({ transactions, baseIncome, isCycleRunning }: BudgetCheckCardProps) {
  const check = React.useMemo(() => buildBudgetCheck(transactions, baseIncome), [transactions, baseIncome]);

  return (
    <Card>
      <VStack gap={3}>
        <VStack gap={0.5}>
          <Heading level={3}>Budget check</Heading>
          <Text type="supporting" color="secondary">
            Income split: {BUDGET_TARGETS.saved}% saved or invested, {BUDGET_TARGETS.needs}% needs, {BUDGET_TARGETS.wants}% wants.
          </Text>
        </VStack>

        <VStack gap={4}>
          <VStack gap={2}>
            <ProgressBar
              label="Saved and invested"
              hasValueLabel
              value={Math.max(Math.min(check.savedPercent, 100), 0)}
              variant={check.savedPercent >= BUDGET_TARGETS.saved ? 'success' : 'warning'}
              marks={[{ value: BUDGET_TARGETS.saved, label: `Target ${BUDGET_TARGETS.saved}%` }]}
              formatValueLabel={(value) => `Saved ${value.toFixed(0)}%`}
            />
            <HStack gap={2} wrap="wrap">
              <Badge label={`FDs ${formatRupees(check.fdAmount)} · ${formatPercent(check.fdPercent)}`} variant="green" />
              <Badge label={`Invested ${formatRupees(check.investedAmount)} · ${formatPercent(check.investedPercent)}`} variant="blue" />
              <Badge
                label={`Left over ${formatRupees(check.leftoverAmount)} · ${formatPercent(check.leftoverPercent)}`}
                variant={check.leftoverAmount < 0 ? 'error' : 'neutral'}
              />
            </HStack>
            {isCycleRunning ? (
              <Text type="supporting" color="secondary">
                The cycle is still running, so left over includes money you have not spent yet and will shrink.
              </Text>
            ) : null}
          </VStack>

          <ProgressBar
            label="Needs"
            hasValueLabel
            value={Math.min(check.needsPercent, 100)}
            variant={check.needsPercent > BUDGET_TARGETS.needs ? 'warning' : 'success'}
            marks={[{ value: BUDGET_TARGETS.needs, label: `Target ${BUDGET_TARGETS.needs}%` }]}
            formatValueLabel={(value) => `Needs ${value.toFixed(0)}%`}
          />
          <ProgressBar
            label="Wants"
            hasValueLabel
            value={Math.min(check.wantsPercent, 100)}
            variant={check.wantsPercent > BUDGET_TARGETS.wants ? 'warning' : 'success'}
            marks={[{ value: BUDGET_TARGETS.wants, label: `Target ${BUDGET_TARGETS.wants}%` }]}
            formatValueLabel={(value) => `Wants ${value.toFixed(0)}%`}
          />
        </VStack>

        <Text type="supporting" color="secondary">
          Wants include Parents Fund, Trips and untagged spending. Amounts are after any split.
        </Text>

        <Divider />

        {check.advice.length === 0 ? (
          <Text color="secondary">No warnings for this period.</Text>
        ) : (
          <VStack gap={2}>
            {check.advice.map((item) => (
              <HStack key={item.title} gap={2} align="start">
                <Badge label={LEVEL_BADGE[item.level].label} variant={LEVEL_BADGE[item.level].variant} />
                <VStack gap={0}>
                  <Text weight="semibold">{item.title}</Text>
                  <Text type="supporting" color="secondary">
                    {item.message}
                  </Text>
                </VStack>
              </HStack>
            ))}
          </VStack>
        )}
      </VStack>
    </Card>
  );
}
