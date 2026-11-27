// KeepHouse views: one render function per page. Each returns an HTML
// string for the current month; main.js mounts it and wires the buttons.
// Nothing here fetches anything — every figure comes from the store.

import {
  getState, monthTotals, monthLabel, monthShort, categorySpend, budgetStatus,
  trendSeries, savingsRate, goalProgress, topMerchants, txInMonth, billsDue,
  categoryOf, incomeCategoryOf, daysInMonth, fmt, fmt0, fmtSigned,
  CATEGORIES, CURRENT_MONTH,
} from './store.js';
import { donutChart, cashFlowBars, savingsLine, sparkline, meter } from './charts.js';
import { generateInsights, categoryDeltas } from './insights.js';

const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function txRow(t, showDate = true) {
  const cat = t.type === 'income' ? incomeCategoryOf(t.category) : categoryOf(t.category);
  const color = t.type === 'income' ? '#5b8a72' : cat.color;
  return `<li class="tx-row" data-tx="${t.id}">
    <span class="tx-dot" style="background:${color}" aria-hidden="true"></span>
    <span class="tx-main"><strong>${esc(t.merchant)}</strong><small>${esc(cat.label)}${t.note ? ' · ' + esc(t.note) : ''}${t.recurring ? ' · Recurring' : ''}</small></span>
    ${showDate ? `<span class="tx-date">${t.date.slice(5)}</span>` : ''}
    <span class="tx-amount ${t.type}">${t.type === 'income' ? '+' : '−'}${fmt(t.amount)}</span>
    <span class="tx-actions">
      <button type="button" class="mini-btn" data-action="edit-tx" data-id="${t.id}">Edit</button>
      <button type="button" class="mini-btn danger" data-action="delete-tx" data-id="${t.id}">Delete</button>
    </span>
  </li>`;
}

function paceNote(monthKey) {
  const [y, m] = monthKey.split('-').map(Number);
  const dim = daysInMonth(monthKey);
  const today = monthKey === CURRENT_MONTH ? 27 : dim;
  const totals = monthTotals(monthKey);
  const planned = Object.values(getState().budgets).reduce((a, b) => a + b, 0);
  const expected = (planned * today) / dim;
  const diff = totals.expenses - expected;
  if (diff <= 0) return { tone: 'good', text: `On pace — ${fmt0(-diff)} under where the plan expects you on day ${today}.` };
  return { tone: 'warn', text: `${fmt0(diff)} ahead of the plan's pace on day ${today} — the plan expects ${fmt0(expected)} spent by now.` };
}

