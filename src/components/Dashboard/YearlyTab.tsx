'use client';

import React from 'react';
import type { ReactNode } from 'react';
import { Badge } from '@astryxdesign/core/Badge';
import { Card } from '@astryxdesign/core/Card';
import { EmptyState } from '@astryxdesign/core/EmptyState';
import { Grid } from '@astryxdesign/core/Grid';
import { Heading } from '@astryxdesign/core/Heading';
import { HStack } from '@astryxdesign/core/HStack';
import { ProgressBar } from '@astryxdesign/core/ProgressBar';
import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl';
import { Selector } from '@astryxdesign/core/Selector';
import { Table, pixel, proportional } from '@astryxdesign/core/Table';
import { Text } from '@astryxdesign/core/Text';
import { VStack } from '@astryxdesign/core/VStack';
import type { TransactionData } from '../../types/transaction';
import { BUDGET_TARGETS } from '../../utils/budgetAdvice';
import { applyFilters, EMPTY_FILTERS } from '../../utils/filters';
import type { TransactionFilters } from '../../utils/filters';
import { formatChange, formatPercent, formatRupees } from '../../utils/format';
import {
  currentYearStartYear,
  filterByPeriod,
  formatRangeLabel,
  formatYearLabel,
  getYearCycles,
} from '../../utils/periods';
import type { YearKind } from '../../utils/periods';
import {
  buildBucketChartData,
  buildCategoryRows,
  buildCategoryTrend,
  compareYears,
  getBucketKeys,
  summarizeCycles,
  summarizeYear,
} from '../../utils/yearly';
import type { CategoryRow, CycleSummary, YearSummary } from '../../utils/yearly';
import { CategoryTrendChart } from './charts/CategoryTrendChart';
import { ChartCard } from './charts/ChartCard';
import { SpendIncomeChart } from './charts/SpendIncomeChart';
import { KpiTile } from './KpiTile';
import { parseTransactionDate } from '../../utils/dates';

interface YearlyTabProps {
  transactions: TransactionData[];
  filters: TransactionFilters;
  yearKind: YearKind;
  yearStart: number | null;
  now: Date;
  filterBar: ReactNode;
  onYearKindChange: (kind: YearKind) => void;
  onYearStartChange: (startYear: number | null) => void;
}

type CycleRow = {
  id: string;
  label: string;
  income: number;
  spend: number;
  invested: number;
  savings: number;
  saved: number;
  savingsRate: number;
  hasData: boolean;
};

type CategoryTableRow = {
  id: string;
  category: string;
  amount: number;
  share: number;
  perCycle: number;
  changePercent: number | null;
};

// Builds the summary of one year, using the spend filters for the breakdowns only.
function buildYearSummary(
  kind: YearKind,
  startYear: number,
  transactions: TransactionData[],
  filters: TransactionFilters,
  now: Date,
  maxCycles: number = 12
): YearSummary {
  const cycles = getYearCycles(kind, startYear).slice(0, maxCycles);
  const periodRows = filterByPeriod(transactions, { start: cycles[0].start, end: cycles[cycles.length - 1].end });
  const filtered = applyFilters(periodRows, { ...EMPTY_FILTERS, ...filters, type: 'all', search: '', minAmount: null, maxAmount: null });
  return summarizeYear(summarizeCycles(cycles, periodRows, filtered, now));
}

// Picks a badge for a change where a lower value is the good outcome.
function lowerIsBetterBadge(change: number | null): { label: string; variant: 'success' | 'error' | 'neutral' } | undefined {
  if (change === null) return undefined;
  return { label: `${formatChange(change)} vs last year`, variant: change > 0 ? 'error' : 'success' };
}

// Short description of a cycle for the best and heaviest tiles.
function describeCycle(cycle: CycleSummary | null, mode: 'rate' | 'spend'): string {
  if (!cycle) return '-';
  return mode === 'rate' ? `${cycle.label} · ${formatPercent(cycle.savingsRate)}` : `${cycle.label} · ${formatRupees(cycle.spend)}`;
}

