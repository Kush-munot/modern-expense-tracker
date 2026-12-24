// Cycles run from the 15th of one month to the 14th of the next.
export const CYCLE_START_DAY = 15;

// Turns a date into a sortable yyyy-mm-dd key using local time.
export function formatDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = `${date.getMonth() + 1}`.padStart(2, '0');
  const day = `${date.getDate()}`.padStart(2, '0');
  return `${year}-${month}-${day}`;
}

// Reads a sheet date string and drops the time part.
export function parseTransactionDate(dateString: string): Date {
  const parsedDate = new Date(dateString);
  return new Date(parsedDate.getFullYear(), parsedDate.getMonth(), parsedDate.getDate());
}

// Reads a yyyy-mm-dd key as a local date.
export function parseDateKey(key: string): Date {
  const [year, month, day] = key.split('-').map(Number);
  return new Date(year, month - 1, day);
}

// Returns a copy of the date moved by a number of days.
export function addDays(date: Date, days: number): Date {
  const result = new Date(date);
  result.setDate(result.getDate() + days);
  return result;
}

// Returns a copy of the date moved by a number of months.
export function addMonths(date: Date, months: number): Date {
  return new Date(date.getFullYear(), date.getMonth() + months, date.getDate());
}

// Counts the days between two keys, including both ends.
export function daysBetweenInclusive(startKey: string, endKey: string): number {
  const start = parseDateKey(startKey);
  const end = parseDateKey(endKey);
  const millisecondsPerDay = 24 * 60 * 60 * 1000;
  return Math.round((end.getTime() - start.getTime()) / millisecondsPerDay) + 1;
}