// --- Overview -----------------------------------------------------------------
export function overview(monthKey) {
  const t = monthTotals(monthKey);
  const rate = savingsRate(monthKey);
  const spend = categorySpend(monthKey);
  const pace = paceNote(monthKey);
  const budgets = budgetStatus(monthKey).filter((b) => b.planned > 0);
  const over = budgets.filter((b) => b.spent > b.planned);
  const series = trendSeries();
  const topCats = CATEGORIES.map((c) => ({ label: c.label, value: spend[c.id] || 0, color: c.color }))
    .filter((s) => s.value > 0).sort((a, b) => b.value - a.value);
  const bills = billsDue(monthKey).filter((b) => !b.paid).slice(0, 3);
  const recent = txInMonth(monthKey).slice(0, 5);
  const perDay = t.remaining > 0 ? t.remaining / Math.max(1, daysInMonth(monthKey) - 27 + 1) : 0;

  return `
  <section class="page-head">
    <div><p class="eyebrow">November at a glance</p>
    <h1>${monthLabel(monthKey)}</h1>
    <p class="lede">Money in, money out, and what is left for the Lindens — all from the ledger below.</p></div>
    <button type="button" class="primary-btn" data-action="add-tx">+ Add transaction</button>
  </section>

  <section class="stat-grid" aria-label="Month totals">
    <article class="stat-card"><p>Money in</p><strong>${fmt(t.income)}</strong><small>Paydays on the 1st, 5th, 15th &amp; 20th</small></article>
    <article class="stat-card"><p>Money out</p><strong>${fmt(t.expenses)}</strong><small>${fmt0(t.expenses / 27)} a day so far</small></article>
    <article class="stat-card highlight"><p>Left to spend</p><strong>${fmt(t.remaining)}</strong><small>${t.remaining >= 0 ? 'Safe to spend ' + fmt(perDay) + ' a day for the rest of the month' : 'Over income — see the Plan page'}</small></article>
    <article class="stat-card"><p>Saved</p><strong>${Math.round(rate * 100)}%</strong><small>of income kept this month</small></article>
  </section>

  <p class="pace-note ${pace.tone}">${pace.text}</p>

  <section class="two-col">
    <article class="card">
      <h2>Where it went</h2>
      <div class="donut-wrap">${donutChart(topCats)}</div>
      <ul class="legend">${topCats.slice(0, 6).map((s) => `<li><span class="swatch" style="background:${s.color}"></span>${s.label}<strong>${fmt0(s.value)}</strong></li>`).join('')}</ul>
      <p class="card-link"><a href="#/budgets">See every category on the Plan page →</a></p>
    </article>
    <article class="card">
      <h2>Six months of cash flow</h2>
      ${cashFlowBars(series)}
      <p class="chart-key"><span><i class="key-in"></i>Income</span><span><i class="key-out"></i>Spending</span></p>
      <h2 class="subhead">Savings each month</h2>
      ${savingsLine(series)}
    </article>
  </section>

  <section class="two-col">
    <article class="card">
      <h2>Budgets needing attention</h2>
      ${over.length ? `<ul class="alert-list">${over.map((b) => `<li><a href="#/budgets"><strong>${b.label}</strong> — ${fmt0(b.spent)} of ${fmt0(b.planned)} (${Math.round(b.pct * 100)}%)</a></li>`).join('')}</ul>`
        : '<p class="ok-note">Nothing is over budget this month. Every category is inside its plan.</p>'}
      <h2 class="subhead">Bills coming up</h2>
      ${bills.length ? `<ul class="bill-list">${bills.map((b) => `<li><span><strong>${esc(b.name)}</strong><small>Due ${b.dueDate.slice(5)} · ${esc(categoryOf(b.category).label)}</small></span><strong>${fmt(b.amount)}</strong><button type="button" class="mini-btn" data-action="pay-bill" data-id="${b.id}">Mark paid</button></li>`).join('')}</ul>`
        : '<p class="ok-note">All of this month\u2019s bills are paid.</p>'}
      <p class="card-link"><a href="#/household">Manage bills and paydays →</a></p>
    </article>
    <article class="card">
      <h2>Latest transactions</h2>
      <ul class="tx-list">${recent.map((t) => txRow(t)).join('')}</ul>
      <p class="card-link"><a href="#/transactions">All ${txInMonth(monthKey).length} transactions this month →</a></p>
    </article>
  </section>`;
}

