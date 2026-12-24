import type { TransactionData } from '../types/transaction';
import type { CycleBounds } from './cycleAnalysis';
import { isSavedOutflow } from './analytics';
import { daysBetweenInclusive, formatDateKey, parseTransactionDate } from './dates';

export interface PacePoint {
  day: number;
  current: number | null;
  previous: number | null;
}

export interface PaceResult {
  points: PacePoint[];
  spentSoFar: number;
  daysElapsed: number;
  cycleDays: number;
  projectedTotal: number;
  isFinished: boolean;
}

export interface NamedAmount {
  name: string;
  value: number;
}

const WEEKDAY_NAMES = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

// Only real spending counts: savings and investments are left out.
function isRealExpense(transaction: TransactionData): boolean {
  return transaction['Expense/Income'] === 'Expense' && !isSavedOutflow(transaction);
}

// Daily spend of one cycle, indexed by day number (1 is the first day).
function dailySpend(transactions: TransactionData[], cycle: CycleBounds): number[] {
  const days = daysBetweenInclusive(cycle.start, cycle.end);
  const totals: number[] = new Array(days).fill(0);

  transactions.filter(isRealExpense).forEach((transaction) => {
    const key = formatDateKey(parseTransactionDate(transaction.Date));
    if (key < cycle.start || key > cycle.end) {
      return;
    }
    const dayIndex = daysBetweenInclusive(cycle.start, key) - 1;
    totals[dayIndex] += transaction.Effective;
  });

  return totals;
}

// Compares running spend in this cycle with the cycle before it, and projects the cycle total.
export function buildPace(
  currentTransactions: TransactionData[],
  previousTransactions: TransactionData[],
  currentCycle: CycleBounds,
  previousCycle: CycleBounds,
  now: Date
): PaceResult {
  const currentDaily = dailySpend(currentTransactions, currentCycle);
  const previousDaily = dailySpend(previousTransactions, previousCycle);
  const cycleDays = currentDaily.length;
  const todayKey = formatDateKey(now);
  const isFinished = todayKey > currentCycle.end;
  const hasStarted = todayKey >= currentCycle.start;
  const daysElapsed = isFinished
    ? cycleDays
    : hasStarted
      ? daysBetweenInclusive(currentCycle.start, todayKey)
      : 0;

  const points: PacePoint[] = [];
  let currentRunning = 0;
  let previousRunning = 0;
  const longest = Math.max(currentDaily.length, previousDaily.length);

  for (let index = 0; index < longest; index += 1) {
    currentRunning += currentDaily[index] || 0;
    previousRunning += previousDaily[index] || 0;
    points.push({
      day: index + 1,
      current: index < daysElapsed ? Math.round(currentRunning) : null,
      previous: index < previousDaily.length ? Math.round(previousRunning) : null,
    });
  }

  const spentSoFar = currentDaily.slice(0, daysElapsed).reduce((sum, amount) => sum + amount, 0);
  const projectedTotal = daysElapsed > 0 ? (spentSoFar / daysElapsed) * cycleDays : 0;

  return { points, spentSoFar, daysElapsed, cycleDays, projectedTotal, isFinished };
}

// Total spend for each day of the week, Monday first.
export function spendByWeekday(transactions: TransactionData[]): NamedAmount[] {
  const totals: number[] = new Array(7).fill(0);

  transactions.filter(isRealExpense).forEach((transaction) => {
    const weekday = parseTransactionDate(transaction.Date).getDay();
    const mondayFirstIndex = (weekday + 6) % 7;
    totals[mondayFirstIndex] += transaction.Effective;
  });

  return WEEKDAY_NAMES.map((name, index) => ({ name, value: Math.round(totals[index]) }));
}

// Spend per category, biggest first, without investments.
export function spendByCategory(transactions: TransactionData[]): NamedAmount[] {
  const totals: Record<string, number> = {};

  transactions.filter(isRealExpense).forEach((transaction) => {
    totals[transaction.Category] = (totals[transaction.Category] || 0) + transaction.Effective;
  });

  return Object.entries(totals)
    .map(([name, value]) => ({ name, value: Math.round(value) }))
    .sort((a, b) => b.value - a.value);
}

// Spend per salary bucket (needs, wants, trips and so on), biggest first, without investments.
export function spendByBucket(transactions: TransactionData[]): NamedAmount[] {
  const totals: Record<string, number> = {};

  transactions.filter(isRealExpense).forEach((transaction) => {
    const bucket = transaction.SalaryBifercationCat || 'Other';
    totals[bucket] = (totals[bucket] || 0) + transaction.Effective;
  });

  return Object.entries(totals)
    .map(([name, value]) => ({ name, value: Math.round(value) }))
    .sort((a, b) => b.value - a.value);
}

// Spend per payment mode, using the amount left after any split.
export function spendByPayment(transactions: TransactionData[]): NamedAmount[] {
  const totals: Record<string, number> = {};

  transactions
    .filter((transaction) => transaction['Expense/Income'] === 'Expense')
    .forEach((transaction) => {
      totals[transaction.ModeOfPayment] = (totals[transaction.ModeOfPayment] || 0) + transaction.Effective;
    });

  return Object.entries(totals)
    .map(([name, value]) => ({ name, value: Math.round(value) }))
    .sort((a, b) => b.value - a.value);
}
