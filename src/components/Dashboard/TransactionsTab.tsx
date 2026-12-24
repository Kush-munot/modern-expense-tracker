'use client';

import React from 'react';
import { Badge } from '@astryxdesign/core/Badge';
import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { EmptyState } from '@astryxdesign/core/EmptyState';
import { Grid } from '@astryxdesign/core/Grid';
import { HStack } from '@astryxdesign/core/HStack';
import { Selector } from '@astryxdesign/core/Selector';
import { Table, pixel, proportional } from '@astryxdesign/core/Table';
import { Text } from '@astryxdesign/core/Text';
import { VStack } from '@astryxdesign/core/VStack';
import type { TransactionData } from '../../types/transaction';
import { sumIncomeRows, sumInvested, sumSavings, sumSpend } from '../../utils/analytics';
import { transactionsToCsv } from '../../utils/exportCsv';
import { SORT_OPTIONS, sortTransactions } from '../../utils/filters';
import type { SortKey } from '../../utils/filters';
import { formatDisplayDate, formatRupees } from '../../utils/format';
import { KpiTile } from './KpiTile';

const PAGE_SIZE = 50;

type TransactionRow = {
  id: string;
  date: string;
  note: string;
  category: string;
  payment: string;
  bucket: string;
  amount: number;
  split: number;
  isIncome: boolean;
};

interface TransactionsTabProps {
  transactions: TransactionData[];
  periodLabel: string;
  sort: SortKey;
  onSortChange: (sort: SortKey) => void;
}

// Saves the shown transactions as a CSV file.
function downloadCsv(transactions: TransactionData[], fileLabel: string) {
  const blob = new Blob([transactionsToCsv(transactions)], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `transactions-${fileLabel.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}

const columns = [
  { key: 'date', header: 'Date', width: pixel(120), renderCell: (row: TransactionRow) => <Text hasTabularNumbers>{formatDisplayDate(row.date)}</Text> },
  { key: 'note', header: 'Note', width: proportional(2), renderCell: (row: TransactionRow) => <Text maxLines={2}>{row.note || '-'}</Text> },
  { key: 'category', header: 'Category', width: proportional(1.5), renderCell: (row: TransactionRow) => <Text maxLines={1}>{row.category || '-'}</Text> },
  { key: 'payment', header: 'Payment', width: pixel(120), renderCell: (row: TransactionRow) => <Badge label={row.payment || '-'} variant="neutral" /> },
  { key: 'bucket', header: 'Bucket', width: pixel(140), renderCell: (row: TransactionRow) => <Badge label={row.bucket || '-'} variant="blue" /> },
  {
    key: 'amount',
    header: 'Amount',
    width: pixel(150),
    align: 'end' as const,
    renderCell: (row: TransactionRow) => (
      <VStack gap={0} hAlign="end">
        <Text weight="semibold" hasTabularNumbers color={row.isIncome ? 'accent' : 'primary'}>
          {row.isIncome ? '+' : '-'}
          {formatRupees(row.amount)}
        </Text>
        {row.split > 0 ? (
          <Text type="supporting" color="secondary" hasTabularNumbers>
            split {formatRupees(row.split)}
          </Text>
        ) : null}
      </VStack>
    ),
  },
];

// The filtered transactions as a sortable, paged table with a CSV export.
export function TransactionsTab({ transactions, periodLabel, sort, onSortChange }: TransactionsTabProps) {
  const [visibleCount, setVisibleCount] = React.useState(PAGE_SIZE);

  React.useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [transactions, sort]);

  const sorted = React.useMemo(() => sortTransactions(transactions, sort), [transactions, sort]);

  const rows: TransactionRow[] = React.useMemo(
    () =>
      sorted.slice(0, visibleCount).map((transaction, index) => {
        const isIncome = transaction['Expense/Income'] === 'Income';
        return {
          id: `${index}-${transaction.Date}-${transaction.Amount}`,
          date: transaction.Date,
          note: transaction.Message,
          category: transaction.Category,
          payment: transaction.ModeOfPayment,
          bucket: transaction.SalaryBifercationCat,
          amount: isIncome ? transaction.Amount : transaction.Effective,
          split: isIncome ? 0 : Number(transaction.Minus) || 0,
          isIncome,
        };
      }),
    [sorted, visibleCount]
  );

  const spend = sumSpend(transactions);
  const invested = sumInvested(transactions);
  const savings = sumSavings(transactions);
  const income = sumIncomeRows(transactions);

  return (
    <VStack gap={4}>
      <Grid columns={{ minWidth: 240, repeat: 'fit' }} gap={3}>
        <KpiTile label="Transactions" value={`${transactions.length}`} hint={periodLabel} />
        <KpiTile label="Spent" value={formatRupees(spend)} hint="Without savings and investments" />
        <KpiTile label="Invested" value={formatRupees(invested)} />
        <KpiTile label="Saved in FDs" value={formatRupees(savings)} hint="Savings bucket" />
        <KpiTile label="Income entries" value={formatRupees(income)} hint="Salary is not counted here" />
      </Grid>

      <Card>
        <VStack gap={3}>
          <HStack justify="between" align="end" gap={3} wrap="wrap">
            <Selector
              label="Sort by"
              width={220}
              value={sort}
              options={SORT_OPTIONS}
              onChange={(value) => value && onSortChange(value as SortKey)}
            />
            <Button
              label="Export CSV"
              variant="secondary"
              isDisabled={transactions.length === 0}
              onClick={() => downloadCsv(sorted, periodLabel)}
            />
          </HStack>

          {transactions.length === 0 ? (
            <EmptyState title="No transactions match" description="Try a different period or clear a filter." />
          ) : (
            <VStack gap={3}>
              <Table data={rows} columns={columns} idKey="id" density="compact" hasHover />
              <HStack justify="between" align="center" gap={3} wrap="wrap">
                <Text type="supporting" color="secondary">
                  Showing {Math.min(visibleCount, sorted.length)} of {sorted.length}
                </Text>
                {visibleCount < sorted.length ? (
                  <Button label={`Show ${PAGE_SIZE} more`} variant="secondary" onClick={() => setVisibleCount((count) => count + PAGE_SIZE)} />
                ) : null}
              </HStack>
            </VStack>
          )}
        </VStack>
      </Card>
    </VStack>
  );
}
