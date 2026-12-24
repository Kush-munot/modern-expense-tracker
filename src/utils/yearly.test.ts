import test from 'node:test';
import assert from 'node:assert/strict';

import type { TransactionData } from '../types/transaction';
import { BASE_MONTHLY_INCOME } from '../types/transaction';
import { calculateSavingsRate, sumInvested, sumSavings, sumSpend } from './analytics';
import { getYearCycles } from './periods';
import {
  buildBucketChartData,
  buildCategoryRows,
  buildCategoryTrend,
  compareYears,
  getBucketKeys,
  summarizeCycles,
  summarizeYear,
} from './yearly';
import { buildPace, spendByBucket, spendByCategory, spendByPayment, spendByWeekday } from './trends';
import { getCycleBounds } from './cycleAnalysis';

function row(date: string, amount: number, overrides: Partial<TransactionData> = {}): TransactionData {
  return {
    Amount: amount,
    'Expense/Income': 'Expense',
    Date: date,
    ModeOfPayment: 'UPI',
    Category: 'Shopping',
    Message: 'item',
    SalaryBifercationCat: 'Wants',
    Minus: 0,
    Effective: amount,
    ...overrides,
  };
}

const now = new Date(2026, 5, 20);

test('spend leaves out investments, which count as saved', () => {
  const data = [row('6/16/2026', 1000), row('6/17/2026', 5000, { Category: 'Investments', SalaryBifercationCat: 'Investments' })];
  assert.equal(sumSpend(data), 1000);
  assert.equal(sumInvested(data), 5000);
  assert.equal(calculateSavingsRate(10000, 1000), 90);
  assert.equal(calculateSavingsRate(0, 1000), 0);
});

test('a Savings-tagged fixed deposit counts as saved, not spent, whatever its category', () => {
  const cycles = getYearCycles('fy', 2026);
  const data = [
    row('4/20/2026', 20000, { Category: 'Investments', SalaryBifercationCat: 'Savings' }),
    row('4/21/2026', 9000, { Category: 'Miscellaneous', SalaryBifercationCat: 'Savings' }),
    row('4/22/2026', 5000, { Category: 'Investments', SalaryBifercationCat: 'Investments' }),
    row('4/23/2026', 1000),
  ];

  assert.equal(sumSpend(data), 1000);
  assert.equal(sumInvested(data), 5000);
  assert.equal(sumSavings(data), 29000);

  const [april] = summarizeCycles(cycles, data, data, now);
  assert.equal(april.savings, 29000);
  assert.equal(april.invested, 5000);
  assert.equal(april.spend, 1000);

  const year = summarizeYear(summarizeCycles(cycles, data, data, now));
  assert.equal(year.savings, 29000);
});

test('a cycle summary adds base salary and extra income and ignores future cycles', () => {
  const cycles = getYearCycles('fy', 2026);
  const data = [
    row('4/20/2026', 2000),
    row('4/21/2026', 3000, { 'Expense/Income': 'Income', Category: 'Miscellaneous' }),
    row('6/16/2026', 4000, { Category: 'Investments', SalaryBifercationCat: 'Investments' }),
  ];

  const summaries = summarizeCycles(cycles, data, data, now);
  const april = summaries[0];
  assert.equal(april.income, BASE_MONTHLY_INCOME + 3000);
  assert.equal(april.spend, 2000);
  assert.equal(april.hasData, true);

  const june = summaries[2];
  assert.equal(june.isCurrent, true);
  assert.equal(june.invested, 4000);
  assert.equal(june.spend, 0);

  const august = summaries[4];
  assert.equal(august.hasStarted, false);
  assert.equal(august.income, 0);
});

test('breakdowns use the filtered rows while income and savings use all rows', () => {
  const cycles = getYearCycles('fy', 2026);
  const all = [row('4/20/2026', 1000, { Category: 'Food & Beverages', SalaryBifercationCat: 'Needs' }), row('4/21/2026', 500)];
  const filtered = [all[0]];

  const [april] = summarizeCycles(cycles, all, filtered, now);
  assert.equal(april.spend, 1500);
  assert.deepEqual(april.byCategory, { 'Food & Beverages': 1000 });
  assert.deepEqual(april.byBucket, { Needs: 1000 });
});

