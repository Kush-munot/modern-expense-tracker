"use client"
import React from 'react';
import { Button } from '@astryxdesign/core/Button';
import { Dialog, DialogHeader } from '@astryxdesign/core/Dialog';
import { Grid } from '@astryxdesign/core/Grid';
import { HStack } from '@astryxdesign/core/HStack';
import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl';
import { Selector } from '@astryxdesign/core/Selector';
import { Text } from '@astryxdesign/core/Text';
import { TextInput } from '@astryxdesign/core/TextInput';
import { VStack } from '@astryxdesign/core/VStack';
import { formatRupees } from '../../utils/format';

export type TransactionKind = 'Income' | 'Expense';

export interface AddTransactionFormValues {
  transactionType: TransactionKind;
  category: string;
  paymentMethod: string;
  salaryCategory: string;
  amount: string;
  splitAmount: string;
  message: string;
}

export interface AddTransactionSubmission {
  transactionType: TransactionKind;
  category: string;
  paymentMethod: string;
  salaryCategory: string;
  amount: number;
  splitAmount: number;
  message: string;
}

export const DEFAULT_FORM_VALUES: AddTransactionFormValues = {
  transactionType: 'Expense',
  category: '',
  paymentMethod: 'UPI',
  salaryCategory: 'Needs',
  amount: '',
  splitAmount: '',
  message: '',
};

interface AddTransactionDialogProps {
  isOpen: boolean;
  initialValues: AddTransactionFormValues;
  categories: string[];
  paymentModes: string[];
  buckets: string[];
  onClose: () => void;
  // Saves the transaction and returns true when it worked, so the dialog knows whether to close.
  onSubmit: (submission: AddTransactionSubmission) => Promise<boolean>;
}

// Keeps digits and one decimal point.
function cleanNumberText(text: string): string {
  const stripped = text.replace(/[^0-9.]/g, '');
  const firstDot = stripped.indexOf('.');
  if (firstDot === -1) {
    return stripped;
  }
  return `${stripped.slice(0, firstDot + 1)}${stripped.slice(firstDot + 1).replace(/\./g, '')}`;
}

// Turns number text into a number, treating blanks as 0.
function toNumber(text: string): number {
  const parsed = parseFloat(text);
  return Number.isFinite(parsed) ? parsed : 0;
}

interface FormBodyProps extends Omit<AddTransactionDialogProps, 'isOpen' | 'initialValues'> {
  initialValues: AddTransactionFormValues;
}

// The form itself. It is mounted fresh each time the dialog opens, so it always starts from the initial values.
function AddTransactionForm({ initialValues, categories, paymentModes, buckets, onClose, onSubmit }: FormBodyProps) {
  const [values, setValues] = React.useState<AddTransactionFormValues>(initialValues);
  const [showErrors, setShowErrors] = React.useState(false);

  const update = (patch: Partial<AddTransactionFormValues>) => setValues((current) => ({ ...current, ...patch }));

  const amount = toNumber(values.amount);
  const splitAmount = toNumber(values.splitAmount);
  const isExpense = values.transactionType === 'Expense';

  const amountError = amount <= 0 ? 'Enter an amount above 0' : null;
  const categoryError = values.category === '' ? 'Pick a category' : null;
  const splitError = splitAmount > amount ? 'Split cannot be more than the amount' : null;

  const handleSubmit = async () => {
    if (amountError || categoryError || splitError) {
      setShowErrors(true);
      return;
    }

    const saved = await onSubmit({
      transactionType: values.transactionType,
      category: values.category,
      paymentMethod: values.paymentMethod,
      salaryCategory: values.salaryCategory,
      amount,
      splitAmount,
      message: values.message.trim(),
    });

    if (saved) {
      onClose();
    }
  };

  return (
    <VStack gap={3}>
      <SegmentedControl
        label="Income or expense"
        layout="fill"
        value={values.transactionType}
        onChange={(value) => update({ transactionType: value as TransactionKind })}
      >
        <SegmentedControlItem value="Expense" label="Expense" />
        <SegmentedControlItem value="Income" label="Income" />
      </SegmentedControl>

      <Grid columns={2} gap={3}>
        <TextInput
          label="Amount"
          description="Total you paid"
          placeholder="0"
          value={values.amount}
          onChange={(value) => update({ amount: cleanNumberText(value) })}
          onEnter={() => void handleSubmit()}
          status={showErrors && amountError ? { type: 'error', message: amountError } : undefined}
        />
        <TextInput
          label="Split amount"
          placeholder="0"
          description="Share others owe you"
          value={values.splitAmount}
          onChange={(value) => update({ splitAmount: cleanNumberText(value) })}
          status={showErrors && splitError ? { type: 'error', message: splitError } : undefined}
        />
      </Grid>

      {isExpense && splitAmount > 0 && splitAmount <= amount ? (
        <Text type="supporting" color="secondary" hasTabularNumbers>
          Counted as {formatRupees(amount - splitAmount)} after the split.
        </Text>
      ) : null}

      <Selector
        label="Category"
        placeholder="Pick a category"
        value={values.category || undefined}
        options={categories}
        onChange={(value) => update({ category: value ?? '' })}
        status={showErrors && categoryError ? { type: 'error', message: categoryError } : undefined}
      />

      <Grid columns={2} gap={3}>
        <Selector
          label="Payment"
          value={values.paymentMethod || undefined}
          options={paymentModes}
          onChange={(value) => update({ paymentMethod: value ?? '' })}
        />
        <Selector
          label="Bucket"
          value={values.salaryCategory || undefined}
          options={buckets}
          onChange={(value) => update({ salaryCategory: value ?? '' })}
        />
      </Grid>

      <TextInput
        label="Note"
        placeholder="What was it for?"
        value={values.message}
        onChange={(value) => update({ message: value })}
        onEnter={() => void handleSubmit()}
      />

      <HStack justify="end" gap={2}>
        <Button label="Cancel" variant="ghost" onClick={onClose} />
        <Button label="Add transaction" variant="primary" clickAction={handleSubmit} />
      </HStack>
    </VStack>
  );
}

// The Add transaction dialog. Saved transactions get today's date.
export function AddTransactionDialog({ isOpen, initialValues, onClose, ...formProps }: AddTransactionDialogProps) {
  return (
    <Dialog isOpen={isOpen} onOpenChange={(next) => (next ? undefined : onClose())} width={480} purpose="form">
      <DialogHeader
        title="Add transaction"
        subtitle="Saved with today's date."
        onOpenChange={(next) => (next ? undefined : onClose())}
      />
      {isOpen ? <AddTransactionForm initialValues={initialValues} onClose={onClose} {...formProps} /> : null}
    </Dialog>
  );
}
