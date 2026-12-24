'use client';

import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import type { DateRange } from '@astryxdesign/core/DateRangeInput';
import { DateRangeInput } from '@astryxdesign/core/DateRangeInput';
import { HStack } from '@astryxdesign/core/HStack';
import { MultiSelector } from '@astryxdesign/core/MultiSelector';
import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl';
import { Selector } from '@astryxdesign/core/Selector';
import { TextInput } from '@astryxdesign/core/TextInput';
import { Token } from '@astryxdesign/core/Token';
import { VStack } from '@astryxdesign/core/VStack';
import type { FilterOptions, TransactionFilters, TypeFilter } from '../../utils/filters';
import { countActiveFilters, EMPTY_FILTERS } from '../../utils/filters';
import { formatRupees } from '../../utils/format';
import type { PeriodId } from '../../utils/periods';
import { PERIOD_OPTIONS } from '../../utils/periods';

interface FilterBarProps {
  period: PeriodId;
  customStart: string;
  customEnd: string;
  filters: TransactionFilters;
  options: FilterOptions;
  showPeriod: boolean;
  showSpendFilters: boolean;
  showAdvanced: boolean;
  onPeriodChange: (period: PeriodId) => void;
  onCustomRangeChange: (start: string, end: string) => void;
  onFiltersChange: (filters: TransactionFilters) => void;
}

interface ActiveChip {
  key: string;
  label: string;
  onRemove: () => void;
}

// Keeps digits only, so the amount boxes always hold a whole number.
function parseAmountText(text: string): number | null {
  const digits = text.replace(/[^0-9]/g, '');
  return digits === '' ? null : Number(digits);
}

// The period picker and the filter controls shared by the dashboard tabs.
export function FilterBar({
  period,
  customStart,
  customEnd,
  filters,
  options,
  showPeriod,
  showSpendFilters,
  showAdvanced,
  onPeriodChange,
  onCustomRangeChange,
  onFiltersChange,
}: FilterBarProps) {
  const update = (patch: Partial<TransactionFilters>) => onFiltersChange({ ...filters, ...patch });

  const customRange: DateRange | null =
    customStart && customEnd
      ? { start: customStart as DateRange['start'], end: customEnd as DateRange['end'] }
      : null;

  const visibleFilters: TransactionFilters = showAdvanced
    ? filters
    : { ...EMPTY_FILTERS, categories: filters.categories, payments: filters.payments, buckets: filters.buckets };
  const activeCount = showSpendFilters ? countActiveFilters(visibleFilters) : 0;

  const chips: ActiveChip[] = [];
  if (showAdvanced && filters.type !== 'all') {
    chips.push({ key: 'type', label: filters.type === 'Expense' ? 'Expenses only' : 'Income only', onRemove: () => update({ type: 'all' }) });
  }
  filters.categories.forEach((value) =>
    chips.push({ key: `cat-${value}`, label: value, onRemove: () => update({ categories: filters.categories.filter((item) => item !== value) }) })
  );
  filters.payments.forEach((value) =>
    chips.push({ key: `pay-${value}`, label: value, onRemove: () => update({ payments: filters.payments.filter((item) => item !== value) }) })
  );
  filters.buckets.forEach((value) =>
    chips.push({ key: `bkt-${value}`, label: value, onRemove: () => update({ buckets: filters.buckets.filter((item) => item !== value) }) })
  );
  if (showAdvanced && filters.search.trim() !== '') {
    chips.push({ key: 'q', label: `"${filters.search.trim()}"`, onRemove: () => update({ search: '' }) });
  }
  if (showAdvanced && filters.minAmount !== null) {
    chips.push({ key: 'min', label: `Min ${formatRupees(filters.minAmount)}`, onRemove: () => update({ minAmount: null }) });
  }
  if (showAdvanced && filters.maxAmount !== null) {
    chips.push({ key: 'max', label: `Max ${formatRupees(filters.maxAmount)}`, onRemove: () => update({ maxAmount: null }) });
  }

  return (
    <Card>
      <VStack gap={3}>
        {showPeriod ? (
          <HStack gap={3} wrap="wrap" align="end">
            <Selector
              label="Period"
              width={240}
              value={period}
              options={PERIOD_OPTIONS}
              onChange={(value) => value && onPeriodChange(value as PeriodId)}
            />
            {period === 'custom' ? (
              <DateRangeInput
                label="Dates"
                value={customRange}
                onChange={(range) => onCustomRangeChange(range ? range.start : '', range ? range.end : '')}
              />
            ) : null}
          </HStack>
        ) : null}

        {showSpendFilters ? (
          <HStack gap={3} wrap="wrap" align="end">
            <MultiSelector
              label="Category"
              width={220}
              placeholder="All categories"
              value={filters.categories}
              options={options.categories}
              hasSearch
              onChange={(value) => update({ categories: value })}
            />
            <MultiSelector
              label="Payment"
              width={180}
              placeholder="All modes"
              value={filters.payments}
              options={options.payments}
              onChange={(value) => update({ payments: value })}
            />
            <MultiSelector
              label="Bucket"
              width={180}
              placeholder="All buckets"
              value={filters.buckets}
              options={options.buckets}
              onChange={(value) => update({ buckets: value })}
            />
            {showAdvanced ? (
              <>
                <SegmentedControl label="Type" value={filters.type} onChange={(value) => update({ type: value as TypeFilter })}>
                  <SegmentedControlItem value="all" label="All" />
                  <SegmentedControlItem value="Expense" label="Expenses" />
                  <SegmentedControlItem value="Income" label="Income" />
                </SegmentedControl>
                <TextInput
                  label="Search"
                  type="search"
                  startIcon="search"
                  placeholder="Note, category, mode"
                  value={filters.search}
                  onChange={(value) => update({ search: value })}
                />
                <TextInput
                  label="Min amount"
                  size="md"
                  placeholder="Min ₹"
                  value={filters.minAmount === null ? '' : `${filters.minAmount}`}
                  onChange={(value) => update({ minAmount: parseAmountText(value) })}
                />
                <TextInput
                  label="Max amount"
                  size="md"
                  placeholder="Max ₹"
                  value={filters.maxAmount === null ? '' : `${filters.maxAmount}`}
                  onChange={(value) => update({ maxAmount: parseAmountText(value) })}
                />
              </>
            ) : null}
          </HStack>
        ) : null}

        {activeCount > 0 ? (
          <HStack gap={2} wrap="wrap" align="center">
            {chips.map((chip) => (
              <Token key={chip.key} label={chip.label} onRemove={chip.onRemove} />
            ))}
            <Button
              label="Clear filters"
              variant="ghost"
              size="sm"
              onClick={() =>
                onFiltersChange(showAdvanced ? EMPTY_FILTERS : { ...filters, categories: [], payments: [], buckets: [] })
              }
            />
          </HStack>
        ) : null}
      </VStack>
    </Card>
  );
}
