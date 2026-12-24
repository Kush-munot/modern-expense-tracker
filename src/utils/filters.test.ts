import test from 'node:test';
import assert from 'node:assert/strict';

import type { TransactionData } from '../types/transaction';
import {
  EMPTY_FILTERS,
  applyFilters,
  countActiveFilters,
  getFilterOptions,
  sortTransactions,
} from './filters';

function row(overrides: Partial<TransactionData>): TransactionData {
  return {
    Amount: 100,
    'Expense/Income': 'Expense',
    Date: '6/20/2026',
    ModeOfPayment: 'UPI',
    Category: 'Shopping',
    Message: 'shoes',
    SalaryBifercationCat: 'Wants',
    Minus: 0,
    Effective: 100,
    ...overrides,
  };
}

const data = [
  row({ Message: 'Swiggy dinner', Category: 'Food & Beverages', Amount: 500, Effective: 250, Minus: 250 }),
  row({ Message: 'Metro', Category: 'Transportation', ModeOfPayment: 'Cash', SalaryBifercationCat: 'Needs', Amount: 40, Effective: 40 }),
  row({ Message: 'Salary bonus', 'Expense/Income': 'Income', Category: 'Miscellaneous', Amount: 5000, Effective: 5000 }),
];

test('no filters keeps everything', () => {
  assert.equal(applyFilters(data, EMPTY_FILTERS).length, 3);
  assert.equal(countActiveFilters(EMPTY_FILTERS), 0);
});

test('filters by type, category, payment mode and bucket', () => {
  assert.equal(applyFilters(data, { ...EMPTY_FILTERS, type: 'Income' }).length, 1);
  assert.equal(applyFilters(data, { ...EMPTY_FILTERS, categories: ['Transportation'] }).length, 1);
  assert.equal(applyFilters(data, { ...EMPTY_FILTERS, payments: ['Cash'] }).length, 1);
  assert.equal(applyFilters(data, { ...EMPTY_FILTERS, buckets: ['Needs'] }).length, 1);
});

test('selecting several values in one filter matches any of them', () => {
  const result = applyFilters(data, { ...EMPTY_FILTERS, categories: ['Transportation', 'Food & Beverages'] });
  assert.equal(result.length, 2);
});

test('amount range uses the split amount for expenses and the full amount for income', () => {
  const result = applyFilters(data, { ...EMPTY_FILTERS, type: 'Expense', minAmount: 200 });
  assert.equal(result.length, 1);
  assert.equal(result[0].Message, 'Swiggy dinner');

  const noneAbove = applyFilters(data, { ...EMPTY_FILTERS, type: 'Expense', minAmount: 300 });
  assert.equal(noneAbove.length, 0);

  const bonus = applyFilters(data, { ...EMPTY_FILTERS, maxAmount: 6000, minAmount: 4000 });
  assert.equal(bonus.length, 1);
});

test('search ignores case and looks at note, category, payment mode and bucket', () => {
  assert.equal(applyFilters(data, { ...EMPTY_FILTERS, search: 'SWIGGY' }).length, 1);
  assert.equal(applyFilters(data, { ...EMPTY_FILTERS, search: 'transport' }).length, 1);
  assert.equal(applyFilters(data, { ...EMPTY_FILTERS, search: 'cash' }).length, 1);
  assert.equal(applyFilters(data, { ...EMPTY_FILTERS, search: '   ' }).length, 3);
});

test('counts each active filter once', () => {
  const filters = { ...EMPTY_FILTERS, categories: ['A', 'B'], search: 'x', minAmount: 10 };
  assert.equal(countActiveFilters(filters), 3);
});

test('filter options come from the data, sorted and without blanks', () => {
  const options = getFilterOptions([...data, row({ Category: '', ModeOfPayment: 'Credit Card' })]);
  assert.deepEqual(options.categories, ['Food & Beverages', 'Miscellaneous', 'Transportation']);
  assert.deepEqual(options.payments, ['Cash', 'Credit Card', 'UPI']);
});

test('sort orders by date or amount and keeps the newest sheet row first on ties', () => {
  const items = [
    row({ Message: 'first', Date: '6/10/2026', Effective: 10, Amount: 10 }),
    row({ Message: 'second', Date: '6/12/2026', Effective: 30, Amount: 30 }),
    row({ Message: 'third', Date: '6/12/2026', Effective: 20, Amount: 20 }),
  ];

  assert.deepEqual(sortTransactions(items, 'newest').map((item) => item.Message), ['third', 'second', 'first']);
  assert.deepEqual(sortTransactions(items, 'largest').map((item) => item.Message), ['second', 'third', 'first']);
  assert.deepEqual(sortTransactions(items, 'smallest').map((item) => item.Message), ['first', 'third', 'second']);
  assert.equal(sortTransactions(items, 'oldest')[0].Message, 'first');
  assert.equal(items[0].Message, 'first');
});