// --- Transactions ---------------------------------------------------------------
export function transactionsPage(monthKey, filters) {
  const all = txInMonth(monthKey);
  const q = (filters.q || '').toLowerCase();
  let rows = all.filter((t) => {
    if (filters.type !== 'all' && t.type !== filters.type) return false;
    if (filters.category !== 'all') {
      if (t.type === 'income' ? t.category !== filters.category : t.category !== filters.category) return false;
    }
    if (q && !(t.merchant.toLowerCase().includes(q) || (t.note || '').toLowerCase().includes(q))) return false;
    return true;
  });
  rows.sort((a, b) => (filters.sort === 'amount' ? b.amount - a.amount : (a.date < b.date ? 1 : -1)));
  const t = monthTotals(monthKey);
  const catOptions = `<option value="all">All categories</option>` +
    [...CATEGORIES, ...[{ id: 'salary', label: 'Salary' }, { id: 'freelance', label: 'Freelance & Tutoring' }, { id: 'refund', label: 'Refunds & Rebates' }]]
      .map((c) => `<option value="${c.id}" ${filters.category === c.id ? 'selected' : ''}>${c.label}</option>`).join('');

  return `
  <section class="page-head">
    <div><p class="eyebrow">Money in &amp; out</p>
    <h1>Transactions — ${monthLabel(monthKey)}</h1>
    <p class="lede">${all.length} entries · ${fmt(t.income)} in · ${fmt(t.expenses)} out. Search, filter, edit or delete anything.</p></div>
    <button type="button" class="primary-btn" data-action="add-tx">+ Add transaction</button>
  </section>

  <section class="card filters" aria-label="Filter transactions">
    <label>Search <input type="search" id="f-q" placeholder="Merchant or note…" value="${esc(filters.q || '')}" data-filter="q"></label>
    <label>Category <select id="f-cat" data-filter="category">${catOptions}</select></label>
    <label>Type <select id="f-type" data-filter="type">
      <option value="all" ${filters.type === 'all' ? 'selected' : ''}>All</option>
      <option value="expense" ${filters.type === 'expense' ? 'selected' : ''}>Spending</option>
      <option value="income" ${filters.type === 'income' ? 'selected' : ''}>Income</option>
    </select></label>
    <label>Sort <select id="f-sort" data-filter="sort">
      <option value="date" ${filters.sort === 'date' ? 'selected' : ''}>Newest first</option>
      <option value="amount" ${filters.sort === 'amount' ? 'selected' : ''}>Largest first</option>
    </select></label>
  </section>

  <section class="card">
    ${rows.length ? `<ul class="tx-list">${rows.map((r) => txRow(r)).join('')}</ul>`
      : '<p class="empty-note">Nothing matches those filters. Try clearing the search or picking another category.</p>'}
  </section>`;
}

// --- Budgets --------------------------------------------------------------------
export function budgetsPage(monthKey) {
  const budgets = budgetStatus(monthKey);
  const deltas = categoryDeltas(monthKey);
  const series = trendSeries();
  const planned = budgets.reduce((a, b) => a + b.planned, 0);
  const spent = budgets.reduce((a, b) => a + b.spent, 0);
  const rows = budgets.filter((b) => b.planned > 0 || b.spent > 0).map((b) => {
    const d = deltas[b.id];
    const spark = series.map((s) => {
      const m = categorySpend(s.month);
      return m[b.id] || 0;
    });
    const deltaTxt = d.change === null ? '—' : `${d.change > 0 ? '+' : ''}${Math.round(d.change * 100)}% vs Oct`;
    return `<li class="budget-row" data-cat="${b.id}">
      <span class="swatch" style="background:${b.color}"></span>
      <span class="budget-name"><strong>${b.label}</strong><small>${fmt0(b.spent)} of ${fmt0(b.planned)} · ${deltaTxt}</small></span>
      ${sparkline(spark, 96, 28, b.color)}
      <span class="budget-meter">${meter(b.pct, b.pct > 1 ? '#b91c1c' : b.color)}</span>
      <strong class="budget-pct ${b.pct > 1 ? 'over' : ''}">${Math.round(b.pct * 100)}%</strong>
      <span class="budget-left ${b.left < 0 ? 'over' : ''}">${b.left < 0 ? fmt0(-b.left) + ' over' : fmt0(b.left) + ' left'}</span>
      <button type="button" class="mini-btn" data-action="edit-budget" data-id="${b.id}">Edit plan</button>
    </li>`;
  }).join('');

  return `
  <section class="page-head">
    <div><p class="eyebrow">The plan</p>
    <h1>Budgets — ${monthLabel(monthKey)}</h1>
    <p class="lede">${fmt0(spent)} spent against a ${fmt0(planned)} plan. Tap a category to see its transactions; edit any plan in place.</p></div>
  </section>
  <section class="stat-grid">
    <article class="stat-card"><p>Planned</p><strong>${fmt(planned)}</strong><small>Across ${budgets.filter((b) => b.planned > 0).length} categories</small></article>
    <article class="stat-card"><p>Spent</p><strong>${fmt(spent)}</strong><small>${Math.round((spent / planned) * 100)}% of the plan used</small></article>
    <article class="stat-card highlight"><p>Still in the plan</p><strong>${fmt(Math.max(0, planned - spent))}</strong><small>${budgets.filter((b) => b.spent > b.planned).length} categories over budget</small></article>
  </section>
  <section class="card">
    <ul class="budget-list">${rows}</ul>
    <p class="hint">The sparkline shows six months of spending in that category. “Edit plan” changes next month too — plans roll forward.</p>
  </section>`;
}

