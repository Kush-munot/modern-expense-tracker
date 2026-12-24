import type { TransactionData } from '../types/transaction';
import { BASE_MONTHLY_INCOME } from '../types/transaction';
import { getCycleBounds } from './cycleAnalysis';
import type { CycleBounds } from './cycleAnalysis';
import {
  CYCLE_START_DAY,
  daysBetweenInclusive,
  formatDateKey,
  parseDateKey,
  parseTransactionDate,
} from './dates';

export type PeriodId =
  | 'current-cycle'
  | 'last-cycle'
  | 'last-3-cycles'
  | 'last-6-cycles'
  | 'this-fy'
  | 'last-fy'
  | 'this-year'
  | 'last-year'
  | 'all'
  | 'custom';

export type YearKind = 'fy' | 'calendar';

export interface ResolvedPeriod {
  id: PeriodId;
  label: string;
  start: string;
  end: string;
  isSingleCycle: boolean;
}

export const PERIOD_OPTIONS: { value: PeriodId; label: string }[] = [
  { value: 'current-cycle', label: 'Current cycle' },
  { value: 'last-cycle', label: 'Last cycle' },
  { value: 'last-3-cycles', label: 'Last 3 cycles' },
  { value: 'last-6-cycles', label: 'Last 6 cycles' },
  { value: 'this-fy', label: 'This financial year' },
  { value: 'last-fy', label: 'Last financial year' },
  { value: 'this-year', label: 'This calendar year' },
  { value: 'last-year', label: 'Last calendar year' },
  { value: 'all', label: 'All time' },
  { value: 'custom', label: 'Custom range' },
];

const FAR_PAST = '1970-01-01';
const FAR_FUTURE = '2999-12-31';

// Returns the first day of the cycle that contains the given date.
export function cycleStartFor(date: Date): Date {
  return parseDateKey(getCycleBounds(date).start);
}

// Moves a cycle start forward or back by whole cycles.
export function shiftCycle(cycleStart: Date, cycles: number): Date {
  return new Date(cycleStart.getFullYear(), cycleStart.getMonth() + cycles, CYCLE_START_DAY);
}

// Builds cycle bounds from a cycle start date.
export function cycleFromStart(cycleStart: Date): CycleBounds {
  return getCycleBounds(cycleStart);
}

// Lists every cycle that overlaps the date range.
export function getCyclesBetween(startKey: string, endKey: string): CycleBounds[] {
  const cycles: CycleBounds[] = [];
  let cycleStart = cycleStartFor(parseDateKey(startKey));
  const lastKey = endKey;

  while (formatDateKey(cycleStart) <= lastKey) {
    cycles.push(cycleFromStart(cycleStart));
    cycleStart = shiftCycle(cycleStart, 1);
  }

  return cycles;
}

// Returns the first cycle start of a financial year or calendar year.
export function yearStartDate(kind: YearKind, startYear: number): Date {
  const startMonth = kind === 'fy' ? 3 : 0;
  return new Date(startYear, startMonth, CYCLE_START_DAY);
}

// Returns the start year of the year (financial or calendar) that contains today.
export function currentYearStartYear(kind: YearKind, now: Date): number {
  const cycleStart = cycleStartFor(now);
  if (kind === 'calendar') {
    return cycleStart.getFullYear();
  }
  return cycleStart.getMonth() >= 3 ? cycleStart.getFullYear() : cycleStart.getFullYear() - 1;
}

// Gives the 12 cycles that make up a financial or calendar year.
export function getYearCycles(kind: YearKind, startYear: number): CycleBounds[] {
  const first = yearStartDate(kind, startYear);
  const cycles: CycleBounds[] = [];
  for (let index = 0; index < 12; index += 1) {
    cycles.push(cycleFromStart(shiftCycle(first, index)));
  }
  return cycles;
}

// Describes a year such as "FY 2025-26" or "2026".
export function formatYearLabel(kind: YearKind, startYear: number): string {
  if (kind === 'calendar') {
    return `${startYear}`;
  }
  return `FY ${startYear}-${`${startYear + 1}`.slice(-2)}`;
}

// Short label for a cycle, named after the month it starts in.
export function formatCycleShortLabel(cycleStartKey: string): string {
  return parseDateKey(cycleStartKey).toLocaleDateString('en-US', { month: 'short', year: '2-digit' });
}

// Long label such as "15 Jun - 14 Jul 2026".
export function formatRangeLabel(startKey: string, endKey: string): string {
  const start = parseDateKey(startKey);
  const end = parseDateKey(endKey);
  const startText = start.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
  const endText = end.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
  return `${startText} - ${endText}`;
}

function yearPeriod(id: PeriodId, kind: YearKind, startYear: number, label: string): ResolvedPeriod {
  const cycles = getYearCycles(kind, startYear);
  return {
    id,
    label,
    start: cycles[0].start,
    end: cycles[cycles.length - 1].end,
    isSingleCycle: false,
  };
}

