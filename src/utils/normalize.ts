import type { TransactionData } from '../types/transaction';

// Reads a number from a sheet cell, treating blanks and bad values as 0.
function toNumber(value: unknown): number {
  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : 0;
  }
  const parsed = Number(String(value ?? '').replace(/,/g, '').trim());
  return Number.isFinite(parsed) ? parsed : 0;
}

// Reads a text cell and trims it.
function toText(value: unknown): string {
  return String(value ?? '').trim();
}

// Cleans the rows that come back from the sheet so the dashboard never sees NaN or odd types.
export function normalizeTransactions(raw: unknown): TransactionData[] {
  if (!Array.isArray(raw)) {
    return [];
  }

  const rows: TransactionData[] = [];

  raw.forEach((item) => {
    if (!item || typeof item !== 'object') {
      return;
    }

    const record = item as Record<string, unknown>;
    const date = toText(record.Date);
    if (date === '' || Number.isNaN(new Date(date).getTime())) {
      return;
    }

    const amount = toNumber(record.Amount);
    const split = toNumber(record.Minus);
    const hasEffective = record.Effective !== undefined && toText(record.Effective) !== '';
    const isIncome = toText(record['Expense/Income']).toLowerCase() === 'income';

    rows.push({
      Amount: amount,
      'Expense/Income': isIncome ? 'Income' : 'Expense',
      Date: date,
      ModeOfPayment: toText(record.ModeOfPayment),
      Category: toText(record.Category),
      Message: toText(record.Message),
      SalaryBifercationCat: toText(record.SalaryBifercationCat),
      Minus: split,
      Effective: hasEffective ? toNumber(record.Effective) : amount - split,
    });
  });

  return rows;
}
