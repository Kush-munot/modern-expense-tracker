import type { TransactionData } from '../types/transaction';
import { formatDateKey, parseTransactionDate } from './dates';

const HEADERS = ['Date', 'Type', 'Note', 'Category', 'Payment', 'Bucket', 'Amount', 'Split', 'Effective'];

// Quotes a cell, and stops spreadsheet apps from running text that starts like a formula.
function toCell(value: string | number): string {
  let text = `${value}`;
  if (typeof value === 'string' && /^[=+\-@\t\r]/.test(text)) {
    text = `'${text}`;
  }
  return `"${text.replace(/"/g, '""')}"`;
}

// Turns transactions into CSV text, one row per transaction.
export function transactionsToCsv(transactions: TransactionData[]): string {
  const rows = transactions.map((transaction) =>
    [
      formatDateKey(parseTransactionDate(transaction.Date)),
      transaction['Expense/Income'],
      transaction.Message,
      transaction.Category,
      transaction.ModeOfPayment,
      transaction.SalaryBifercationCat,
      transaction.Amount,
      Number(transaction.Minus) || 0,
      transaction.Effective,
    ]
      .map(toCell)
      .join(',')
  );

  return [HEADERS.map(toCell).join(','), ...rows].join('\n');
}
