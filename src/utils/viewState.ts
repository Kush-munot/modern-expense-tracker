import { EMPTY_FILTERS } from './filters';
import type { SortKey, TransactionFilters, TypeFilter } from './filters';
import type { PeriodId, YearKind } from './periods';
import { PERIOD_OPTIONS } from './periods';

export type TabId = 'overview' | 'transactions' | 'yearly';

export interface ViewState {
  tab: TabId;
  period: PeriodId;
  customStart: string;
  customEnd: string;
  sort: SortKey;
  yearKind: YearKind;
  yearStart: number | null;
  filters: TransactionFilters;
}

export const DEFAULT_VIEW: ViewState = {
  tab: 'overview',
  period: 'current-cycle',
  customStart: '',
  customEnd: '',
  sort: 'newest',
  yearKind: 'fy',
  yearStart: null,
  filters: EMPTY_FILTERS,
};

const TABS: TabId[] = ['overview', 'transactions', 'yearly'];
const SORTS: SortKey[] = ['newest', 'oldest', 'largest', 'smallest'];
const TYPES: TypeFilter[] = ['all', 'Expense', 'Income'];
const DATE_KEY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

// Reads a number from the URL, or null when it is missing or not a number.
function readNumber(value: string | null): number | null {
  if (value === null || value.trim() === '') {
    return null;
  }
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

// Writes the current view into URL query text, leaving out anything that is still the default.
export function viewToSearch(view: ViewState): string {
  const params = new URLSearchParams();

  if (view.tab !== DEFAULT_VIEW.tab) params.set('tab', view.tab);
  if (view.period !== DEFAULT_VIEW.period) params.set('period', view.period);
  if (view.period === 'custom') {
    if (view.customStart) params.set('from', view.customStart);
    if (view.customEnd) params.set('to', view.customEnd);
  }
  if (view.sort !== DEFAULT_VIEW.sort) params.set('sort', view.sort);
  if (view.yearKind !== DEFAULT_VIEW.yearKind) params.set('yk', view.yearKind);
  if (view.yearStart !== null) params.set('y', `${view.yearStart}`);

  const { filters } = view;
  if (filters.type !== 'all') params.set('type', filters.type);
  filters.categories.forEach((value) => params.append('cat', value));
  filters.payments.forEach((value) => params.append('pay', value));
  filters.buckets.forEach((value) => params.append('bkt', value));
  if (filters.search.trim() !== '') params.set('q', filters.search.trim());
  if (filters.minAmount !== null) params.set('min', `${filters.minAmount}`);
  if (filters.maxAmount !== null) params.set('max', `${filters.maxAmount}`);

  const text = params.toString();
  return text ? `?${text}` : '';
}

// Reads a view back from URL query text and ignores values it does not recognise.
export function searchToView(search: string): ViewState {
  const params = new URLSearchParams(search);

  const tab = params.get('tab') as TabId | null;
  const period = params.get('period') as PeriodId | null;
  const sort = params.get('sort') as SortKey | null;
  const type = params.get('type') as TypeFilter | null;
  const yearKind = params.get('yk');
  const from = params.get('from') || '';
  const to = params.get('to') || '';
  const yearStart = readNumber(params.get('y'));

  const knownPeriod = PERIOD_OPTIONS.some((option) => option.value === period);

  return {
    tab: tab && TABS.includes(tab) ? tab : DEFAULT_VIEW.tab,
    period: period && knownPeriod ? period : DEFAULT_VIEW.period,
    customStart: DATE_KEY_PATTERN.test(from) ? from : '',
    customEnd: DATE_KEY_PATTERN.test(to) ? to : '',
    sort: sort && SORTS.includes(sort) ? sort : DEFAULT_VIEW.sort,
    yearKind: yearKind === 'calendar' ? 'calendar' : 'fy',
    yearStart: yearStart !== null && yearStart > 1990 && yearStart < 2200 ? yearStart : null,
    filters: {
      type: type && TYPES.includes(type) ? type : 'all',
      categories: params.getAll('cat'),
      payments: params.getAll('pay'),
      buckets: params.getAll('bkt'),
      search: params.get('q') || '',
      minAmount: readNumber(params.get('min')),
      maxAmount: readNumber(params.get('max')),
    },
  };
}
