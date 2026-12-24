import { TransactionData } from '../types/transaction';

const DEFAULT_AVERAGE_DAILY_EXPENSE_DAYS = 30;

export function calculateAverageDailyExpense(
  transactions: TransactionData[],
  days: number = DEFAULT_AVERAGE_DAILY_EXPENSE_DAYS
): number {
  const totalEligibleExpenses = transactions
    .filter((transaction) => transaction['Expense/Income'] === 'Expense' && !isSavedOutflow(transaction))
    .reduce((sum, transaction) => sum + transaction.Effective, 0);

  return totalEligibleExpenses / Math.max(days, 1);
}

// True for an expense row tagged with the Savings bucket, such as a fixed deposit made on salary day.
export function isSavingsExpense(transaction: TransactionData): boolean {
  return transaction['Expense/Income'] === 'Expense' && transaction.SalaryBifercationCat === 'Savings';
}

// True for an expense row that moves money into investments (and is not tagged as Savings).
export function isInvestmentExpense(transaction: TransactionData): boolean {
  return (
    transaction['Expense/Income'] === 'Expense' &&
    transaction.Category === 'Investments' &&
    !isSavingsExpense(transaction)
  );
}

// True for any expense row that is saved or invested instead of spent.
export function isSavedOutflow(transaction: TransactionData): boolean {
  return isSavingsExpense(transaction) || isInvestmentExpense(transaction);
}

// Total spent on real expenses; money put into savings or investments is left out.
export function sumSpend(transactions: TransactionData[]): number {
  return transactions
    .filter((transaction) => transaction['Expense/Income'] === 'Expense' && !isSavedOutflow(transaction))
    .reduce((sum, transaction) => sum + transaction.Effective, 0);
}

// Total spent (not saved or invested) in one salary bucket, using the amount left after any split.
export function sumSpendInBucket(transactions: TransactionData[], bucket: string): number {
  return transactions
    .filter(
      (transaction) =>
        transaction['Expense/Income'] === 'Expense' &&
        !isSavedOutflow(transaction) &&
        transaction.SalaryBifercationCat === bucket
    )
    .reduce((sum, transaction) => sum + transaction.Effective, 0);
}

// Total moved into investments.
export function sumInvested(transactions: TransactionData[]): number {
  return transactions.filter(isInvestmentExpense).reduce((sum, transaction) => sum + transaction.Effective, 0);
}

// Total put into the Savings bucket, such as fixed deposits.
export function sumSavings(transactions: TransactionData[]): number {
  return transactions.filter(isSavingsExpense).reduce((sum, transaction) => sum + transaction.Effective, 0);
}

// Total of the income rows, not counting the base salary.
export function sumIncomeRows(transactions: TransactionData[]): number {
  return transactions
    .filter((transaction) => transaction['Expense/Income'] === 'Income')
    .reduce((sum, transaction) => sum + transaction.Amount, 0);
}

// Share of income that was not spent, so savings and investments count as saved.
export function calculateSavingsRate(totalIncome: number, spend: number): number {
  return totalIncome > 0 ? ((totalIncome - spend) / totalIncome) * 100 : 0;
}
