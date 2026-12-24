'use client';

import React from 'react';
import { Badge } from '@astryxdesign/core/Badge';
import { Grid } from '@astryxdesign/core/Grid';
import { HStack } from '@astryxdesign/core/HStack';
import { Text } from '@astryxdesign/core/Text';
import { VStack } from '@astryxdesign/core/VStack';
import type { TransactionData } from '../../types/transaction';
import type { CycleBounds } from '../../utils/cycleAnalysis';
import { sumSpend } from '../../utils/analytics';
import { formatRupees } from '../../utils/format';
import { buildPace, spendByBucket, spendByCategory, spendByPayment, spendByWeekday } from '../../utils/trends';
import { ChartCard } from './charts/ChartCard';
import { DonutChart } from './charts/DonutChart';
import { PaceChart } from './charts/PaceChart';
import { WeekdayChart } from './charts/WeekdayChart';
import { BudgetCheckCard } from './BudgetCheckCard';
import { CycleChangesCard } from './CycleChangesCard';

interface OverviewInsightsProps {
  transactions: TransactionData[];
  allTransactions: TransactionData[];
  baseIncome: number;
  cycleStart: Date | null;
  previousTransactions: TransactionData[];
  currentCycle: CycleBounds | null;
  previousCycle: CycleBounds | null;
  now: Date;
}

// Charts shown under the summary cards: pace and projection for one cycle, plus spend breakdowns.
export function OverviewInsights({
  transactions,
  allTransactions,
  baseIncome,
  cycleStart,
  previousTransactions,
  currentCycle,
  previousCycle,
  now,
}: OverviewInsightsProps) {
  const pace = React.useMemo(
    () =>
      currentCycle && previousCycle
        ? buildPace(transactions, previousTransactions, currentCycle, previousCycle, now)
        : null,
    [transactions, previousTransactions, currentCycle, previousCycle, now]
  );
  const byCategory = React.useMemo(() => spendByCategory(transactions), [transactions]);
  const byBucket = React.useMemo(() => spendByBucket(transactions), [transactions]);
  const byPayment = React.useMemo(() => spendByPayment(transactions), [transactions]);
  const byWeekday = React.useMemo(() => spendByWeekday(transactions), [transactions]);

  const previousSpend = previousTransactions.length > 0 ? sumSpend(previousTransactions) : null;

  return (
    <VStack gap={4}>
      {pace ? (
        <ChartCard
          title="Spending pace"
          description="Running spend, day by day, against the cycle before it. Savings and investments are left out."
        >
          <HStack gap={3} wrap="wrap" align="center">
            <Text>
              Spent <Text weight="bold">{formatRupees(pace.spentSoFar)}</Text> in {pace.daysElapsed} of {pace.cycleDays} days.
            </Text>
            {pace.isFinished ? (
              <Badge label="Cycle finished" variant="neutral" />
            ) : pace.daysElapsed > 0 ? (
              <Badge
                label={`At today's daily rate: ${formatRupees(pace.projectedTotal)}`}
                variant={previousSpend !== null && pace.projectedTotal > previousSpend ? 'warning' : 'success'}
              />
            ) : null}
            {previousSpend !== null ? (
              <Text type="supporting" color="secondary">
                Last cycle: {formatRupees(previousSpend)}
              </Text>
            ) : null}
          </HStack>
          <PaceChart points={pace.points} />
        </ChartCard>
      ) : null}

      <Grid columns={{ minWidth: 300, repeat: 'fit' }} gap={4}>
        <ChartCard title="By category" description="Where spending went, without savings and investments.">
          <DonutChart data={byCategory} />
        </ChartCard>
        <ChartCard title="By bucket" description="Needs, wants and the rest, without savings and investments.">
          <DonutChart data={byBucket} />
        </ChartCard>
        <ChartCard title="By payment mode" description="Spend per mode, after splits.">
          <DonutChart data={byPayment} />
        </ChartCard>
        <ChartCard title="By weekday" description="Which days cost the most.">
          <WeekdayChart data={byWeekday} />
        </ChartCard>
      </Grid>

      <Grid columns={{ minWidth: 420, repeat: 'fit' }} gap={4}>
        {cycleStart ? <CycleChangesCard transactions={allTransactions} cycleStart={cycleStart} asOf={now} /> : null}
        <BudgetCheckCard
          transactions={transactions}
          baseIncome={baseIncome}
          isCycleRunning={pace !== null && !pace.isFinished}
        />
      </Grid>
    </VStack>
  );
}