test('year summary totals the cycles, finds best and heaviest, and averages finished cycles', () => {
  const cycles = getYearCycles('fy', 2026);
  const data = [
    row('4/20/2026', 20000),
    row('5/20/2026', 60000),
    row('6/20/2026', 1000),
  ];

  const year = summarizeYear(summarizeCycles(cycles, data, data, now));
  assert.equal(year.spend, 81000);
  assert.equal(year.income, BASE_MONTHLY_INCOME * 3);
  assert.equal(year.averageCycleSpend, 40000);
  assert.equal(year.activeCycleCount, 3);
  assert.equal(year.heaviestCycle?.label, 'May 26');
  assert.equal(year.bestCycle?.label, 'Apr 26');
  assert.equal(year.transactionCount, 3);
});

test('comparison against an empty or missing previous year gives no percentages', () => {
  const cycles = getYearCycles('fy', 2026);
  const data = [row('4/20/2026', 100)];
  const year = summarizeYear(summarizeCycles(cycles, data, data, now));

  assert.equal(compareYears(year, null).spendChange, null);

  const emptyYear = summarizeYear(summarizeCycles(getYearCycles('fy', 2025), [], [], now));
  assert.equal(compareYears(year, emptyYear).spendChange, null);
});

test('a previous year with fewer cycles of data than this one is not compared', () => {
  const thisYear = [row('4/20/2026', 100), row('5/20/2026', 100), row('6/20/2026', 100)];
  const lastYear = [row('4/20/2025', 100)];
  const previous = summarizeYear(summarizeCycles(getYearCycles('fy', 2025), lastYear, lastYear, now));
  const current = summarizeYear(summarizeCycles(getYearCycles('fy', 2026), thisYear, thisYear, now));

  assert.equal(compareYears(current, previous).spendChange, null);
  assert.equal(compareYears(current, previous).savingsRateDelta, null);
});

test('comparison reports spend change and savings rate difference against the previous year', () => {
  const lastYear = [row('4/20/2025', 10000)];
  const thisYear = [row('4/20/2026', 15000)];
  const previous = summarizeYear(summarizeCycles(getYearCycles('fy', 2025), lastYear, lastYear, now));
  const current = summarizeYear(summarizeCycles(getYearCycles('fy', 2026), thisYear, thisYear, now));

  const comparison = compareYears(current, previous);
  assert.equal(comparison.spendChange, 50);
  assert.ok(comparison.savingsRateDelta !== null);
});

test('category rows give share, per cycle average and change from last year', () => {
  const lastYear = [row('4/20/2025', 1000, { Category: 'Food & Beverages' })];
  const thisYear = [row('4/20/2026', 3000, { Category: 'Food & Beverages' }), row('5/20/2026', 1000)];
  const previous = summarizeYear(summarizeCycles(getYearCycles('fy', 2025), lastYear, lastYear, now));
  const current = summarizeYear(summarizeCycles(getYearCycles('fy', 2026), thisYear, thisYear, now));

  const rows = buildCategoryRows(current, previous);
  assert.equal(rows[0].category, 'Food & Beverages');
  assert.equal(rows[0].share, 75);
  assert.equal(rows[0].perCycle, 1500);
  assert.equal(rows[0].changePercent, 200);
  assert.equal(rows[1].previousAmount, 0);
  assert.equal(rows[1].changePercent, null);
});