// --- Goals ----------------------------------------------------------------------
export function goalsPage() {
  const goals = getState().goals;
  const totalSaved = goals.reduce((a, g) => a + g.saved, 0);
  const totalTarget = goals.reduce((a, g) => a + g.target, 0);
  const cards = goals.map((g) => {
    const p = goalProgress(g);
    const finish = p.monthsLeft === null ? '—' : p.monthsLeft === 0 ? 'Reached!' : `${p.monthsLeft} mo · ${new Date(2026, 10 + p.monthsLeft, 1).toLocaleDateString('en-US', { month: 'short', year: 'numeric' })}`;
    return `<article class="card goal-card" data-goal="${g.id}">
      <h2>${esc(g.name)}</h2>
      <p class="goal-note">${esc(g.note)}</p>
      <p class="goal-numbers"><strong>${fmt(g.saved)}</strong> of ${fmt(g.target)}</p>
      ${meter(p.pct, '#5b8a72')}
      <p class="goal-meta">${Math.round(p.pct * 100)}% funded · ${fmt(g.monthly)}/mo · finish ${finish}</p>
      <div class="goal-actions">
        <button type="button" class="mini-btn" data-action="goal-add" data-id="${g.id}" data-amount="50">+ $50</button>
        <button type="button" class="mini-btn" data-action="goal-add" data-id="${g.id}" data-amount="100">+ $100</button>
        <button type="button" class="mini-btn" data-action="goal-add" data-id="${g.id}" data-amount="-50">− $50</button>
        <button type="button" class="mini-btn danger" data-action="goal-delete" data-id="${g.id}">Remove</button>
      </div>
    </article>`;
  }).join('');

  return `
  <section class="page-head">
    <div><p class="eyebrow">Saving for what matters</p>
    <h1>Savings Goals</h1>
    <p class="lede">${fmt(totalSaved)} saved toward ${fmt(totalTarget)} across ${goals.length} goals. Add money whenever you can — the finish dates move with you.</p></div>
    <button type="button" class="primary-btn" data-action="add-goal">+ New goal</button>
  </section>
  <section class="goal-grid">${cards}</section>
  <section class="card tip-card">
    <h2>How the dates work</h2>
    <p>Each finish date assumes you keep adding the monthly amount shown. Add a lump sum and the date jumps closer; skip a month and it slips. The emergency fund comes first — six months of essentials before the fun stuff.</p>
  </section>`;
}

// --- Insights -------------------------------------------------------------------
export function insightsPage(monthKey) {
  const insights = generateInsights(monthKey);
  const series = trendSeries();
  const deltas = categoryDeltas(monthKey);
  const top = topMerchants(monthKey, 5);
  const deltaRows = CATEGORIES.map((c) => {
    const d = deltas[c.id];
    if (!d.before && !d.now) return '';
    return `<tr><td><span class="swatch" style="background:${c.color}"></span> ${c.label}</td><td>${fmt0(d.now)}</td><td>${fmt0(d.before)}</td><td class="${d.change === null ? '' : d.change > 0 ? 'up' : 'down'}">${d.change === null ? '—' : `${d.change > 0 ? '+' : ''}${Math.round(d.change * 100)}%`}</td></tr>`;
  }).join('');

  return `
  <section class="page-head">
    <div><p class="eyebrow">What the numbers say</p>
    <h1>Insights — ${monthLabel(monthKey)}</h1>
    <p class="lede">Findings computed from this month against last month — no advice from nowhere, every line traces to a row in the ledger.</p></div>
  </section>
  <section class="insight-grid">
    ${insights.map((i) => `<article class="card insight ${i.tone}"><h2>${esc(i.title)}</h2><p>${esc(i.body)}</p></article>`).join('')}
  </section>
  <section class="two-col">
    <article class="card">
      <h2>Where the money went, month by month</h2>
      ${savingsLine(series)}
      <h2 class="subhead">Income vs spending</h2>
      ${cashFlowBars(series)}
      <p class="chart-key"><span><i class="key-in"></i>Income</span><span><i class="key-out"></i>Spending</span></p>
    </article>
    <article class="card">
      <h2>Top payees this month</h2>
      <ol class="rank-list">${top.map((t, i) => `<li><span class="rank">${i + 1}</span><span>${esc(t.merchant)}</span><strong>${fmt(t.amount)}</strong></li>`).join('')}</ol>
      <h2 class="subhead">Every category vs last month</h2>
      <table class="delta-table"><thead><tr><th>Category</th><th>This mo.</th><th>Last mo.</th><th>Change</th></tr></thead><tbody>${deltaRows}</tbody></table>
    </article>
  </section>`;
}

