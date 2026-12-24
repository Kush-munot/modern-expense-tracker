'use client';

import React from 'react';
import { Tab, TabList } from '@astryxdesign/core/TabList';
import { VStack } from '@astryxdesign/core/VStack';
import { Heading } from '@astryxdesign/core/Heading';
import { Text } from '@astryxdesign/core/Text';
import AnalyticsSummary from '../Analytics/AnalyticsSummary';
import type { TransactionData } from '../../types/transaction';
import { getCycleBounds } from '../../utils/cycleAnalysis';
import { parseDateKey } from '../../utils/dates';
import { applyFilters, getFilterOptions } from '../../utils/filters';
import type { TransactionFilters } from '../../utils/filters';
import { normalizeTransactions } from '../../utils/normalize';
import {
  baseIncomeForPeriod,
  cycleFromStart,
  elapsedPeriodDays,
  filterByPeriod,
  resolvePeriod,
  shiftCycle,
} from '../../utils/periods';
import type { PeriodId } from '../../utils/periods';
import { DEFAULT_VIEW, searchToView, viewToSearch } from '../../utils/viewState';
import type { TabId, ViewState } from '../../utils/viewState';
import { FilterBar } from './FilterBar';
import { OverviewInsights } from './OverviewInsights';
import { TransactionsTab } from './TransactionsTab';
import { YearlyTab } from './YearlyTab';

interface DashboardProps {
  rawTransactions: unknown;
}

// The tabbed dashboard: overview, transactions and yearly analysis, driven by one shared view state.
export default function Dashboard({ rawTransactions }: DashboardProps) {
  const [view, setView] = React.useState<ViewState>(DEFAULT_VIEW);
  const [isViewLoaded, setIsViewLoaded] = React.useState(false);
  const now = React.useMemo(() => new Date(), []);

  // Read the saved view from the URL once, after the page has loaded.
  React.useEffect(() => {
    setView(searchToView(window.location.search));
    setIsViewLoaded(true);
  }, []);

  // Keep the URL in step with the view so it can be bookmarked or shared.
  React.useEffect(() => {
    if (!isViewLoaded) {
      return;
    }
    window.history.replaceState(null, '', `${window.location.pathname}${viewToSearch(view)}`);
  }, [view, isViewLoaded]);

  const update = React.useCallback((patch: Partial<ViewState>) => {
    setView((previous) => ({ ...previous, ...patch }));
  }, []);

  const transactions: TransactionData[] = React.useMemo(() => normalizeTransactions(rawTransactions), [rawTransactions]);
  const filterOptions = React.useMemo(() => getFilterOptions(transactions), [transactions]);

  const period = React.useMemo(
    () =>
      resolvePeriod(
        view.period,
        now,
        view.customStart && view.customEnd ? { start: view.customStart, end: view.customEnd } : undefined
      ),
    [view.period, view.customStart, view.customEnd, now]
  );
  const periodTransactions = React.useMemo(() => filterByPeriod(transactions, period), [transactions, period]);
  const filteredTransactions = React.useMemo(
    () => applyFilters(periodTransactions, view.filters),
    [periodTransactions, view.filters]
  );

  const baseIncome = React.useMemo(
    () => baseIncomeForPeriod(period, periodTransactions, now),
    [period, periodTransactions, now]
  );
  const periodDays = React.useMemo(
    () => elapsedPeriodDays(period, periodTransactions, now),
    [period, periodTransactions, now]
  );

  // For a single cycle we also need the cycle before it, for the pace chart and the comparison panel.
  const cycleView = React.useMemo(() => {
    if (!period.isSingleCycle) {
      return null;
    }
    const currentCycle = getCycleBounds(parseDateKey(period.start));
    const previousCycle = cycleFromStart(shiftCycle(parseDateKey(currentCycle.start), -1));
    return {
      currentCycle,
      previousCycle,
      previousTransactions: filterByPeriod(transactions, previousCycle),
      comparisonDate: parseDateKey(currentCycle.start),
    };
  }, [period, transactions]);

  return (
    <VStack gap={4} paddingBlock={4}>
      <TabList value={view.tab} onChange={(value) => update({ tab: value as TabId })} hasDivider>
        <Tab value="overview" label="Overview" />
        <Tab value="transactions" label="Transactions" />
        <Tab value="yearly" label="Yearly" />
      </TabList>

      {view.tab === 'overview' ? (
        <VStack gap={4}>
          <FilterBar
            period={view.period}
            customStart={view.customStart}
            customEnd={view.customEnd}
            filters={view.filters}
            options={filterOptions}
            showPeriod
            showSpendFilters={false}
            showAdvanced={false}
            onPeriodChange={(next: PeriodId) => update({ period: next })}
            onCustomRangeChange={(start, end) => update({ customStart: start, customEnd: end })}
            onFiltersChange={(filters: TransactionFilters) => update({ filters })}
          />
          <VStack gap={0.5}>
            <Heading level={2}>{period.label} status</Heading>
            <Text type="supporting" color="secondary">
              Where you stand for the selected period.
            </Text>
          </VStack>
          <AnalyticsSummary transactions={periodTransactions} baseIncome={baseIncome} periodDays={periodDays} />
          <OverviewInsights
            transactions={periodTransactions}
            allTransactions={transactions}
            baseIncome={baseIncome}
            cycleStart={cycleView ? cycleView.comparisonDate : null}
            previousTransactions={cycleView ? cycleView.previousTransactions : []}
            currentCycle={cycleView ? cycleView.currentCycle : null}
            previousCycle={cycleView ? cycleView.previousCycle : null}
            now={now}
          />
        </VStack>
      ) : null}

      {view.tab === 'transactions' ? (
        <VStack gap={4}>
          <FilterBar
            period={view.period}
            customStart={view.customStart}
            customEnd={view.customEnd}
            filters={view.filters}
            options={filterOptions}
            showPeriod
            showSpendFilters
            showAdvanced
            onPeriodChange={(next: PeriodId) => update({ period: next })}
            onCustomRangeChange={(start, end) => update({ customStart: start, customEnd: end })}
            onFiltersChange={(filters: TransactionFilters) => update({ filters })}
          />
          <TransactionsTab
            transactions={filteredTransactions}
            periodLabel={period.label}
            sort={view.sort}
            onSortChange={(sort) => update({ sort })}
          />
        </VStack>
      ) : null}

      {view.tab === 'yearly' ? (
        <YearlyTab
          transactions={transactions}
          filters={view.filters}
          yearKind={view.yearKind}
          yearStart={view.yearStart}
          now={now}
          filterBar={
            <FilterBar
              period={view.period}
              customStart={view.customStart}
              customEnd={view.customEnd}
              filters={view.filters}
              options={filterOptions}
              showPeriod={false}
              showSpendFilters
              showAdvanced={false}
              onPeriodChange={(next: PeriodId) => update({ period: next })}
              onCustomRangeChange={(start, end) => update({ customStart: start, customEnd: end })}
              onFiltersChange={(filters: TransactionFilters) => update({ filters })}
            />
          }
          onYearKindChange={(yearKind) => update({ yearKind })}
          onYearStartChange={(yearStart) => update({ yearStart })}
        />
      ) : null}
    </VStack>
  );
}
