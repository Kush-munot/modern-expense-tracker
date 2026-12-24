import type { TransactionData } from '../types/transaction';
import { BASE_MONTHLY_INCOME } from '../types/transaction';
import type { CycleBounds } from './cycleAnalysis';
import { calculateSavingsRate, sumIncomeRows, sumInvested, sumSavings, sumSpend, sumSpendInBucket } from './analytics';
import { formatDateKey, parseTransactionDate } from './dates';
import { formatCycleShortLabel } from './periods';

export interface CycleSummary {
  id: string;
  start: string;
  end: string;
  label: string;
  hasStarted: boolean;
  isCurrent: boolean;
  hasData: boolean;
  income: number;
  spend: number;
  needs: number;
  invested: number;
  savings: number;
  saved: number;
  savingsRate: number;
  transactionCount: number;
  byBucket: Record<string, number>;
  byCategory: Record<string, number>;
}

export interface YearSummary {
  cycles: CycleSummary[];
  income: number;
  spend: number;
  needs: number;
  invested: number;
  savings: number;
  saved: number;
  savingsRate: number;
  activeCycleCount: number;
  averageCycleSpend: number;
  bestCycle: CycleSummary | null;
  heaviestCycle: CycleSummary | null;
  transactionCount: number;
  categoryTotals: Record<string, number>;
  bucketTotals: Record<string, number>;
}

export interface CategoryRow {
  category: string;
  amount: number;
  share: number;
  perCycle: number;
  previousAmount: number | null;
  changePercent: number | null;
}

export interface YearComparison {
  spendChange: number | null;
  incomeChange: number | null;
  investedChange: number | null;
  savingsRateDelta: number | null;
}

const PREFERRED_BUCKET_ORDER = ['Needs', 'Wants', 'Parents Fund', 'Trips', 'Investments', 'Savings'];

// Sorts the transactions into the cycle they belong to.
function groupByCycle(
  transactions: TransactionData[],
  cycles: CycleBounds[]
): Record<string, TransactionData[]> {
  const groups: Record<string, TransactionData[]> = {};
  cycles.forEach((cycle) => {
    groups[cycle.id] = [];
  });

  transactions.forEach((transaction) => {
    const key = formatDateKey(parseTransactionDate(transaction.Date));
    const cycle = cycles.find((candidate) => key >= candidate.start && key <= candidate.end);
    if (cycle) {
      groups[cycle.id].push(transaction);
    }
  });

  return groups;
}

// Adds an amount to a named total.
function addTo(totals: Record<string, number>, name: string, amount: number) {
  totals[name] = (totals[name] || 0) + amount;
}

// Builds one summary per cycle. Income and savings use every transaction in the
// period, while the bucket and category breakdowns use the filtered ones.
export function summarizeCycles(
  cycles: CycleBounds[],
  periodTransactions: TransactionData[],
  filteredTransactions: TransactionData[],
  now: Date
): CycleSummary[] {
  const todayKey = formatDateKey(now);
  const allByCycle = groupByCycle(periodTransactions, cycles);
  const filteredByCycle = groupByCycle(filteredTransactions, cycles);

  return cycles.map((cycle) => {
    const allRows = allByCycle[cycle.id];
    const filteredRows = filteredByCycle[cycle.id];
    const hasStarted = cycle.start <= todayKey;
    const income = hasStarted ? BASE_MONTHLY_INCOME + sumIncomeRows(allRows) : 0;
    const spend = sumSpend(allRows);
    const needs = sumSpendInBucket(allRows, 'Needs');
    const invested = sumInvested(allRows);
    const savings = sumSavings(allRows);

    const byBucket: Record<string, number> = {};
    const byCategory: Record<string, number> = {};
    filteredRows
      .filter((transaction) => transaction['Expense/Income'] === 'Expense')
      .forEach((transaction) => {
        addTo(byBucket, transaction.SalaryBifercationCat || 'Other', transaction.Effective);
        addTo(byCategory, transaction.Category || 'Other', transaction.Effective);
      });

    return {
      id: cycle.id,
      start: cycle.start,
      end: cycle.end,
      label: formatCycleShortLabel(cycle.start),
      hasStarted,
      isCurrent: hasStarted && cycle.end >= todayKey,
      hasData: allRows.length > 0,
      income,
      spend,
      needs,
      invested,
      savings,
      saved: income - spend,
      savingsRate: calculateSavingsRate(income, spend),
      transactionCount: allRows.length,
      byBucket,
      byCategory,
    };
  });
}

