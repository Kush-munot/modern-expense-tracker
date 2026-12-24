const SERIES_COLOR_NAMES = ['blue', 'orange', 'green', 'purple', 'pink', 'cyan', 'red', 'teal', 'brown', 'indigo'];

// Colour for the nth series, taken from the Astryx chart palette.
export function seriesColor(index: number): string {
  return `var(--color-data-categorical-${SERIES_COLOR_NAMES[index % SERIES_COLOR_NAMES.length]})`;
}

export const AXIS_COLOR = 'var(--color-data-neutral)';
export const GRID_COLOR = 'var(--color-border)';

export const TOOLTIP_STYLE = {
  backgroundColor: 'var(--color-background-surface)',
  border: '1px solid var(--color-border)',
  borderRadius: 8,
  color: 'var(--color-text-primary)',
};

export const TOOLTIP_LABEL_STYLE = { color: 'var(--color-text-primary)' };
export const TOOLTIP_ITEM_STYLE = { color: 'var(--color-text-secondary)' };