const cycleColumns = [
  { key: 'label', header: 'Cycle', width: pixel(100), renderCell: (row: CycleRow) => <Text weight="semibold">{row.label}</Text> },
  { key: 'income', header: 'Income', align: 'end' as const, renderCell: (row: CycleRow) => <Text hasTabularNumbers>{row.hasData || row.income > 0 ? formatRupees(row.income) : '-'}</Text> },
  { key: 'spend', header: 'Spent', align: 'end' as const, renderCell: (row: CycleRow) => <Text hasTabularNumbers>{row.hasData ? formatRupees(row.spend) : '-'}</Text> },
  { key: 'invested', header: 'Invested', align: 'end' as const, renderCell: (row: CycleRow) => <Text hasTabularNumbers>{row.hasData ? formatRupees(row.invested) : '-'}</Text> },
  { key: 'savings', header: 'FDs', align: 'end' as const, renderCell: (row: CycleRow) => <Text hasTabularNumbers>{row.hasData ? formatRupees(row.savings) : '-'}</Text> },
  { key: 'saved', header: 'Saved in total', align: 'end' as const, renderCell: (row: CycleRow) => <Text hasTabularNumbers>{row.hasData ? formatRupees(row.saved) : '-'}</Text> },
  {
    key: 'savingsRate',
    header: 'Savings rate',
    align: 'end' as const,
    renderCell: (row: CycleRow) =>
      row.hasData ? <Badge label={formatPercent(row.savingsRate)} variant={row.savingsRate >= 20 ? 'success' : row.savingsRate >= 0 ? 'warning' : 'error'} /> : <Text color="secondary">-</Text>,
  },
];

const categoryColumns = [
  { key: 'category', header: 'Category', width: proportional(2), renderCell: (row: CategoryTableRow) => <Text weight="semibold">{row.category || 'Other'}</Text> },
  { key: 'amount', header: 'Total', align: 'end' as const, renderCell: (row: CategoryTableRow) => <Text hasTabularNumbers>{formatRupees(row.amount)}</Text> },
  { key: 'share', header: 'Share', align: 'end' as const, renderCell: (row: CategoryTableRow) => <Text hasTabularNumbers>{formatPercent(row.share)}</Text> },
  { key: 'perCycle', header: 'Per cycle', align: 'end' as const, renderCell: (row: CategoryTableRow) => <Text hasTabularNumbers>{formatRupees(row.perCycle)}</Text> },
  {
    key: 'changePercent',
    header: 'vs last year',
    align: 'end' as const,
    renderCell: (row: CategoryTableRow) =>
      row.changePercent === null ? (
        <Text color="secondary">-</Text>
      ) : (
        <Badge label={formatChange(row.changePercent)} variant={row.changePercent > 0 ? 'error' : 'success'} />
      ),
  },
];

