# Changelog

## Unreleased: 2026-12-24 (dashboard revamp)

### Added

- **Tabs:** Overview, Transactions and Yearly, built with Astryx (`src/components/Dashboard/`).
- **Period selector:** current or last cycle, last 3 or 6 cycles, this or last financial year (cycles from 15 Apr), this or last calendar year (cycles from 15 Jan), all time, or a custom date range.
- **Filters:** category, payment mode, bucket, expense or income, amount range and text search. Active filters show as removable chips.
- **Shareable views:** tab, period, filters, sort and year are kept in the URL query, so a view can be bookmarked.
- **Transactions tab:** sortable table with 50-row paging, totals strip and CSV export (notes that start like a spreadsheet formula are neutralised).
- **Yearly tab:** income, spend, invested, savings rate, average cycle spend, best and heaviest cycle and trips total, each compared with the same cycles last year. Charts show where money went per cycle (stacked by bucket, with income) and the top five categories. Also a 50/30/20 check, a category table and a cycle-by-cycle table.
- **Overview charts:** spending pace against the previous cycle with a daily-rate projection, category and payment-mode donuts, and spend by weekday.
- New utilities with tests: `dates`, `periods`, `filters`, `yearly`, `trends`, `viewState`, `exportCsv`, `normalize`, `format` (58 tests pass with `npx tsx --test src/utils/*.test.ts`).

### Fixed

- Savings rate no longer treats investments as spending. Total Expenses now means spending without investments, Net Balance is income minus spending minus investments, and an Invested chip was added.
- The Credit Card, UPI and Cash cards counted income rows as expenses. They now count expenses only.
- Base salary is now added once per cycle in the period instead of once per view, so multi-cycle and yearly income and savings are correct.
- Average daily expense divides by the days that have passed in the period instead of a fixed 30.
- Rows from the sheet are cleaned on load (bad dates dropped, numbers coerced), so a bad row cannot produce NaN totals.

### Removed

- **Attention and Deep dive sections on Overview** (backup of every deleted file: `~/Desktop/expense-tracker-removed-panels-2026-12-24.tgz`):
  - Essential vs Optional Spend Truth (and `spendTruth.ts`): it overlapped the Needs/Wants buckets and the category chart, and its fixed/flexible/discretionary lanes were guesses from category names.
  - Quick Transaction Stats: the largest expense moved into Key insights, the rest was low value.
  - Spending Pattern Analysis: category breakdown is the category chart, and the bucket split is now a chart.
  - The collapsible wrapper and the old summary helpers (`dashboardDisclosure.ts`).
  - The old Material UI What Changed and Budget Recommendations panels, the section headers, and the `TransactionAnd Analytics` folder (it also held an unused `Transaction.tsx`).
- The Recent Transactions card on Overview (and `src/components/Analytics/RecentTransactions.tsx`). The Transactions tab covers it with sorting, filters and paging.

### Changed

- **Add transaction dialog rebuilt with Astryx** (`src/components/Topbar/AddTransactionDialog.tsx`).
  - Expense/Income switch, amount and split side by side, category, payment, bucket and note.
  - Amount and category are required, and the split cannot be larger than the amount. Errors show on the fields after the first save attempt.
  - Shows "Counted as ₹X after the split" while you type.
  - Starts with UPI and Needs selected on every device (before, only on phones).
  - The old subtitle promised to "save the favorite", but there was never a way to do that, so it now says "Saved with today's date."
  - Success and error messages are now Astryx toasts, with a `LayerProvider` added in `providers.tsx`.
  - The form remounts each time it opens, so Edit on a favorite and Edit details on quick add prefill it correctly.
  - The header button shortens to "Add" on phones.