// --- Household ------------------------------------------------------------------
export function householdPage(monthKey) {
  const s = getState();
  const bills = billsDue(monthKey);
  const unpaid = bills.filter((b) => !b.paid).reduce((a, b) => a + b.amount, 0);
  return `
  <section class="page-head">
    <div><p class="eyebrow">Who, when, and your data</p>
    <h1>Household &amp; Settings</h1>
    <p class="lede">The people, the paydays, the bills — and everything about your data, which never leaves this browser.</p></div>
  </section>
  <section class="two-col">
    <article class="card">
      <h2>${esc(s.household.name)}</h2>
      <p class="lede">${esc(s.household.tagline)}</p>
      <ul class="member-list">${s.household.members.map((m) => `<li><strong>${esc(m.name)}</strong><small>${esc(m.role)} · ${esc(m.income)}</small></li>`).join('')}</ul>
      <p class="hint">${esc(s.household.paydayNote)}</p>
      <h2 class="subhead">Monthly bills</h2>
      <ul class="bill-list">${bills.map((b) => `<li><span><strong>${esc(b.name)}</strong><small>Due the ${b.due}th · ${b.autopay ? 'Autopay on' : 'Pay manually'}</small></span><strong>${fmt(b.amount)}</strong><button type="button" class="mini-btn ${b.paid ? '' : 'primary-mini'}" data-action="pay-bill" data-id="${b.id}">${b.paid ? 'Paid ✓' : 'Mark paid'}</button></li>`).join('')}</ul>
      <p class="hint">${fmt(unpaid)} still unpaid this month.</p>
    </article>
    <article class="card">
      <h2>Your data</h2>
      <p>Every transaction, budget and goal lives in this browser's local storage. Nothing is sent anywhere — there is no account, no server and no tracking. Export a copy whenever you like.</p>
      <div class="data-actions">
        <button type="button" class="mini-btn" data-action="export-json">Export all data (JSON)</button>
        <button type="button" class="mini-btn" data-action="export-csv">Export ${monthShort(monthKey)} (CSV)</button>
        <label class="mini-btn file-btn">Import CSV or JSON<input type="file" id="import-file" accept=".csv,.json" hidden></label>
        <button type="button" class="mini-btn danger" data-action="reset-demo">Reset to demo data</button>
      </div>
      <h2 class="subhead">About this site</h2>
      <p>KeepHouse is a household budget book: plan the month, record what actually happens, and see — at a glance — whether the plan held. It works offline, on a desktop and on a phone, and the demo ledger covers June to November 2026 so the trends and insights have something real to chew on. Replace it with your own numbers and it is yours.</p>
      <p class="hint">Demo household: the Lindens. Figures are examples, computed live from the ledger.</p>
    </article>
  </section>`;
}

export function missingPage() {
  return `<section class="card"><h1>That page isn't in the book</h1><p>KeepHouse has six pages: Overview, Transactions, Plan, Goals, Insights and Household. <a href="#/">Back to the overview →</a></p></section>`;
}
