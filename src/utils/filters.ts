import type { TransactionData } from '../types/transaction';
import { parseTransactionDate } from './dates';

export type TypeFilter = 'all' | 'Expense' | 'Income';

export interface TransactionFilters {
  type: TypeFilter;
  categories: string[];
  payments: string[];
  buckets: string[];
  search: string;
  minAmount: number | null;
  maxAmount: number | null;
}

export const EMPTY_FILTERS: TransactionFilters = {
  type: 'all',
  categories: [],
  payments: [],
  buckets: [],
  search: '',
  minAmount: null,
  maxAmount: null,
};

export interface FilterOptions {
  categories: string[];
  payments: string[];
  buckets: string[];
}

// The amount that matters for a row: income as entered, expense after any split.
export function amountOf(transaction: TransactionData): number {
  return transaction['Expense/Income'] === 'Income' ? transaction.Amount : transaction.Effective;
}

// Counts how many filters are switched on.
export function countActiveFilters(filters: TransactionFilters): number {
  let count = 0;
  if (filters.type !== 'all') count += 1;
  if (filters.categories.length > 0) count += 1;
  if (filters.payments.length > 0) count += 1;
  if (filters.buckets.length > 0) count += 1;
  if (filters.search.trim() !== '') count += 1;
  if (filters.minAmount !== null) count += 1;
  if (filters.maxAmount !== null) count += 1;
  return count;
}

// Keeps only the transactions that match every active filter.
export function applyFilters(
  transactions: TransactionData[],
  filters: TransactionFilters
): TransactionData[] {
  const searchText = filters.search.trim().toLowerCase();

  return transactions.filter((transaction) => {
    if (filters.type !== 'all' && transaction['Expense/Income'] !== filters.type) {
      return false;
    }
    if (filters.categories.length > 0 && !filters.categories.includes(transaction.Category)) {
      return false;
    }
    if (filters.payments.length > 0 && !filters.payments.includes(transaction.ModeOfPayment)) {
      return false;
    }
    if (filters.buckets.length > 0 && !filters.buckets.includes(transaction.SalaryBifercationCat)) {
      return false;
    }

    const amount = amountOf(transaction);
    if (filters.minAmount !== null && amount < filters.minAmount) {
      return false;
    }
    if (filters.maxAmount !== null && amount > filters.maxAmount) {
      return false;
    }

    if (searchText !== '') {
      const haystack = [
        transaction.Message,
        transaction.Category,
        transaction.ModeOfPayment,
        transaction.SalaryBifercationCat,
      ]
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(searchText)) {
        return false;
      }
    }

    return true;
  });
}

// Sorted list of the distinct non-empty values.
function distinctValues(values: string[]): string[] {
  return Array.from(new Set(values.filter((value) => value && value.trim() !== ''))).sort((a, b) =>
    a.localeCompare(b)
  );
}

// Builds the choices shown in the filter dropdowns from the data itself.
export function getFilterOptions(transactions: TransactionData[]): FilterOptions {
  return {
    categories: distinctValues(transactions.map((transaction) => transaction.Category)),
    payments: distinctValues(transactions.map((transaction) => transaction.ModeOfPayment)),
    buckets: distinctValues(transactions.map((transaction) => transaction.SalaryBifercationCat)),
  };
}

export type SortKey = 'newest' | 'oldest' | 'largest' | 'smallest';

export const SORT_OPTIONS: { value: SortKey; label: string }[] = [
  { value: 'newest', label: 'Newest first' },
  { value: 'oldest', label: 'Oldest first' },
  { value: 'largest', label: 'Largest amount' },
  { value: 'smallest', label: 'Smallest amount' },
];

// Sorts a copy of the list; rows with equal values keep the newest sheet row first.
export function sortTransactions(transactions: TransactionData[], sortKey: SortKey): TransactionData[] {
  const copy = transactions.slice().reverse();
  const dateOf = (transaction: TransactionData) => parseTransactionDate(transaction.Date).getTime();

  copy.sort((a, b) => {
    if (sortKey === 'newest') return dateOf(b) - dateOf(a);
    if (sortKey === 'oldest') return dateOf(a) - dateOf(b);
    if (sortKey === 'largest') return amountOf(b) - amountOf(a);
    return amountOf(a) - amountOf(b);
  });

  return copy;
}