- **Material UI is gone.** Nothing in the app uses it any more, so these packages were removed from `package.json`: `@mui/material`, `@mui/icons-material`, `@mui/styled-engine-sc`, `@emotion/react`, `@emotion/styled`, `styled-components`. Deleted `src/components/Topbar/styles.ts`. First-load JS is about 563 kB (was 632 kB).
- **Savings tag and a new Budget check.** There is a new **Savings** bucket (in the Add transaction form, and quick add understands "fd", "fixed deposit" and "savings"). Anything in the Savings bucket counts as saved, not spent, whatever its category, so a salary-day FD is no longer an expense.
  - Budget check now follows a 50/35/15 split: **50% saved or invested, 35% needs, 15% wants** (`BUDGET_TARGETS` in `src/utils/budgetAdvice.ts`).
  - The saved share is shown as FDs + Investments + Left over, where left over is income minus spending, FDs and investments.
  - **Wants = all spending that is not in the Needs bucket**, so Parents Fund, Trips and untagged spending count as wants.
  - Every figure uses the amount left after a split (entry amount minus the split), including the payment-mode tiles and chart, which used the entry amount before.
  - While a cycle is running the card says left over will shrink as money is spent.
  - Net balance now means left over after spending, investments and FDs. A "Saved in FDs" badge, Transactions tile, Yearly tile and Yearly table column were added. The Yearly Budget check uses the same targets.
- **Year-over-year badges** appear only when the previous year has at least as many cycles of data, so a part-year is not compared with a full one.
- **Overview is now one compact page** after the status tiles and pace chart: four charts (category, bucket, payment mode, weekday), a **What changed** card and a **Budget check** card.
  - **What changed** compares the same number of days with the previous cycle while the cycle is running (before, 10 days were compared with a whole cycle, which made most categories look "missing"). Investments are left out, and the new/missing category chips are gone.
  - **Budget check** shows the needs, wants and saved shares against 50/30/20 and at most three warnings (overspending, savings below 20%, needs above 50%, wants above 30%, food above 15% and shopping above 10% of income). Logic is in `src/utils/budgetAdvice.ts` with tests.
  - Key insights gained a Largest expense badge.
- **Quick Add rebuilt with Astryx** (`src/components/Topbar/QuickAddPanel.tsx`): quick-add line, payment picker, voice button, ready-to-save preview, and favorite cards with Use now, Edit and Delete. On phones the favorites collapse. The page title and Add transaction button also use Astryx. The Add transaction dialog is still Material UI.
- **Favorites:** SIP is now 22,000. Auto and Bus were removed from `src/data/persistent-favorites.json`.
- **Favorites source of truth:** the favorites file now wins. Before, favorites saved in the browser were merged in and could override the file, so an edited amount or a removed favorite could come back. The browser copy is only used when the file cannot be loaded.
- Removed the old Quick Add styles from `src/components/Topbar/styles.ts` and an unused helper in `Topbar.tsx`.
- The Overview "Current cycle status" section now uses the same Astryx tiles as the other tabs: income, expenses, net balance with a status badge, savings rate with a 20% target badge, one tile per payment mode (any extra mode in the data also gets a tile), and a Key insights row. The old MUI card component (`src/components/CardComponent/`) was deleted because nothing else used it.
- The app is now dark-mode only through the Astryx theme (`mode="dark"`).
- The global reset in `globals.css` moved into the Astryx `reset` layer so it no longer overrides Astryx component padding.
- Overview panels (`Analytics.tsx`) now take the selected period's transactions as props.
- First-load JS grew from about 208 kB to 639 kB, mostly Recharts and Astryx.

### Not done

- Edit and delete: not possible, the Google Sheet endpoint is write-only.
- Per-category budgets.

## 2026-12-24: Astryx setup

### Added

- Astryx Core and the Neutral theme at `0.7.34`, the Astryx CLI and `npm run astryx`, StyleX runtime support, the generated theme registry at `src/astryx-themes.ts`, the Next.js provider at `src/app/providers.tsx`, and `AGENTS.md` and `GEMINI.md` guidance for coding agents.

