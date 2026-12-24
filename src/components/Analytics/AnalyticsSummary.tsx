import React from 'react';
import { Badge } from '@astryxdesign/core/Badge';
import { Card } from '@astryxdesign/core/Card';
import { Grid } from '@astryxdesign/core/Grid';
import { Heading } from '@astryxdesign/core/Heading';
import { HStack } from '@astryxdesign/core/HStack';
import { VStack } from '@astryxdesign/core/VStack';
import { TransactionData, BASE_MONTHLY_INCOME } from '../../types/transaction';
import {
  calculateAverageDailyExpense,
  calculateSavingsRate,
  isSavedOutflow,
  sumIncomeRows,
  sumInvested,
  sumSavings,
  sumSpend,
} from '../../utils/analytics';
import { formatPercent, formatRupees } from '../../utils/format';
import { KpiTile } from '../Dashboard/KpiTile';

interface AnalyticsSummaryProps {
  transactions: TransactionData[];
  baseIncome?: number;
  periodDays?: number;
}

const MAIN_PAYMENT_MODES = ['Credit Card', 'UPI', 'Cash'];
const SAVINGS_TARGET = 20;

const AnalyticsSummary: React.FC<AnalyticsSummaryProps> = ({
  transactions,
  baseIncome = BASE_MONTHLY_INCOME,
  periodDays = 30,
}) => {
  const analytics = React.useMemo(() => {
    const additionalIncome = sumIncomeRows(transactions);
    const totalExpenses = sumSpend(transactions);
    const invested = sumInvested(transactions);
    const savings = sumSavings(transactions);

    const totalIncome = baseIncome + additionalIncome;
    const netBalance = totalIncome - totalExpenses - invested - savings;
    const savingsRate = calculateSavingsRate(totalIncome, totalExpenses);

    const categoryExpenses = transactions
      .filter((transaction) => transaction['Expense/Income'] === 'Expense' && !isSavedOutflow(transaction))
      .reduce((acc, transaction) => {
        acc[transaction.Category] = (acc[transaction.Category] || 0) + transaction.Effective;
        return acc;
      }, {} as Record<string, number>);

    const topExpenseCategory = Object.entries(categoryExpenses).sort(([, a], [, b]) => b - a)[0];

    const largestExpense = transactions
      .filter((transaction) => transaction['Expense/Income'] === 'Expense' && !isSavedOutflow(transaction))
      .reduce<TransactionData | null>(
        (largest, transaction) => (largest === null || transaction.Effective > largest.Effective ? transaction : largest),
        null
      );

    const paymentMethods = transactions
      .filter((transaction) => transaction['Expense/Income'] === 'Expense')
      .reduce((acc, transaction) => {
        acc[transaction.ModeOfPayment] = (acc[transaction.ModeOfPayment] || 0) + transaction.Effective;
        return acc;
      }, {} as Record<string, number>);

    const extraModes = Object.keys(paymentMethods)
      .filter((mode) => mode && !MAIN_PAYMENT_MODES.includes(mode))
      .sort();

    return {
      totalIncome,
      additionalIncome,
      totalExpenses,
      invested,
      savings,
      netBalance,
      topExpenseCategory,
      largestExpense,
      paymentMethods,
      paymentModes: [...MAIN_PAYMENT_MODES, ...extraModes],
      avgDailyExpense: calculateAverageDailyExpense(transactions, periodDays),
      transactionCount: transactions.length,
      savingsRate,
    };
  }, [transactions, baseIncome, periodDays]);

  const incomeHint =
    analytics.additionalIncome > 0
      ? `${formatRupees(baseIncome)} salary + ${formatRupees(analytics.additionalIncome)} extra`
      : 'Base salary';

  return (
    <VStack gap={3}>
      <Grid columns={{ minWidth: 240, repeat: 'fit' }} gap={3}>
        <KpiTile label="Income" value={formatRupees(analytics.totalIncome)} hint={incomeHint} />
        <KpiTile label="Expenses" value={formatRupees(analytics.totalExpenses)} hint="Without savings and investments" />
        <KpiTile
          label="Net balance"
          value={formatRupees(analytics.netBalance)}
          hint="Left after spending, investments and FDs"
          badge={analytics.netBalance >= 0 ? { label: 'Positive', variant: 'success' } : { label: 'Overspent', variant: 'error' }}
        />
        <KpiTile
          label="Savings rate"
          value={formatPercent(analytics.savingsRate, 1)}
          hint="Income not spent: FDs, investments and what is left"
          badge={
            analytics.savingsRate >= SAVINGS_TARGET
              ? { label: `Above ${SAVINGS_TARGET}% target`, variant: 'success' }
              : { label: `Below ${SAVINGS_TARGET}% target`, variant: 'error' }
          }
        />
      </Grid>

      <Grid columns={{ minWidth: 240, repeat: 'fit' }} gap={3}>
        {analytics.paymentModes.map((mode) => (
          <KpiTile
            key={mode}
            label={`${mode} spend`}
            value={formatRupees(analytics.paymentMethods[mode] || 0)}
            hint={`Paid with ${mode} in this period, after splits`}
          />
        ))}
      </Grid>

      <Card>
        <VStack gap={2}>
          <Heading level={3}>Key insights</Heading>
          <HStack gap={2} wrap="wrap">
            <Badge
              label={`Top category: ${analytics.topExpenseCategory ? `${analytics.topExpenseCategory[0]} ${formatRupees(analytics.topExpenseCategory[1])}` : 'none yet'}`}
              variant="red"
            />
            {analytics.largestExpense ? (
              <Badge
                label={`Largest: ${formatRupees(analytics.largestExpense.Effective)} ${analytics.largestExpense.Message || analytics.largestExpense.Category}`}
                variant="orange"
              />
            ) : null}
            <Badge label={`Average daily spend: ${formatRupees(analytics.avgDailyExpense)}`} variant="neutral" />
            <Badge label={`Invested: ${formatRupees(analytics.invested)}`} variant="blue" />
            <Badge label={`Saved in FDs: ${formatRupees(analytics.savings)}`} variant="green" />
            <Badge label={`Transactions: ${analytics.transactionCount}`} variant="neutral" />
          </HStack>
        </VStack>
      </Card>
    </VStack>
  );
};

export default AnalyticsSummary;