// The year view: totals, per-cycle charts, category breakdown and the 50/30/20 check.
export function YearlyTab({
  transactions,
  filters,
  yearKind,
  yearStart,
  now,
  filterBar,
  onYearKindChange,
  onYearStartChange,
}: YearlyTabProps) {
  const currentStart = currentYearStartYear(yearKind, now);
  const selectedStart = yearStart ?? currentStart;
  const hasSpendFilters = filters.categories.length + filters.payments.length + filters.buckets.length > 0;

  const yearOptions = React.useMemo(() => {
    let firstStart = currentStart;
    transactions.forEach((transaction) => {
      const rowStart = currentYearStartYear(yearKind, parseTransactionDate(transaction.Date));
      if (rowStart < firstStart) {
        firstStart = rowStart;
      }
    });

    const options: { value: string; label: string }[] = [];
    for (let year = currentStart; year >= firstStart; year -= 1) {
      options.push({ value: `${year}`, label: formatYearLabel(yearKind, year) });
    }
    return options;
  }, [transactions, yearKind, currentStart]);

  const year = React.useMemo(
    () => buildYearSummary(yearKind, selectedStart, transactions, filters, now),
    [yearKind, selectedStart, transactions, filters, now]
  );
  const startedCycleCount = Math.max(year.cycles.filter((cycle) => cycle.hasStarted).length, 1);
  const isPartialYear = startedCycleCount < 12;
  const previousYear = React.useMemo(
    () => buildYearSummary(yearKind, selectedStart - 1, transactions, filters, now, startedCycleCount),
    [yearKind, selectedStart, transactions, filters, now, startedCycleCount]
  );

  const comparison = compareYears(year, previousYear);
  const bucketKeys = React.useMemo(() => getBucketKeys(year), [year]);
  const bucketChartData = React.useMemo(() => buildBucketChartData(year, bucketKeys), [year, bucketKeys]);
  const categoryTrend = React.useMemo(() => buildCategoryTrend(year, 5), [year]);
  const categoryRows: CategoryTableRow[] = React.useMemo(
    () =>
      buildCategoryRows(year, previousYear.transactionCount > 0 ? previousYear : null).map(
        (row: CategoryRow) => ({
          id: row.category || 'other',
          category: row.category,
          amount: row.amount,
          share: row.share,
          perCycle: row.perCycle,
          changePercent: row.changePercent,
        })
      ),
    [year, previousYear]
  );
  const cycleRows: CycleRow[] = year.cycles.map((cycle) => ({
    id: cycle.id,
    label: cycle.label,
    income: cycle.income,
    spend: cycle.spend,
    invested: cycle.invested,
    savings: cycle.savings,
    saved: cycle.saved,
    savingsRate: cycle.savingsRate,
    hasData: cycle.hasData,
  }));

  const needsShare = year.income > 0 ? (year.needs / year.income) * 100 : 0;
  const wantsShare = year.income > 0 ? ((year.spend - year.needs) / year.income) * 100 : 0;
  const tripsTotal = year.bucketTotals['Trips'] || 0;
  const rangeLabel = formatRangeLabel(year.cycles[0].start, year.cycles[year.cycles.length - 1].end);

  return (
    <VStack gap={4}>
      <Card>
        <HStack gap={3} wrap="wrap" align="end" justify="between">
          <HStack gap={3} wrap="wrap" align="end">
            <SegmentedControl
              label="Year type"
              value={yearKind}
              onChange={(value) => {
                onYearKindChange(value as YearKind);
                onYearStartChange(null);
              }}
            >
              <SegmentedControlItem value="fy" label="Financial year" />
              <SegmentedControlItem value="calendar" label="Calendar year" />
            </SegmentedControl>
            <Selector
              label="Year"
              width={200}
              value={`${selectedStart}`}
              options={yearOptions}
              onChange={(value) => value && onYearStartChange(Number(value) === currentStart ? null : Number(value))}
            />
          </HStack>
          <Text type="supporting" color="secondary">
            {rangeLabel} · 12 cycles from the 15th
            {isPartialYear ? ` · compared with the same ${startedCycleCount} cycles last year` : ''}
          </Text>
        </HStack>
      </Card>

      {filterBar}

      {year.transactionCount === 0 ? (
        <Card>
          <EmptyState title="No transactions in this year" description="Pick another year or add a transaction." />
        </Card>
      ) : (
        <VStack gap={4}>
          <Grid columns={{ minWidth: 300, repeat: 'fit' }} gap={3}>
            <KpiTile label="Income" value={formatRupees(year.income)} hint="Salary plus income entries" badge={comparison.incomeChange === null ? undefined : { label: `${formatChange(comparison.incomeChange)} vs last year`, variant: 'neutral' }} />
            <KpiTile label="Spent" value={formatRupees(year.spend)} hint="Without savings and investments" badge={lowerIsBetterBadge(comparison.spendChange)} />
            <KpiTile label="Invested" value={formatRupees(year.invested)} badge={comparison.investedChange === null ? undefined : { label: `${formatChange(comparison.investedChange)} vs last year`, variant: 'neutral' }} />
            <KpiTile
              label="Savings rate"
              value={formatPercent(year.savingsRate, 1)}
              hint="Income not spent: FDs, investments and what is left"
              badge={
                comparison.savingsRateDelta === null
                  ? undefined
                  : { label: `${comparison.savingsRateDelta >= 0 ? '+' : ''}${comparison.savingsRateDelta.toFixed(1)} pts`, variant: comparison.savingsRateDelta >= 0 ? 'success' : 'error' }
              }
            />
            <KpiTile label="Saved in FDs" value={formatRupees(year.savings)} hint="Savings bucket" />
            <KpiTile label="Average cycle spend" value={formatRupees(year.averageCycleSpend)} hint="Finished cycles with data" />
            <KpiTile label="Best cycle" value={describeCycle(year.bestCycle, 'rate')} hint="Highest savings rate" />
            <KpiTile label="Heaviest cycle" value={describeCycle(year.heaviestCycle, 'spend')} hint="Highest spend" />
            <KpiTile label="Trips" value={formatRupees(tripsTotal)} hint="Spent in the Trips bucket" />
          </Grid>

          {hasSpendFilters ? (
            <Text type="supporting" color="secondary">
              Charts and the category table follow your filters. Income, savings and the cycle table always cover everything.
            </Text>
          ) : null}

          <ChartCard title="Where the money went" description="Each bar is one cycle, split by bucket. The line is income.">
            <SpendIncomeChart data={bucketChartData} bucketKeys={bucketKeys} />
          </ChartCard>

          <Grid columns={{ minWidth: 440, repeat: 'fit' }} gap={4}>
            <ChartCard title="Biggest categories" description="Top five categories across the cycles.">
              <CategoryTrendChart data={categoryTrend.data} keys={categoryTrend.keys} />
            </ChartCard>

            <Card>
              <VStack gap={3}>
                <VStack gap={0.5}>
                  <Heading level={3}>Budget check</Heading>
                  <Text type="supporting" color="secondary">
                    Share of income going to needs, wants (everything else spent) and savings plus investments.
                  </Text>
                </VStack>
                {hasSpendFilters ? (
                  <Text color="secondary">Clear the filters to see this check.</Text>
                ) : (
                  <VStack gap={4}>
                    <ProgressBar label="Needs" hasValueLabel value={Math.min(needsShare, 100)} variant={needsShare > BUDGET_TARGETS.needs ? 'warning' : 'success'} marks={[{ value: BUDGET_TARGETS.needs, label: `Target ${BUDGET_TARGETS.needs}%` }]} formatValueLabel={(value) => `Needs ${value.toFixed(0)}%`} />
                    <ProgressBar label="Wants" hasValueLabel value={Math.min(wantsShare, 100)} variant={wantsShare > BUDGET_TARGETS.wants ? 'warning' : 'success'} marks={[{ value: BUDGET_TARGETS.wants, label: `Target ${BUDGET_TARGETS.wants}%` }]} formatValueLabel={(value) => `Wants ${value.toFixed(0)}%`} />
                    <ProgressBar label="Saved and invested" hasValueLabel value={Math.max(Math.min(year.savingsRate, 100), 0)} variant={year.savingsRate >= BUDGET_TARGETS.saved ? 'success' : 'warning'} marks={[{ value: BUDGET_TARGETS.saved, label: `Target ${BUDGET_TARGETS.saved}%` }]} formatValueLabel={(value) => `Saved ${value.toFixed(0)}%`} />
                  </VStack>
                )}
              </VStack>
            </Card>
          </Grid>

          <Card>
            <VStack gap={3}>
              <Heading level={3}>Category breakdown</Heading>
              <Table data={categoryRows} columns={categoryColumns} idKey="id" density="compact" hasHover />
            </VStack>
          </Card>

          <Card>
            <VStack gap={3}>
              <Heading level={3}>Cycle by cycle</Heading>
              <Table data={cycleRows} columns={cycleColumns} idKey="id" density="compact" hasHover />
            </VStack>
          </Card>
        </VStack>
      )}
    </VStack>
  );
}