test('chart data follows a fixed bucket order and keeps one row per cycle', () => {
  const cycles = getYearCycles('fy', 2026);
  const data = [
    row('4/20/2026', 100, { SalaryBifercationCat: 'Wants' }),
    row('4/21/2026', 200, { SalaryBifercationCat: 'Needs' }),
    row('4/22/2026', 300, { SalaryBifercationCat: 'Zeta' }),
  ];
  const year = summarizeYear(summarizeCycles(cycles, data, data, now));

  const keys = getBucketKeys(year);
  assert.deepEqual(keys, ['Needs', 'Wants', 'Zeta']);

  const chart = buildBucketChartData(year, keys);
  assert.equal(chart.length, 12);
  assert.equal(chart[0].Needs, 200);

  const trend = buildCategoryTrend(year, 1);
  assert.deepEqual(trend.keys, ['Shopping']);
  assert.equal(trend.data[0].Shopping, 600);
});

test('pace compares running spend with the previous cycle and projects the total', () => {
  const currentCycle = getCycleBounds(new Date(2026, 5, 20));
  const previousCycle = getCycleBounds(new Date(2026, 4, 20));
  const current = [row('6/15/2026', 100), row('6/17/2026', 200)];
  const previous = [row('5/15/2026', 50), row('5/16/2026', 50)];

  const pace = buildPace(current, previous, currentCycle, previousCycle, new Date(2026, 5, 19));
  assert.equal(pace.daysElapsed, 5);
  assert.equal(pace.spentSoFar, 300);
  assert.equal(pace.projectedTotal, (300 / 5) * 30);
  assert.equal(pace.points[2].current, 300);
  assert.equal(pace.points[5].current, null);
  assert.equal(pace.points[1].previous, 100);
});

test('weekday and category totals leave out investments and income', () => {
  const data = [
    row('6/15/2026', 100),
    row('6/16/2026', 900, { Category: 'Investments', SalaryBifercationCat: 'Investments' }),
    row('6/16/2026', 5000, { 'Expense/Income': 'Income' }),
  ];

  const weekdays = spendByWeekday(data);
  assert.equal(weekdays.length, 7);
  assert.equal(weekdays[0].name, 'Mon');
  assert.equal(weekdays.reduce((sum, day) => sum + day.value, 0), 100);

  assert.deepEqual(spendByCategory(data), [{ name: 'Shopping', value: 100 }]);
});

test('bucket totals leave out investments and income', () => {
  const data = [
    row('6/15/2026', 100, { SalaryBifercationCat: 'Needs' }),
    row('6/16/2026', 300, { SalaryBifercationCat: 'Wants' }),
    row('6/16/2026', 900, { Category: 'Investments', SalaryBifercationCat: 'Investments' }),
    row('6/16/2026', 5000, { 'Expense/Income': 'Income', SalaryBifercationCat: 'Needs' }),
  ];

  assert.deepEqual(spendByBucket(data), [
    { name: 'Wants', value: 300 },
    { name: 'Needs', value: 100 },
  ]);
});

test('payment mode totals use the amount left after a split', () => {
  const data = [
    row('6/15/2026', 1000, { ModeOfPayment: 'Credit Card', Minus: 400, Effective: 600 }),
    row('6/16/2026', 200, { ModeOfPayment: 'UPI' }),
    row('6/16/2026', 5000, { ModeOfPayment: 'UPI', 'Expense/Income': 'Income' }),
  ];

  assert.deepEqual(spendByPayment(data), [
    { name: 'Credit Card', value: 600 },
    { name: 'UPI', value: 200 },
  ]);
});

test('the year summary keeps the needs total so wants can be everything else spent', () => {
  const cycles = getYearCycles('fy', 2026);
  const data = [
    row('4/20/2026', 3000, { SalaryBifercationCat: 'Needs' }),
    row('4/21/2026', 2000, { SalaryBifercationCat: 'Trips' }),
    row('4/22/2026', 500, { SalaryBifercationCat: 'Wants', Minus: 200, Effective: 300 }),
  ];

  const year = summarizeYear(summarizeCycles(cycles, data, data, now));
  assert.equal(year.needs, 3000);
  assert.equal(year.spend, 5300);
  assert.equal(year.spend - year.needs, 2300);
});