### Changed

- React and React DOM to `19.3.1`, React types to `19.x`, and Recharts to `3.11.3` (React 19 compatibility).
- Existing Material UI components remain in use. The project had no Git metadata, so nothing was committed.

## Files changed in this revamp

### Added (38)

- `AGENTS.md`, `GEMINI.md`: Astryx guidance for coding agents (generated by `astryx init`).
- `changelog.md`
- `src/astryx-themes.ts`: generated theme registry (do not edit by hand).
- `src/app/providers.tsx`: Astryx theme (dark), layer and link providers.
- `src/components/Dashboard/Dashboard.tsx`: tabs and shared view state.
- `src/components/Dashboard/FilterBar.tsx`: period picker and filters.
- `src/components/Dashboard/KpiTile.tsx`: headline-number tile.
- `src/components/Dashboard/OverviewInsights.tsx`: pace chart, breakdown charts, change and budget cards.
- `src/components/Dashboard/CycleChangesCard.tsx`: like-for-like "what changed".
- `src/components/Dashboard/BudgetCheckCard.tsx`: 50/35/15 budget check.
- `src/components/Dashboard/TransactionsTab.tsx`: table, sorting, paging, CSV export.
- `src/components/Dashboard/YearlyTab.tsx`: yearly analysis.
- `src/components/Dashboard/charts/` (7 files): `ChartCard`, `chartTheme`, `SpendIncomeChart`, `CategoryTrendChart`, `PaceChart`, `DonutChart`, `WeekdayChart`.
- `src/components/Topbar/AddTransactionDialog.tsx`, `QuickAddPanel.tsx`, `useIsMobile.ts`.
- `src/utils/`: `dates.ts`, `periods.ts`, `filters.ts`, `yearly.ts`, `trends.ts`, `budgetAdvice.ts`, `viewState.ts`, `exportCsv.ts`, `normalize.ts`, `format.ts`.
- Tests: `src/utils/budgetAdvice.test.ts`, `filters.test.ts`, `periods.test.ts`, `viewState.test.ts`, `yearly.test.ts`.

### Modified (13)

- `package.json`, `package-lock.json`: dependencies (see above) and an `astryx` script.
- `src/app/layout.tsx`, `page.tsx`, `globals.css`: provider, dark theme, Astryx styles, reset moved into the Astryx layer.
- `src/components/Analytics/AnalyticsSummary.tsx`: Astryx tiles and the corrected totals.
- `src/components/Topbar/Topbar.tsx`: Astryx, toasts, no Material UI.
- `src/data/persistent-favorites.json`: SIP 22,000, Auto and Bus removed.
- `src/utils/analytics.ts`: saved-versus-spent helpers, Savings bucket.
- `src/utils/cycleAnalysis.ts` and `cycleAnalysis.test.ts`: like-for-like comparison, unused outputs removed.
- `src/utils/quickAdd.ts` and `quickAdd.test.ts`: Savings bucket and "fd" keywords.

### Deleted (16)

- `src/components/Analytics/`: `BudgetRecommendations.tsx`, `CollapsibleAnalyticsSection.tsx`, `QuickStats.tsx`, `RecentTransactions.tsx`, `SpendTruthView.tsx`, `SpendingPatterns.tsx`, `WhatChangedCycle.tsx`.
- `src/components/CardComponent/` (2 files), `src/components/TransactionAnd Analytics/` (2 files), `src/components/Topbar/styles.ts`.
- `src/utils/spendTruth.ts`, `spendTruth.test.ts`, `dashboardDisclosure.ts`, `dashboardDisclosure.test.ts`.

### Checks

- `npx -y tsx --test src/utils/*.test.ts`: 68 tests pass.
- `npm run lint`: clean. `npm run build`: passes.
- The old panels are backed up in `~/Desktop/expense-tracker-removed-panels-2026-12-24.tgz`.