// Adds the cycles up into one summary for the whole year.
export function summarizeYear(cycles: CycleSummary[]): YearSummary {
  const income = cycles.reduce((sum, cycle) => sum + cycle.income, 0);
  const spend = cycles.reduce((sum, cycle) => sum + cycle.spend, 0);
  const needs = cycles.reduce((sum, cycle) => sum + cycle.needs, 0);
  const invested = cycles.reduce((sum, cycle) => sum + cycle.invested, 0);
  const savings = cycles.reduce((sum, cycle) => sum + cycle.savings, 0);

  const categoryTotals: Record<string, number> = {};
  const bucketTotals: Record<string, number> = {};
  cycles.forEach((cycle) => {
    Object.entries(cycle.byCategory).forEach(([name, amount]) => addTo(categoryTotals, name, amount));
    Object.entries(cycle.byBucket).forEach(([name, amount]) => addTo(bucketTotals, name, amount));
  });

  const cyclesWithData = cycles.filter((cycle) => cycle.hasData);
  const finishedCycles = cyclesWithData.filter((cycle) => !cycle.isCurrent);
  const cyclesForAverage = finishedCycles.length > 0 ? finishedCycles : cyclesWithData;
  const averageCycleSpend =
    cyclesForAverage.length > 0
      ? cyclesForAverage.reduce((sum, cycle) => sum + cycle.spend, 0) / cyclesForAverage.length
      : 0;

  let bestCycle: CycleSummary | null = null;
  let heaviestCycle: CycleSummary | null = null;
  cyclesForAverage.forEach((cycle) => {
    if (bestCycle === null || cycle.savingsRate > bestCycle.savingsRate) {
      bestCycle = cycle;
    }
    if (heaviestCycle === null || cycle.spend > heaviestCycle.spend) {
      heaviestCycle = cycle;
    }
  });

  return {
    cycles,
    income,
    spend,
    needs,
    invested,
    savings,
    saved: income - spend,
    savingsRate: calculateSavingsRate(income, spend),
    activeCycleCount: cyclesWithData.length,
    averageCycleSpend,
    bestCycle,
    heaviestCycle,
    transactionCount: cycles.reduce((sum, cycle) => sum + cycle.transactionCount, 0),
    categoryTotals,
    bucketTotals,
  };
}

// Percent change from the previous value, or null when there is nothing to compare with.
function percentChange(current: number, previous: number): number | null {
  if (previous <= 0) {
    return null;
  }
  return ((current - previous) / previous) * 100;
}

// Compares a year with the one before it. A previous year with fewer cycles of data than this
// one is not comparable, so no change is reported.
export function compareYears(current: YearSummary, previous: YearSummary | null): YearComparison {
  if (previous === null || previous.transactionCount === 0 || previous.activeCycleCount < current.activeCycleCount) {
    return { spendChange: null, incomeChange: null, investedChange: null, savingsRateDelta: null };
  }

  return {
    spendChange: percentChange(current.spend, previous.spend),
    incomeChange: percentChange(current.income, previous.income),
    investedChange: percentChange(current.invested, previous.invested),
    savingsRateDelta: current.savingsRate - previous.savingsRate,
  };
}

// One row per category with its share, average per cycle and change from last year.
export function buildCategoryRows(current: YearSummary, previous: YearSummary | null): CategoryRow[] {
  const total = Object.values(current.categoryTotals).reduce((sum, amount) => sum + amount, 0);
  const divisor = Math.max(current.activeCycleCount, 1);

  return Object.entries(current.categoryTotals)
    .map(([category, amount]) => {
      const previousAmount = previous ? previous.categoryTotals[category] || 0 : null;
      return {
        category,
        amount,
        share: total > 0 ? (amount / total) * 100 : 0,
        perCycle: amount / divisor,
        previousAmount,
        changePercent: previousAmount === null ? null : percentChange(amount, previousAmount),
      };
    })
    .sort((a, b) => b.amount - a.amount);
}

// Bucket names in a steady order, so chart colours do not jump around.
export function getBucketKeys(summary: YearSummary): string[] {
  const names = Object.keys(summary.bucketTotals);
  const preferred = PREFERRED_BUCKET_ORDER.filter((name) => names.includes(name));
  const others = names.filter((name) => !PREFERRED_BUCKET_ORDER.includes(name)).sort();
  return [...preferred, ...others];
}

// Rows for the stacked chart: where the money went each cycle, plus income.
export function buildBucketChartData(summary: YearSummary, bucketKeys: string[]) {
  return summary.cycles.map((cycle) => {
    const row: Record<string, number | string | null> = {
      label: cycle.label,
      income: cycle.hasStarted ? cycle.income : null,
    };
    bucketKeys.forEach((key) => {
      row[key] = Math.round(cycle.byBucket[key] || 0);
    });
    return row;
  });
}

// Rows for the line chart of the biggest categories across the year.
export function buildCategoryTrend(summary: YearSummary, limit: number) {
  const keys = Object.entries(summary.categoryTotals)
    .sort(([, a], [, b]) => b - a)
    .slice(0, limit)
    .map(([name]) => name);

  const data = summary.cycles.map((cycle) => {
    const row: Record<string, number | string | null> = { label: cycle.label };
    keys.forEach((key) => {
      row[key] = cycle.hasStarted ? Math.round(cycle.byCategory[key] || 0) : null;
    });
    return row;
  });

  return { keys, data };
}