// Turns a period choice into a start and end date.
export function resolvePeriod(
  id: PeriodId,
  now: Date,
  custom?: { start: string; end: string }
): ResolvedPeriod {
  const current = cycleStartFor(now);

  if (id === 'current-cycle' || id === 'last-cycle') {
    const cycleStart = id === 'current-cycle' ? current : shiftCycle(current, -1);
    const cycle = cycleFromStart(cycleStart);
    return {
      id,
      label: id === 'current-cycle' ? 'Current cycle' : 'Last cycle',
      start: cycle.start,
      end: cycle.end,
      isSingleCycle: true,
    };
  }

  if (id === 'last-3-cycles' || id === 'last-6-cycles') {
    const count = id === 'last-3-cycles' ? 3 : 6;
    const first = cycleFromStart(shiftCycle(current, -(count - 1)));
    const last = cycleFromStart(current);
    return {
      id,
      label: `Last ${count} cycles`,
      start: first.start,
      end: last.end,
      isSingleCycle: false,
    };
  }

  if (id === 'this-fy' || id === 'last-fy') {
    const thisYear = currentYearStartYear('fy', now);
    const startYear = id === 'this-fy' ? thisYear : thisYear - 1;
    return yearPeriod(id, 'fy', startYear, formatYearLabel('fy', startYear));
  }

  if (id === 'this-year' || id === 'last-year') {
    const thisYear = currentYearStartYear('calendar', now);
    const startYear = id === 'this-year' ? thisYear : thisYear - 1;
    return yearPeriod(id, 'calendar', startYear, formatYearLabel('calendar', startYear));
  }

  if (id === 'custom' && custom && custom.start && custom.end) {
    const start = custom.start <= custom.end ? custom.start : custom.end;
    const end = custom.start <= custom.end ? custom.end : custom.start;
    return { id, label: formatRangeLabel(start, end), start, end, isSingleCycle: false };
  }

  return { id: 'all', label: 'All time', start: FAR_PAST, end: FAR_FUTURE, isSingleCycle: false };
}

// Keeps only the transactions that fall inside the period.
export function filterByPeriod(
  transactions: TransactionData[],
  period: { start: string; end: string }
): TransactionData[] {
  return transactions.filter((transaction) => {
    const key = formatDateKey(parseTransactionDate(transaction.Date));
    return key >= period.start && key <= period.end;
  });
}

// Salary for a date range: one full base income per cycle, prorated for partial cycles.
export function baseIncomeForRange(startKey: string, endKey: string): number {
  if (startKey === FAR_PAST || endKey === FAR_FUTURE) {
    return 0;
  }

  let total = 0;
  const cycles = getCyclesBetween(startKey, endKey);

  cycles.forEach((cycle) => {
    const overlapStart = cycle.start > startKey ? cycle.start : startKey;
    const overlapEnd = cycle.end < endKey ? cycle.end : endKey;
    if (overlapStart > overlapEnd) {
      return;
    }
    const cycleDays = daysBetweenInclusive(cycle.start, cycle.end);
    const overlapDays = daysBetweenInclusive(overlapStart, overlapEnd);
    total += (overlapDays / cycleDays) * BASE_MONTHLY_INCOME;
  });

  return Math.round(total);
}

// First day of the period; "all time" starts at the cycle of the earliest transaction.
export function effectivePeriodStart(
  period: { start: string; end: string },
  transactions: TransactionData[]
): string | null {
  if (period.start !== FAR_PAST) {
    return period.start;
  }
  if (transactions.length === 0) {
    return null;
  }

  const keys = transactions.map((transaction) => formatDateKey(parseTransactionDate(transaction.Date)));
  const firstKey = keys.reduce((lowest, key) => (key < lowest ? key : lowest));
  return cycleFromStart(cycleStartFor(parseDateKey(firstKey))).start;
}

// Last day that counts: periods that reach into the future stop at the end of the current cycle.
function effectivePeriodEnd(period: { end: string }, now: Date): string {
  const lastCycleEnd = cycleFromStart(cycleStartFor(now)).end;
  return period.end > lastCycleEnd ? lastCycleEnd : period.end;
}

// Base income for a period, never counting cycles that have not started yet.
export function baseIncomeForPeriod(
  period: { start: string; end: string },
  transactions: TransactionData[],
  now: Date
): number {
  const start = effectivePeriodStart(period, transactions);
  const end = effectivePeriodEnd(period, now);
  if (start === null || start > end) {
    return 0;
  }
  return baseIncomeForRange(start, end);
}

// Days in the period that have already passed, used for daily averages.
export function elapsedPeriodDays(
  period: { start: string; end: string },
  transactions: TransactionData[],
  now: Date
): number {
  const start = effectivePeriodStart(period, transactions);
  if (start === null) {
    return 1;
  }

  const todayKey = formatDateKey(now);
  const lastKey = period.end < todayKey ? period.end : todayKey;
  if (lastKey < start) {
    return 1;
  }
  return daysBetweenInclusive(start, lastKey);
}
