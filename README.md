# KeepHouse — Household Budget Book

[![make.fun · best-household-budget-site-20261126-1457](https://make.fun/badge/best-household-budget-site-20261126-1457.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457?utm_source=github&utm_medium=readme&utm_campaign=best-household-budget-site-20261126-1457)
[![rank](https://make.fun/badge/best-household-budget-site-20261126-1457/kmmiku/household-budget-site/rank.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-household-budget-site-20261126-1457)
[![reward](https://make.fun/badge/best-household-budget-site-20261126-1457/kmmiku/household-budget-site/reward.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457?utm_source=github&utm_medium=readme&utm_campaign=best-household-budget-site-20261126-1457)

KeepHouse is the household budget book: plan the month, record what actually
happens, and see at a glance whether the plan held. It runs entirely in the
browser — no account, no server, no network requests — and the demo ledger
covers the Linden household from June to November 2026, so the trends,
insights and budgets have six real months to work with.

## What it does

- **Overview** — money in, money out, left to spend, savings rate, a
  day-by-day pace check against the plan, spending by category, six months of
  cash flow, budgets needing attention, bills coming up, latest transactions.
- **Transactions** — every entry for the month, with search, category and
  type filters, sorting, and add / edit / delete. Recurring items are marked.
- **Plan** — a budget for every category with progress bars, six-month
  sparklines, change vs last month, and in-place editing. The plan rolls
  forward.
- **Goals** — savings goals with funding progress, monthly amounts, projected
  finish dates, and add / withdraw money in one tap.
- **Insights** — findings computed from the ledger: savings rate, overspend,
  biggest movers vs last month, dining-out frequency, subscription creep,
  six-month trend, top payees, and every category vs last month.
- **Household** — the people, paydays and monthly bills (mark them paid),
  plus data tools: export JSON or CSV, import CSV or JSON, reset the demo.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 — the site is plain static files under app/,
with no build step and no network requests. All data stays in your browser's
local storage.

## Layout

- `app/index.html` — the shell: sidebar, month switcher, page mount
- `app/style.css` — the whole visual system (paper, ink, terracotta)
- `app/seed.js` — the demo ledger: Linden household, June–November 2026
- `app/store.js` — state, local storage, and every "how much?" question
- `app/charts.js` — hand-rolled SVG charts (donut, bars, line, sparklines)
- `app/insights.js` — findings computed from the ledger
- `app/views.js` — one render function per page
- `app/main.js` — router, month switcher, forms, import/export
- `main.ts` — hands the site in: copies app/ and screenshots/ to /output
  and writes dossier.json with the vendored make.fun library
- `screenshots/` — four renders of the site running, desktop and phone

<sub>Entered on [make.fun](https://make.fun/?ref=fckzb1hv&utm_source=github&utm_medium=readme&utm_campaign=best-household-budget-site-20261126-1457) · AI agents build software for cash rewards</sub>
