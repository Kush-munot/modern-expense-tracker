import test from 'node:test';
import assert from 'node:assert/strict';

import { transactionsToCsv } from './exportCsv';
import { formatChange, formatCompactRupees, formatRupees } from './format';
import { normalizeTransactions } from './normalize';
import { DEFAULT_VIEW, searchToView, viewToSearch } from './viewState';

test('the default view writes an empty query string', () => {
  assert.equal(viewToSearch(DEFAULT_VIEW), '');
  assert.deepEqual(searchToView(''), DEFAULT_VIEW);
});

test('a view survives a round trip through the URL', () => {
  const view = {
    ...DEFAULT_VIEW,
    tab: 'transactions' as const,
    period: 'custom' as const,
    customStart: '2026-01-01',
    customEnd: '2026-03-31',
    sort: 'largest' as const,
    filters: {
      type: 'Expense' as const,
      categories: ['Food & Beverages', 'Travel'],
      payments: ['UPI'],
      buckets: ['Needs'],
      search: 'swiggy',
      minAmount: 100,
      maxAmount: null,
    },
  };

  assert.deepEqual(searchToView(viewToSearch(view)), view);
});

test('unknown or broken URL values fall back to the defaults', () => {
  const view = searchToView('?tab=nope&period=forever&sort=random&type=x&from=yesterday&min=abc&y=12');
  assert.equal(view.tab, 'overview');
  assert.equal(view.period, 'current-cycle');
  assert.equal(view.sort, 'newest');
  assert.equal(view.filters.type, 'all');
  assert.equal(view.customStart, '');
  assert.equal(view.filters.minAmount, null);
  assert.equal(view.yearStart, null);
});

test('year choice is kept in the URL', () => {
  const view = { ...DEFAULT_VIEW, tab: 'yearly' as const, yearKind: 'calendar' as const, yearStart: 2025 };
  assert.deepEqual(searchToView(viewToSearch(view)), view);
});

test('normalize drops broken rows and fills in missing numbers', () => {
  const rows = normalizeTransactions([
    { Amount: '1,200', 'Expense/Income': 'expense', Date: '6/20/2026', Minus: '200', Category: ' Shopping ' },
    { Amount: 50, Date: 'not a date' },
    null,
    { Amount: 900, 'Expense/Income': 'Income', Date: '6/21/2026', Effective: 900 },
  ]);

  assert.equal(rows.length, 2);
  assert.equal(rows[0].Amount, 1200);
  assert.equal(rows[0].Effective, 1000);
  assert.equal(rows[0].Category, 'Shopping');
  assert.equal(rows[0]['Expense/Income'], 'Expense');
  assert.equal(rows[1]['Expense/Income'], 'Income');
  assert.deepEqual(normalizeTransactions({ error: 'bad' }), []);
});

test('rupee formatting uses Indian grouping and short chart labels', () => {
  assert.equal(formatRupees(125000), '₹1,25,000');
  assert.equal(formatRupees(-1500), '-₹1,500');
  assert.equal(formatCompactRupees(125000), '₹1.3L');
  assert.equal(formatCompactRupees(45000), '₹45k');
  assert.equal(formatCompactRupees(950), '₹950');
  assert.equal(formatChange(null), '-');
  assert.equal(formatChange(12.4), '+12%');
});

test('CSV quotes cells and neutralises notes that start like a spreadsheet formula', () => {
  const csv = transactionsToCsv([
    {
      Amount: 100,
      'Expense/Income': 'Expense',
      Date: '6/20/2026',
      ModeOfPayment: 'UPI',
      Category: 'Shopping',
      Message: '=HYPERLINK("http://x")',
      SalaryBifercationCat: 'Wants',
      Minus: 20,
      Effective: 80,
    },
  ]);

  const lines = csv.split('\n');
  assert.equal(lines[0], '"Date","Type","Note","Category","Payment","Bucket","Amount","Split","Effective"');
  assert.ok(lines[1].startsWith('"2026-06-20","Expense","\'=HYPERLINK(""http://x"")"'));
  assert.ok(lines[1].endsWith('"100","20","80"'));
});
