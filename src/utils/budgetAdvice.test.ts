import test from 'node:test';
import assert from 'node:assert/strict';

import type { TransactionData } from '../types/transaction';
import { BUDGET_TARGETS, buildBudgetCheck } from './budgetAdvice';

function row(overrides: Partial<TransactionData>): TransactionData {
  return {
    Amount: 0,
    'Expense/Income': 'Expense',
    Date: '6/20/2026',
    ModeOfPayment: 'UPI',
    Category: 'Miscellaneous',
    Message: 'item',
    SalaryBifercationCat: 'Needs',
    Minus: 0,
    Effective: 0,
    ...overrides,
  };
}

const FD = { Category: 'Investments', SalaryBifercationCat: 'Savings' };
const SIP = { Category: 'Investments', SalaryBifercationCat: 'Investments' };

test('targets are 50% saved or invested, 35% needs and 15% wants', () => {
  assert.deepEqual(BUDGET_TARGETS, { needs: 35, wants: 15, saved: 50 });
});

test('fixed deposits, investments and the leftover add up to the saved share', () => {
  const check = buildBudgetCheck(
    [
      row({ Amount: 30000, Effective: 30000, ...FD }),
      row({ Amount: 15000, Effective: 15000, ...SIP }),
      row({ Amount: 30000, Effective: 30000, SalaryBifercationCat: 'Needs' }),
      row({ Amount: 10000, Effective: 10000, SalaryBifercationCat: 'Wants' }),
    ],
    100000
  );

  assert.equal(check.fdPercent, 30);
  assert.equal(check.investedPercent, 15);
  assert.equal(check.needsPercent, 30);
  assert.equal(check.wantsPercent, 10);
  assert.equal(check.leftoverPercent, 15);
  assert.equal(check.savedPercent, 60);
  assert.equal(check.fdPercent + check.investedPercent + check.leftoverPercent, check.savedPercent);
  assert.deepEqual(check.advice, []);
});

test('a fixed deposit is saved even when its category is not Investments', () => {
  const check = buildBudgetCheck(
    [row({ Amount: 20000, Effective: 20000, Category: 'Miscellaneous', SalaryBifercationCat: 'Savings' })],
    100000
  );

  assert.equal(check.fdAmount, 20000);
  assert.equal(check.needsPercent, 0);
  assert.equal(check.savedPercent, 100);
});

test('parents fund, trips and untagged spending all count as wants', () => {
  const check = buildBudgetCheck(
    [
      row({ Amount: 8000, Effective: 8000, SalaryBifercationCat: 'Parents Fund' }),
      row({ Amount: 12000, Effective: 12000, SalaryBifercationCat: 'Trips' }),
      row({ Amount: 5000, Effective: 5000, SalaryBifercationCat: '' }),
      row({ Amount: 2000, Effective: 2000, SalaryBifercationCat: 'Wants' }),
      row({ Amount: 10000, Effective: 10000, SalaryBifercationCat: 'Needs' }),
    ],
    100000
  );

  assert.equal(check.wantsPercent, 27);
  assert.equal(check.needsPercent, 10);
  assert.equal(check.savedPercent, 63);
});

test('a split expense counts only the amount left after the split', () => {
  const check = buildBudgetCheck(
    [
      row({ Amount: 10000, Effective: 6000, Minus: 4000, SalaryBifercationCat: 'Needs' }),
      row({ Amount: 5000, Effective: 2000, Minus: 3000, SalaryBifercationCat: 'Trips' }),
      row({ Amount: 40000, Effective: 30000, Minus: 10000, ...FD }),
    ],
    100000
  );

  assert.equal(check.needsPercent, 6);
  assert.equal(check.wantsPercent, 2);
  assert.equal(check.fdAmount, 30000);
  assert.equal(check.leftoverAmount, 62000);
  assert.equal(check.savedPercent, 92);
});

test('saved share below 50% gives a note, and overspending gives an error first', () => {
  const low = buildBudgetCheck([row({ Amount: 60000, Effective: 60000, SalaryBifercationCat: 'Trips' })], 100000);
  assert.equal(low.savedPercent, 40);
  assert.equal(low.advice[0].title, 'Wants are above target');
  assert.ok(low.advice.some((item) => item.level === 'info' && /below target/.test(item.title)));

  const over = buildBudgetCheck(
    [
      row({ Amount: 70000, Effective: 70000, SalaryBifercationCat: 'Needs', Category: 'Food & Beverages' }),
      row({ Amount: 40000, Effective: 40000, SalaryBifercationCat: 'Wants', Category: 'Shopping' }),
    ],
    100000
  );
  assert.equal(over.savedPercent, -10);
  assert.equal(over.leftoverAmount, -10000);
  assert.equal(over.advice.length, 3);
  assert.equal(over.advice[0].level, 'error');
  assert.equal(over.advice[1].level, 'warning');
});

test('needs above 35% and wants above 15% each give a warning', () => {
  const check = buildBudgetCheck(
    [
      row({ Amount: 36000, Effective: 36000, SalaryBifercationCat: 'Needs' }),
      row({ Amount: 16000, Effective: 16000, SalaryBifercationCat: 'Wants' }),
    ],
    100000
  );

  const titles = check.advice.map((item) => item.title);
  assert.ok(titles.includes('Needs are running high'));
  assert.ok(titles.includes('Wants are above target'));
});

test('income entries raise the income the shares are measured against', () => {
  const check = buildBudgetCheck(
    [
      row({ Amount: 50000, Effective: 50000, SalaryBifercationCat: 'Needs' }),
      row({ Amount: 100000, Effective: 100000, 'Expense/Income': 'Income' }),
    ],
    100000
  );

  assert.equal(check.needsPercent, 25);
});

test('no income at all gives zero shares and no division errors', () => {
  const check = buildBudgetCheck([row({ Amount: 500, Effective: 500 })], 0);
  assert.equal(check.needsPercent, 0);
  assert.equal(check.savedPercent, 0);
  assert.deepEqual(check.advice, []);
});
