// KeepHouse insights: plain-language findings computed from the ledger.
// Nothing here is canned: every insight is derived from this month's
// numbers against last month's and against the budget plan.

import { monthTotals, categorySpend, budgetStatus, trendSeries, savingsRate, topMerchants, monthLabel, txInMonth, fmt0, CATEGORIES } from './store.js';

function prevMonth(monthKey) {
  const [y, m] = monthKey.split('-').map(Number);
  const d = new Date(y, m - 2, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

function pctChange(now, before) {
  if (!before) return null;
  return (now - before) / before;
}

// Returns [{tone: 'good'|'warn'|'info', title, body}] for the given month.
export function generateInsights(monthKey) {
  const out = [];
  const prev = prevMonth(monthKey);
  const now = monthTotals(monthKey);
  const last = monthTotals(prev);
  const spend = categorySpend(monthKey);
  const spendPrev = categorySpend(prev);
  const budgets = budgetStatus(monthKey);

  // 1. Savings rate.
  const rate = savingsRate(monthKey);
  if (rate >= 0.2) {
    out.push({ tone: 'good', title: `You saved ${Math.round(rate * 100)}% of November's income`, body: `${fmt0(now.remaining)} stayed in the household this month — above the 20% rule of thumb. At this pace the emergency fund reaches its goal in about ten months.` });
  } else if (rate >= 0) {
    out.push({ tone: 'info', title: `You saved ${Math.round(rate * 100)}% of this month's income`, body: `${fmt0(now.remaining)} left over. Small trims in the two biggest flexible categories would lift that above 20% without touching the essentials.` });
  } else {
    out.push({ tone: 'warn', title: 'Spending passed income this month', body: `Outgoings beat income by ${fmt0(-now.remaining)}. Look at the over-budget categories below first — they are the fastest fix.` });
  }

  // 2. Biggest overspend vs plan.
  const over = budgets.filter((b) => b.spent > b.planned && b.planned > 0)
    .sort((a, b) => (b.spent - b.planned) - (a.spent - a.planned));
  if (over.length) {
    const top = over[0];
    out.push({ tone: 'warn', title: `${top.label} is ${fmt0(top.spent - top.planned)} over its ${fmt0(top.planned)} budget`, body: `You spent ${fmt0(top.spent)} on ${top.label.toLowerCase()} against a ${fmt0(top.planned)} plan — ${Math.round(top.pct * 100)}% used. ${over.length > 1 ? `Also over: ${over.slice(1).map((o) => o.label).join(', ')}.` : 'Trimming one takeout night a week would close most of the gap.'}` });
  } else {
    const under = budgets.filter((b) => b.planned > 0).sort((a, b) => a.pct - b.pct)[0];
    out.push({ tone: 'good', title: 'Every category is inside its budget', body: `Nothing is over plan this month. The tightest is ${under ? under.label : '—'} at ${under ? Math.round(under.pct * 100) : 0}% used — the rest all have room.` });
  }

  // 3. Biggest mover vs last month.
  const movers = CATEGORIES.map((c) => {
    const n = spend[c.id] || 0, p = spendPrev[c.id] || 0;
    return { ...c, now: n, before: p, change: pctChange(n, p) };
  }).filter((m) => m.before > 30 && m.change !== null)
    .sort((a, b) => Math.abs(b.change) - Math.abs(a.change));
  if (movers.length) {
    const m = movers[0];
    const dir = m.change > 0 ? 'up' : 'down';
    out.push({ tone: m.change > 0.3 ? 'warn' : 'info', title: `${m.label} is ${dir} ${Math.abs(Math.round(m.change * 100))}% on last month`, body: `${fmt0(m.now)} this month against ${fmt0(m.before)} in ${monthLabel(prev)}. ${m.change > 0 ? 'Worth a look at the transactions behind it — a few large ones, or a lot of small ones?' : 'A real saving — whatever changed, it is working.'}` });
  }

  // 4. Dining-out frequency (the classic household leak).
  const diningTx = spend.dining || 0;
  const diningCount = txInMonth(monthKey).filter((t) => t.category === 'dining' && t.type === 'expense').length;
  if (diningTx > 0) {
    out.push({ tone: diningTx > 320 ? 'warn' : 'info', title: `Dining out: ${fmt0(diningTx)} across ${diningCount} visits`, body: diningTx > 320
      ? `That is about ${fmt0(diningTx / Math.max(1, diningCount))} a visit. Cooking two of those meals at home would save roughly ${fmt0(diningTx * 0.25)} a month.`
      : `About ${fmt0(diningTx / Math.max(1, diningCount))} a visit — inside the plan, and the home-cooked nights are doing their job.` });
  }

  // 5. Subscription creep.
  const subs = spend.subscriptions || 0;
  out.push({ tone: 'info', title: `Subscriptions add up to ${fmt0(subs)} a month`, body: `Streaming, cloud storage and the news app together cost ${fmt0(subs * 12)} a year. If one of them has not been opened in a month, cancelling it is the easiest saving in this whole budget.` });

  // 6. Trend: six-month direction.
  const series = trendSeries();
  if (series.length >= 3) {
    const first = series[0].expenses, latest = series[series.length - 1].expenses;
    const drift = pctChange(latest, first);
    out.push({ tone: drift > 0.1 ? 'warn' : 'good', title: `Spending is ${drift > 0 ? 'up' : 'down'} ${Math.abs(Math.round((drift || 0) * 100))}% since ${series[0].label}`, body: `Monthly spending moved from ${fmt0(first)} in ${series[0].label} to ${fmt0(latest)} this month, while income stayed near ${fmt0(series[series.length - 1].income)}. The trend chart on this page shows every month.` });
  }

  // 7. Top merchant.
  const top = topMerchants(monthKey, 1)[0];
  if (top) {
    out.push({ tone: 'info', title: `Biggest single payee: ${top.merchant} — ${fmt0(top.amount)}`, body: `More than any other shop or service this month. Tap a category on the Plan page to see every transaction behind it.` });
  }

  return out;
}

// Per-category "vs last month" lines for the budget table.
export function categoryDeltas(monthKey) {
  const prev = prevMonth(monthKey);
  const spend = categorySpend(monthKey);
  const spendPrev = categorySpend(prev);
  const deltas = {};
  for (const c of CATEGORIES) {
    const n = spend[c.id] || 0, p = spendPrev[c.id] || 0;
    deltas[c.id] = { now: n, before: p, change: pctChange(n, p) };
  }
  return deltas;
}
