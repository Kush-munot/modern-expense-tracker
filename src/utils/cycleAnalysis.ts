import type { TransactionData } from '../types/transaction';
import {
  CYCLE_START_DAY,
  addDays,
  addMonths,
  daysBetweenInclusive,
  formatDateKey,
  parseDateKey,
  parseTransactionDate,
} from './dates';

export interface CycleBounds {
  id: string;
  start: string;
  end: string;
}

export interface CategoryDelta {
  category: string;
  currentAmount: number;
  previousAmount: number;
  delta: number;
}

export interface CycleChangeAnalysis {
  currentCycle: CycleBounds;
  previousCycle: CycleBounds;
  currentTransactions: TransactionData[];
  previousTransactions: TransactionData[];
  currentTotal: number;
  previousTotal: number;
  // Days compared when the current cycle is still running; null when whole cycles are compared.
  comparedDays: number | null;
  topIncreases: CategoryDelta[];
  topDecreases: CategoryDelta[];
}

export function getCycleBounds(referenceDate: Date): CycleBounds {
  const localDate = new Date(referenceDate.getFullYear(), referenceDate.getMonth(), referenceDate.getDate());
  const cycleStart =
    localDate.getDate() >= CYCLE_START_DAY
      ? new Date(localDate.getFullYear(), localDate.getMonth(), CYCLE_START_DAY)
      : new Date(localDate.getFullYear(), localDate.getMonth() - 1, CYCLE_START_DAY);
  const cycleEnd = addDays(addMonths(cycleStart, 1), -1);

  return {
    id: `${formatDateKey(cycleStart)}_to_${formatDateKey(cycleEnd)}`,
    start: formatDateKey(cycleStart),
    end: formatDateKey(cycleEnd),
  };
}

function getPreviousCycleBounds(currentCycle: CycleBounds): CycleBounds {
  const currentStart = new Date(currentCycle.start);
  return getCycleBounds(addDays(currentStart, -1));
}

function isExpense(transaction: TransactionData): boolean {
  return transaction['Expense/Income'] === 'Expense';
}

function isWithinCycle(transaction: TransactionData, cycle: CycleBounds): boolean {
  const transactionDate = formatDateKey(parseTransactionDate(transaction.Date));
  return transactionDate >= cycle.start && transactionDate <= cycle.end;
}

export function getTransactionsForCycle(
  transactions: TransactionData[],
  cycle: CycleBounds
): TransactionData[] {
  return transactions.filter((transaction) => isWithinCycle(transaction, cycle));
}

function groupByCategory(transactions: TransactionData[]): Record<string, number> {
  return transactions.reduce<Record<string, number>>((acc, transaction) => {
    acc[transaction.Category] = (acc[transaction.Category] || 0) + transaction.Effective;
    return acc;
  }, {});
}

function toCategoryDeltas(current: Record<string, number>, previous: Record<string, number>): CategoryDelta[] {
  const categories = new Set([...Object.keys(current), ...Object.keys(previous)]);

  return Array.from(categories).map((category) => ({
    category,
    currentAmount: current[category] || 0,
    previousAmount: previous[category] || 0,
    delta: (current[category] || 0) - (previous[category] || 0),
  }));
}

// Compares a cycle with the one before it. With `asOf` inside the current cycle, only the
// same number of days from the previous cycle count, so a half-finished cycle is not
// compared with a whole one.
export function analyzeCycleChanges(
  transactions: TransactionData[],
  referenceDate = new Date(),
  asOf?: Date
): CycleChangeAnalysis {
  const currentCycle = getCycleBounds(referenceDate);
  const previousCycle = getPreviousCycleBounds(currentCycle);

  const expenses = transactions.filter(isExpense);
  const currentTransactions = getTransactionsForCycle(expenses, currentCycle);
  let previousTransactions = getTransactionsForCycle(expenses, previousCycle);
  let comparedDays: number | null = null;

  if (asOf) {
    const asOfKey = formatDateKey(asOf);
    if (asOfKey >= currentCycle.start && asOfKey <= currentCycle.end) {
      comparedDays = daysBetweenInclusive(currentCycle.start, asOfKey);
      const lastPreviousKey = formatDateKey(addDays(parseDateKey(previousCycle.start), comparedDays - 1));
      previousTransactions = previousTransactions.filter(
        (transaction) => formatDateKey(parseTransactionDate(transaction.Date)) <= lastPreviousKey
      );
    }
  }

  const currentTotal = currentTransactions.reduce((sum, transaction) => sum + transaction.Effective, 0);
  const previousTotal = previousTransactions.reduce((sum, transaction) => sum + transaction.Effective, 0);

  const categoryDeltas = toCategoryDeltas(groupByCategory(currentTransactions), groupByCategory(previousTransactions));

  const topIncreases = categoryDeltas
    .filter((delta) => delta.delta > 0)
    .sort((a, b) => b.delta - a.delta)
    .slice(0, 3);

  const topDecreases = categoryDeltas
    .filter((delta) => delta.delta < 0)
    .sort((a, b) => a.delta - b.delta)
    .slice(0, 3);

  return {
    currentCycle,
    previousCycle,
    currentTransactions,
    previousTransactions,
    currentTotal,
    previousTotal,
    comparedDays,
    topIncreases,
    topDecreases,
  };
}
