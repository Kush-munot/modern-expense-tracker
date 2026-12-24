import test from 'node:test';
import assert from 'node:assert/strict';

import type { TransactionData } from '../types/transaction';
import { BASE_MONTHLY_INCOME } from '../types/transaction';
import {
  baseIncomeForPeriod,
  baseIncomeForRange,
  currentYearStartYear,
  elapsedPeriodDays,
  filterByPeriod,
  getCyclesBetween,
  getYearCycles,
  resolvePeriod,
} from './periods';

function expense(date: string, amount: number): TransactionData {
  return {
    Amount: amount,
    'Expense/Income': 'Expense',
    Date: date,
    ModeOfPayment: 'UPI',
    Category: 'Shopping',
    Message: 'test',
    SalaryBifercationCat: 'Wants',
    Minus: 0,
    Effective: amount,
  };
}

test('current cycle runs from the 15th to the 14th and is a single cycle', () => {
  const period = resolvePeriod('current-cycle', new Date(2026, 5, 20));
  assert.equal(period.start, '2026-06-15');
  assert.equal(period.end, '2026-07-14');
  assert.equal(period.isSingleCycle, true);
});

test('before the 15th the current cycle started in the previous month', () => {
  const period = resolvePeriod('current-cycle', new Date(2026, 5, 3));
  assert.equal(period.start, '2026-05-15');
  assert.equal(period.end, '2026-06-14');
});

test('last 3 cycles covers the current cycle and the two before it', () => {
  const period = resolvePeriod('last-3-cycles', new Date(2026, 5, 20));
  assert.equal(period.start, '2026-04-15');
  assert.equal(period.end, '2026-07-14');
  assert.equal(period.isSingleCycle, false);
});

test('financial year starts on the cycle that begins 15 April', () => {
  const june = resolvePeriod('this-fy', new Date(2026, 5, 20));
  assert.equal(june.start, '2026-04-15');
  assert.equal(june.end, '2027-04-14');
  assert.equal(june.label, 'FY 2026-27');

  const february = resolvePeriod('this-fy', new Date(2026, 1, 10));
  assert.equal(february.start, '2025-04-15');
  assert.equal(february.label, 'FY 2025-26');

  const previous = resolvePeriod('last-fy', new Date(2026, 5, 20));
  assert.equal(previous.start, '2025-04-15');
  assert.equal(previous.end, '2026-04-14');
});

test('calendar year starts on the cycle that begins 15 January', () => {
  const period = resolvePeriod('this-year', new Date(2026, 5, 20));
  assert.equal(period.start, '2026-01-15');
  assert.equal(period.end, '2027-01-14');
  assert.equal(currentYearStartYear('calendar', new Date(2026, 0, 10)), 2025);
});

test('custom range swaps reversed dates and falls back to all time without a range', () => {
  const swapped = resolvePeriod('custom', new Date(2026, 5, 20), { start: '2026-03-10', end: '2026-01-02' });
  assert.equal(swapped.start, '2026-01-02');
  assert.equal(swapped.end, '2026-03-10');

  const missing = resolvePeriod('custom', new Date(2026, 5, 20));
  assert.equal(missing.id, 'all');
});

test('getYearCycles returns twelve consecutive cycles', () => {
  const cycles = getYearCycles('fy', 2025);
  assert.equal(cycles.length, 12);
  assert.equal(cycles[0].start, '2025-04-15');
  assert.equal(cycles[11].end, '2026-04-14');
});

test('getCyclesBetween lists every overlapping cycle', () => {
  const cycles = getCyclesBetween('2026-06-01', '2026-07-20');
  assert.deepEqual(
    cycles.map((cycle) => cycle.start),
    ['2026-05-15', '2026-06-15', '2026-07-15']
  );
});

test('base income is one full salary per whole cycle and prorated for partial ones', () => {
  assert.equal(baseIncomeForRange('2026-06-15', '2026-07-14'), BASE_MONTHLY_INCOME);
  assert.equal(baseIncomeForRange('2026-05-15', '2026-07-14'), BASE_MONTHLY_INCOME * 2);

  const halfCycle = baseIncomeForRange('2026-06-15', '2026-06-29');
  assert.ok(halfCycle > BASE_MONTHLY_INCOME * 0.45 && halfCycle < BASE_MONTHLY_INCOME * 0.55);
});

test('base income for a year only counts cycles that have started', () => {
  const now = new Date(2026, 5, 20);
  const period = resolvePeriod('this-fy', now);
  assert.equal(baseIncomeForPeriod(period, [], now), BASE_MONTHLY_INCOME * 3);
});

test('base income for all time starts at the first transaction', () => {
  const now = new Date(2026, 5, 20);
  const period = resolvePeriod('all', now);
  const transactions = [expense('4/20/2026', 100)];
  assert.equal(baseIncomeForPeriod(period, transactions, now), BASE_MONTHLY_INCOME * 3);
  assert.equal(baseIncomeForPeriod(period, [], now), 0);
});

test('filterByPeriod keeps transactions inside the dates, ends included', () => {
  const transactions = [expense('6/14/2026', 1), expense('6/15/2026', 2), expense('7/14/2026', 3), expense('7/15/2026', 4)];
  const result = filterByPeriod(transactions, { start: '2026-06-15', end: '2026-07-14' });
  assert.deepEqual(
    result.map((transaction) => transaction.Amount),
    [2, 3]
  );
});

test('elapsed days count from the period start up to today, or to the end of a finished period', () => {
  const now = new Date(2026, 5, 20);
  const current = resolvePeriod('current-cycle', now);
  assert.equal(elapsedPeriodDays(current, [], now), 6);

  const last = resolvePeriod('last-cycle', now);
  assert.equal(elapsedPeriodDays(last, [], now), 31);

  const all = resolvePeriod('all', now);
  assert.equal(elapsedPeriodDays(all, [], now), 1);
  assert.equal(elapsedPeriodDays(all, [expense('6/10/2026', 5)], now), 37);
});
