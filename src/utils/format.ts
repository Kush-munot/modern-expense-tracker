const rupeeNumber = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 });

// Formats an amount as rupees with Indian digit grouping, like ₹1,25,000.
export function formatRupees(amount: number): string {
  const rounded = Math.round(amount);
  return `${rounded < 0 ? '-' : ''}₹${rupeeNumber.format(Math.abs(rounded))}`;
}

// Short form for chart axes, like ₹1.2L or ₹45k.
export function formatCompactRupees(amount: number): string {
  const absolute = Math.abs(amount);
  const sign = amount < 0 ? '-' : '';

  if (absolute >= 10000000) return `${sign}₹${(absolute / 10000000).toFixed(1)}Cr`;
  if (absolute >= 100000) return `${sign}₹${(absolute / 100000).toFixed(1)}L`;
  if (absolute >= 1000) return `${sign}₹${(absolute / 1000).toFixed(absolute >= 10000 ? 0 : 1)}k`;
  return `${sign}₹${Math.round(absolute)}`;
}

// Formats a percentage with a chosen number of decimals.
export function formatPercent(value: number, digits: number = 0): string {
  return `${value.toFixed(digits)}%`;
}

// Formats a change as +12% or -5%, or a dash when there is nothing to compare with.
export function formatChange(value: number | null): string {
  if (value === null) {
    return '-';
  }
  const rounded = Math.round(value);
  return `${rounded > 0 ? '+' : ''}${rounded}%`;
}

// Formats a sheet date as "20 Jun 2026".
export function formatDisplayDate(dateString: string): string {
  return new Date(dateString).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}
