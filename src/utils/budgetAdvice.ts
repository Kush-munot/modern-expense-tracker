import type { TransactionData } from '../types/transaction';
import {
  calculateSavingsRate,
  isSavedOutflow,
  sumIncomeRows,
  sumInvested,
  sumSavings,
  sumSpend,
  sumSpendInBucket,
} from './analytics';

// Share of income: at least half is saved or invested, at most 35% needs and 15% wants.
export const BUDGET_TARGETS = { needs: 35, wants: 15, saved: 50 };

const FOOD_SHARE_LIMIT = 15;
const SHOPPING_SHARE_LIMIT = 10;
const MAX_ADVICE = 3;

export type AdviceLevel = 'error' | 'warning' | 'info';

export interface BudgetAdvice {
  level: AdviceLevel;
  title: string;
  message: string;
}

export interface BudgetCheck {
  income: number;
  needsPercent: number;
  wantsPercent: number;
  // Everything saved or invested: fixed deposits, investments and what is left over.
  savedPercent: number;
  fdAmount: number;
  fdPercent: number;
  investedAmount: number;
  investedPercent: number;
  leftoverAmount: number;
  leftoverPercent: number;
  advice: BudgetAdvice[];
}

const LEVEL_ORDER: Record<AdviceLevel, number> = { error: 3, warning: 2, info: 1 };

// Sums what was spent in one category.
function sumCategory(transactions: TransactionData[], category: string): number {
  return transactions
    .filter(
      (transaction) =>
        transaction['Expense/Income'] === 'Expense' && !isSavedOutflow(transaction) && transaction.Category === category
    )
    .reduce((sum, transaction) => sum + transaction.Effective, 0);
}

// Splits income into needs, wants and saved (fixed deposits + investments + what is left),
// and lists the few warnings that matter most. All spending that is not in the Needs bucket
// (Wants, Parents Fund, Trips and untagged) counts as wants. Amounts are after any split.
export function buildBudgetCheck(transactions: TransactionData[], baseIncome: number): BudgetCheck {
  const income = baseIncome + sumIncomeRows(transactions);
  const toPercent = (amount: number) => (income > 0 ? (amount / income) * 100 : 0);

  const spend = sumSpend(transactions);
  const needs = sumSpendInBucket(transactions, 'Needs');
  const wants = spend - needs;
  const fdAmount = sumSavings(transactions);
  const investedAmount = sumInvested(transactions);
  const leftoverAmount = income - spend - fdAmount - investedAmount;

  const needsPercent = toPercent(needs);
  const wantsPercent = toPercent(wants);
  const savedPercent = calculateSavingsRate(income, spend);
  const foodPercent = toPercent(sumCategory(transactions, 'Food & Beverages'));
  const shoppingPercent = toPercent(sumCategory(transactions, 'Shopping'));

  const advice: BudgetAdvice[] = [];

  if (income > 0 && savedPercent < 0) {
    advice.push({
      level: 'error',
      title: 'Spending is above income',
      message: `Spending is ${Math.abs(savedPercent).toFixed(1)}% more than income in this period.`,
    });
  } else if (income > 0 && savedPercent < BUDGET_TARGETS.saved) {
    advice.push({
      level: 'info',
      title: 'Saved and invested is below target',
      message: `${savedPercent.toFixed(1)}% saved or invested against a ${BUDGET_TARGETS.saved}% target.`,
    });
  }

  if (needsPercent > BUDGET_TARGETS.needs) {
    advice.push({
      level: 'warning',
      title: 'Needs are running high',
      message: `Needs take ${needsPercent.toFixed(1)}% of income, target ${BUDGET_TARGETS.needs}%.`,
    });
  }

  if (wantsPercent > BUDGET_TARGETS.wants) {
    advice.push({
      level: 'warning',
      title: 'Wants are above target',
      message: `Wants take ${wantsPercent.toFixed(1)}% of income, target ${BUDGET_TARGETS.wants}%.`,
    });
  }

  if (foodPercent > FOOD_SHARE_LIMIT) {
    advice.push({
      level: 'info',
      title: 'Food spending is high',
      message: `Food takes ${foodPercent.toFixed(1)}% of income.`,
    });
  }

  if (shoppingPercent > SHOPPING_SHARE_LIMIT) {
    advice.push({
      level: 'info',
      title: 'Shopping is high',
      message: `Shopping takes ${shoppingPercent.toFixed(1)}% of income.`,
    });
  }

  advice.sort((a, b) => LEVEL_ORDER[b.level] - LEVEL_ORDER[a.level]);

  return {
    income,
    needsPercent,
    wantsPercent,
    savedPercent,
    fdAmount,
    fdPercent: toPercent(fdAmount),
    investedAmount,
    investedPercent: toPercent(investedAmount),
    leftoverAmount,
    leftoverPercent: toPercent(leftoverAmount),
    advice: advice.slice(0, MAX_ADVICE),
  };
}
