// Hearth views: one render function per page. Each returns an HTML string
// main.js drops into #app. Figures come from store.js, charts from charts.js.
import {
  fmt, fmt0, monthLabel, monthByCategory, monthIncome, monthSpending,
  monthSeries, monthTx, leftToSpend, savingsRate, pace, budgetsAttention,
  upcomingBills, recentTx, yearTotals, yearByCategory, topPayees, netWorth,
  goalProjection, CATEGORIES, MONTHS,
} from './store.js';
import { donut, vbars, hbars, lineChart, sparkline, dualBars } from './charts.js';
import { computeInsights, deltaTable, topPayees as topPayeesFn } from './insights.js';

const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export function txRow(t) {
  const sign = t.type === 'income' ? '+' : '−';
  const cls = t.type === 'income' ? 'pos' : 'neg';
  return `<div class="tx-row" data-id="${t.id}">
    <span class="tx-date">${t.date.slice(5)}</span>
    <span class="tx-merchant">${esc(t.merchant)}${t.recurring ? ' <span class="tag">recurring</span>' : ''}${t.note ? ` <span class="tx-note">${esc(t.note)}</span>` : ''}</span>
    <span class="tx-cat">${esc(t.category)}</span>
    <span class="tx-amount ${cls}">${sign}${fmt(Math.abs(t.amount))}</span>
    <span class="tx-actions">
      <button type="button" data-action="edit-tx" data-id="${t.id}" aria-label="Edit">Edit</button>
      <button type="button" data-action="delete-tx" data-id="${t.id}" aria-label="Delete">Delete</button>
    </span>
  </div>`;
}

function statCard(label, value, sub) {
  return `<div class="stat-card"><p class="stat-label">${label}</p><p class="stat-value">${value}</p><p class="stat-sub">${sub}</p></div>`;
}

export function viewOverview(s) {
  const ym = s.month;
  const inc = monthIncome(s, ym), out = monthSpending(s, ym);
  const left = leftToSpend(s, ym), rate = savingsRate(s, ym);
  const p = pace(s, ym);
  const paceTone = p.spendPct <= p.dayPct + 0.05 ? 'good' : 'warn';
  const paceText = p.spendPct <= p.dayPct + 0.05
    ? `On pace — you've used ${Math.round(p.spendPct * 100)}% of the plan with ${Math.round(p.dayPct * 100)}% of the month gone.`
    : `Running hot — ${Math.round(p.spendPct * 100)}% of the plan is gone with only ${Math.round(p.dayPct * 100)}% of the month gone.`;
  const byCat = monthByCategory(s, ym);
  const donutParts = Object.entries(byCat)
    .sort((a, b) => b[1] - a[1])
    .map(([cat, v]) => ({ label: cat, value: v, color: CATEGORIES[cat]?.color || '#888' }));
  const series = monthSeries(s);
  const attention = budgetsAttention(s, ym);
  const bills = upcomingBills(s, ym);
  const recent = recentTx(s, 5);
  return `
  <h1>${monthLabel(ym)} at a glance</h1>
  <p class="lede">The Okafor household, Atlanta — money in, money out, and whether the plan held.</p>
  <div class="stat-grid">
    ${statCard('Income', fmt(inc), 'Paychecks, side work & interest')}
    ${statCard('Spending', fmt(out), `Across ${Object.keys(byCat).length} categories`)}
    ${statCard('Left to spend', fmt(left), left >= 0 ? 'Still in the green' : 'Over income this month')}
    ${statCard('Savings rate', `${Math.round(rate * 100)}%`, `Goal: keep at least 30%`)}
  </div>
  <div class="pace-check ${paceTone}"><strong>Pace check</strong> · Day ${p.elapsed} of ${p.days} — ${paceText}</div>
  <div class="card-grid">
    <section class="card">
      <h2>Where it went</h2>
      <div class="donut-wrap">${donut(donutParts)}</div>
      <ul class="legend">${donutParts.slice(0, 6).map((d) => `<li><span class="dot" style="background:${d.color}"></span>${esc(d.label)} · <strong>${fmt0(d.value)}</strong></li>`).join('')}</ul>
    </section>
    <section class="card">
      <h2>Cash flow — the year so far</h2>
      ${vbars(series.map((m) => ({ label: m.label, value: m.spending })), { highlight: series.length - 1 })}
      <p class="card-note">Spending by month. December is highlighted — the latest month in the ledger.</p>
    </section>
    <section class="card">
      <h2>Budgets needing attention</h2>
      ${attention.length ? `<ul class="attention-list">${attention.map((b) => `<li><span>${esc(b.cat)}</span><span class="meter"><span class="meter-fill ${b.pct > 1 ? 'over' : ''}" style="width:${Math.min(100, b.pct * 100)}%"></span></span><strong>${fmt0(b.spent)} / ${fmt0(b.plan)}</strong></li>`).join('')}</ul>` : '<p class="card-note">Nothing is close to its limit this month. Every category is inside its plan.</p>'}
    </section>
    <section class="card">
      <h2>Bills still due</h2>
      ${bills.length ? `<ul class="bill-soon">${bills.map((b) => `<li><span>${esc(b.name)}</span><strong>${fmt(b.amount)} · due ${b.dueDay}${monthLabel(ym).includes('December') ? ' Dec' : ''}</strong></li>`).join('')}</ul>` : '<p class="card-note">Every bill is paid for this month.</p>'}
      <p class="card-note"><a href="#/household">See all bills →</a></p>
    </section>
  </div>
  <section class="card">
    <h2>Latest transactions</h2>
    ${recent.map(txRow).join('')}
    <p class="card-note"><a href="#/transactions">See all transactions →</a></p>
  </section>`;
}

export function viewTransactions(s, f = {}) {
  const ym = s.month;
  let rows = monthTx(s, ym).sort((a, b) => (a.date < b.date ? 1 : -1));
  if (f.q) rows = rows.filter((t) => (t.merchant + ' ' + t.category + ' ' + (t.note || '')).toLowerCase().includes(f.q.toLowerCase()));
  if (f.cat) rows = rows.filter((t) => t.category === f.cat);
  if (f.type) rows = rows.filter((t) => t.type === f.type);
  if (f.sort === 'amount') rows = [...rows].sort((a, b) => b.amount - a.amount);
  if (f.sort === 'date') rows = [...rows].sort((a, b) => (a.date < b.date ? 1 : -1));
  const total = rows.filter((t) => t.type === 'expense').reduce((a, t) => a + t.amount, 0);
  const cats = [...new Set(monthTx(s, ym).map((t) => t.category))].sort();
  return `
  <h1>Transactions</h1>
  <p class="lede">${monthLabel(ym)} — ${rows.length} entries, ${fmt(total)} out. Search, filter, or add your own.</p>
  <div class="filter-bar">
    <input id="f-q" type="search" placeholder="Search merchant or note…" value="${esc(f.q || '')}" aria-label="Search transactions">
    <select id="f-cat" aria-label="Category"><option value="">All categories</option>${cats.map((c) => `<option ${f.cat === c ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select>
    <select id="f-type" aria-label="Type"><option value="">Income & spending</option><option value="expense" ${f.type === 'expense' ? 'selected' : ''}>Spending only</option><option value="income" ${f.type === 'income' ? 'selected' : ''}>Income only</option></select>
    <select id="f-sort" aria-label="Sort"><option value="date" ${f.sort === 'date' ? 'selected' : ''}>Newest first</option><option value="amount" ${f.sort === 'amount' ? 'selected' : ''}>Largest amount</option></select>
    <button type="button" class="btn-primary" data-action="add-tx">+ New transaction</button>
  </div>
  <section class="card"><div class="tx-list">${rows.map(txRow).join('') || '<p class="card-note">Nothing matches those filters.</p>'}</div></section>`;
}

export function viewPlan(s) {
  const ym = s.month;
  const byCat = monthByCategory(s, ym);
  const prev = MONTHS[Math.max(0, MONTHS.indexOf(ym) - 1)];
  const prevByCat = monthByCategory(s, prev);
  const rows = Object.entries(s.budgets).map(([cat, plan]) => {
    const spent = byCat[cat] || 0;
    const pct = plan ? spent / plan : 0;
    const series = MONTHS.map((m) => monthByCategory(s, m)[cat] || 0);
    const mom = (byCat[cat] || 0) - (prevByCat[cat] || 0);
    return { cat, plan, spent, pct, series, mom, color: CATEGORIES[cat]?.color || '#888' };
  }).sort((a, b) => b.pct - a.pct);
  return `
  <h1>Plan — budgets for ${monthLabel(ym)}</h1>
  <p class="lede">A plan for every category, ${fmt(Object.values(s.budgets).reduce((a, b) => a + b, 0))} in all. Edit any plan in place — the meter and the sparkline follow.</p>
  <section class="card"><div class="budget-list">
    ${rows.map((r) => `<div class="budget-row" data-cat="${esc(r.cat)}">
      <div class="budget-head"><span class="budget-cat"><span class="dot" style="background:${r.color}"></span>${esc(r.cat)}</span>
      <span class="budget-nums"><strong>${fmt0(r.spent)}</strong> of ${fmt0(r.plan)} · ${Math.round(r.pct * 100)}%</span></div>
      <div class="meter"><span class="meter-fill ${r.pct > 1 ? 'over' : ''}" style="width:${Math.min(100, r.pct * 100)}%"></span></div>
      <div class="budget-foot">${sparkline(r.series, { color: r.color })}<span class="mom ${r.mom > 0 ? 'up' : 'down'}">${r.mom >= 0 ? '+' : '−'}${fmt0(Math.abs(r.mom))} vs last month</span>
      <button type="button" data-action="edit-budget" data-cat="${esc(r.cat)}">Edit plan</button></div>
    </div>`).join('')}
  </div></section>`;
}

export function viewGoals(s) {
  return `
  <h1>Savings goals</h1>
  <p class="lede">Four things the household is saving toward. Add money in one tap and watch the finish date move closer.</p>
  <div class="goal-grid">
    ${s.goals.map((g) => {
      const pct = Math.min(100, (g.saved / g.target) * 100);
      const proj = goalProjection(g);
      const finish = proj.done ? 'Funded ✓' : `≈ ${proj.months} months left · $${g.monthly.toLocaleString()}/mo`;
      return `<section class="card goal-card" data-id="${g.id}">
        <h2>${esc(g.name)}</h2>
        <p class="goal-numbers"><strong>${fmt(g.saved)}</strong> of ${fmt(g.target)}</p>
        <div class="meter"><span class="meter-fill" style="width:${pct}%"></span></div>
        <p class="card-note">${Math.round(pct)}% funded · ${finish}</p>
        <p class="card-note">${esc(g.note)}</p>
        <div class="goal-actions">
          <button type="button" data-action="goal-add" data-id="${g.id}" data-amount="50">+$50</button>
          <button type="button" data-action="goal-add" data-id="${g.id}" data-amount="100">+$100</button>
          <button type="button" data-action="goal-add" data-id="${g.id}" data-amount="250">+$250</button>
        </div>
      </section>`;
    }).join('')}
  </div>
  <section class="card">
    <h2>Start a new goal</h2>
    <form id="goal-form" class="inline-form">
      <input name="name" required placeholder="Goal name, e.g. New roof" aria-label="Goal name">
      <input name="target" type="number" min="1" step="1" required placeholder="Target $" aria-label="Target amount">
      <input name="monthly" type="number" min="1" step="1" required placeholder="$ per month" aria-label="Monthly amount">
      <button type="submit" class="btn-primary">Add goal</button>
    </form>
  </section>`;
}

export function viewAccounts(s) {
  const nw = netWorth(s);
  const series = nw.series.map((p) => ({ label: p.ym.slice(5), value: p.value }));
  return `
  <h1>Accounts & net worth</h1>
  <p class="lede">Everything the household owns, minus what it owes. The line is built from the ledger itself — each month's saving moves it.</p>
  <section class="card networth-card">
    <p class="stat-label">Household net worth</p>
    <p class="stat-value big">${fmt(nw.total)}</p>
    <p class="card-note">Up ${fmt(nw.total - nw.series[0].value)} since January, from ${fmt(nw.series[0].value)}.</p>
    ${lineChart(series, { color: '#1f4d3a' })}
  </section>
  <div class="account-grid">
    ${s.accounts.map((a) => `<section class="card account-card">
      <h2>${esc(a.name)}</h2>
      <p class="stat-value ${a.balance < 0 ? 'neg' : ''}">${a.balance < 0 ? '−' : ''}${fmt(Math.abs(a.balance))}</p>
      <p class="card-note">${esc(a.type)}</p>
      <p class="card-note">${esc(a.note)}</p>
    </section>`).join('')}
  </div>
  <section class="card">
    <h2>Where the money sits</h2>
    <p class="card-note">Checking covers bills and daily spending; savings holds the emergency fund; the Amex is paid in full every month, so its balance is this month's charges, not debt; the Roth IRA and brokerage are long-term and never touched for bills.</p>
  </section>`;
}

export function viewReports(s) {
  const t = yearTotals(s);
  const series = monthSeries(s);
  const byCat = yearByCategory(s);
  const nets = series.map((m) => ({ m: m.ym, net: m.income - m.spending }));
  const best = [...nets].sort((a, b) => b.net - a.net)[0];
  const worst = [...nets].sort((a, b) => a.net - b.net)[0];
  const top = topPayees(s, 5);
  return `
  <h1>Year in review — 2026</h1>
  <p class="lede">Twelve months, one page. The whole year for the Okafor household, January through December.</p>
  <div class="stat-grid">
    ${statCard('Year income', fmt(t.income), 'Paychecks, side work, interest & refunds')}
    ${statCard('Year spending', fmt(t.spending), 'Across 13 categories')}
    ${statCard('Year saved', fmt(t.saved), `${Math.round((t.saved / t.income) * 100)}% of income kept`)}
    ${statCard('Best month', monthLabel(best.m), `Saved ${fmt(best.net)}`)}
  </div>
  <section class="card">
    <h2>Income vs spending, month by month</h2>
    ${dualBars(series.map((m) => ({ label: m.label, a: m.income, b: m.spending })))}
    <p class="card-note"><span class="dot" style="background:#1f4d3a"></span> Income &nbsp; <span class="dot" style="background:#c29b2e"></span> Spending</p>
  </section>
  <div class="card-grid">
    <section class="card">
      <h2>Where the year went</h2>
      ${hbars(byCat.slice(0, 8).map(([cat, v]) => ({ label: cat, value: v, color: CATEGORIES[cat]?.color })))}
    </section>
    <section class="card">
      <h2>Best & leanest months</h2>
      <p class="card-note"><strong>${monthLabel(best.m)}</strong> was the best month — ${fmt(best.net)} saved.</p>
      <p class="card-note"><strong>${monthLabel(worst.m)}</strong> was the leanest — ${fmt(worst.net)} saved, after the braces payment and the Lagos deposit.</p>
      <p class="card-note">Even the leanest month stayed positive: the household never spent more than it earned in 2026.</p>
      <h2>Top payees of the year</h2>
      <ol class="rank-list">${top.map(([name, v]) => `<li><span>${esc(name)}</span><strong>${fmt0(v)}</strong></li>`).join('')}</ol>
    </section>
  </div>`;
}

export function viewInsights(s) {
  const ym = s.month;
  const findings = computeInsights(s, ym);
  const rows = deltaTable(s, ym);
  const top = topPayeesFn(s, 5);
  return `
  <h1>Insights</h1>
  <p class="lede">Findings computed from the ledger for ${monthLabel(ym)} — no opinions, just the numbers talking.</p>
  <div class="insight-grid">
    ${findings.map((f) => `<section class="card insight ${f.tone}"><h2>${esc(f.title)}</h2><p>${esc(f.body)}</p></section>`).join('')}
  </div>
  <section class="card">
    <h2>Every category vs last month</h2>
    <table class="delta-table"><thead><tr><th>Category</th><th>This month</th><th>Last month</th><th>Change</th></tr></thead>
    <tbody>${rows.map((r) => `<tr><td>${esc(r.cat)}</td><td>${fmt(r.cur)}</td><td>${fmt(r.prev)}</td><td class="${r.diff > 0 ? 'up' : 'down'}">${r.diff >= 0 ? '+' : '−'}${fmt(Math.abs(r.diff))}</td></tr>`).join('')}</tbody></table>
  </section>
  <section class="card">
    <h2>Top payees of the year</h2>
    <ol class="rank-list">${top.map(([name, v]) => `<li><span>${esc(name)}</span><strong>${fmt0(v)}</strong></li>`).join('')}</ol>
  </section>`;
}

export function viewHousehold(s) {
  const ym = s.month;
  return `
  <h1>Household</h1>
  <p class="lede">The people, the bills, the subscriptions that renew themselves, and the data tools.</p>
  <div class="card-grid">
    <section class="card">
      <h2>People</h2>
      <ul class="member-list">${s.people.map((p) => `<li><strong>${esc(p.name)}</strong><span>${esc(p.role)}</span><span class="muted">${esc(p.payday)}</span></li>`).join('')}</ul>
    </section>
    <section class="card">
      <h2>Bills — ${monthLabel(ym)}</h2>
      <ul class="bill-list">${s.bills.map((b) => `<li><span><strong>${esc(b.name)}</strong><br><span class="muted">Due day ${b.dueDay} · ${esc(b.category)}</span></span>
        ${b.paid[ym] ? '<span class="paid">Paid ✓</span>' : `<span><strong>${fmt(b.amount)}</strong> <button type="button" data-action="pay-bill" data-id="${b.id}">Mark paid</button></span>`}</li>`).join('')}</ul>
    </section>
  </div>
  <section class="card">
    <h2>Recurring charges</h2>
    <p class="card-note">What renews itself every month. Pause one and it stops appearing in next month's plan — it stays on the list so you can turn it back on.</p>
    <ul class="recurring-list">${s.recurring.map((r) => `<li><span><strong>${esc(r.merchant)}</strong> · ${esc(r.category)} · ${fmt(r.amount)} on day ${r.day}</span>
      <span><span class="${r.active ? 'active' : 'paused'}">${r.active ? 'Active' : 'Paused'}</span>
      <button type="button" data-action="toggle-recurring" data-id="${r.id}">${r.active ? 'Pause' : 'Resume'}</button>
      <button type="button" data-action="edit-recurring" data-id="${r.id}">Edit</button></span></li>`).join('')}</ul>
  </section>
  <section class="card">
    <h2>Your data</h2>
    <p class="card-note">Everything lives in this browser's local storage. Export a copy, bring one back, or start the demo over.</p>
    <div class="tool-row">
      <button type="button" data-action="export-json">Export JSON</button>
      <button type="button" data-action="export-csv">Export CSV</button>
      <label class="file-btn">Import file<input type="file" id="import-file" accept=".json,.csv" hidden></label>
      <button type="button" data-action="reset-demo">Reset demo data</button>
    </div>
  </section>`;
}

export function txForm(t = null) {
  const cats = Object.keys(CATEGORIES);
  return `<form id="tx-form" class="modal-form">
    <h2>${t ? 'Edit transaction' : 'New transaction'}</h2>
    <input type="hidden" name="id" value="${t ? esc(t.id) : ''}">
    <label>Merchant<input name="merchant" required value="${t ? esc(t.merchant) : ''}" placeholder="e.g. Publix"></label>
    <label>Amount $<input name="amount" type="number" min="0.01" step="0.01" required value="${t ? t.amount : ''}"></label>
    <label>Date<input name="date" type="date" required value="${t ? t.date : '2026-12-27'}"></label>
    <label>Category<select name="category">${cats.map((c) => `<option ${t && t.category === c ? 'selected' : ''}>${c}</option>`).join('')}</select></label>
    <label>Type<select name="type"><option value="expense" ${!t || t.type === 'expense' ? 'selected' : ''}>Spending</option><option value="income" ${t && t.type === 'income' ? 'selected' : ''}>Income</option></select></label>
    <label>Note<input name="note" value="${t ? esc(t.note || '') : ''}" placeholder="Optional"></label>
    <div class="form-actions"><button type="submit" class="btn-primary">${t ? 'Save changes' : 'Add transaction'}</button>
    <button type="button" data-action="close-modal">Cancel</button></div>
  </form>`;
}

export function budgetForm(cat, plan) {
  return `<form id="budget-form" class="modal-form">
    <h2>Plan for ${esc(cat)}</h2>
    <input type="hidden" name="cat" value="${esc(cat)}">
    <label>Monthly plan $<input name="amount" type="number" min="0" step="1" required value="${plan}"></label>
    <div class="form-actions"><button type="submit" class="btn-primary">Save plan</button>
    <button type="button" data-action="close-modal">Cancel</button></div>
  </form>`;
}

export function recurringForm(r) {
  return `<form id="recurring-form" class="modal-form">
    <h2>Edit ${esc(r.merchant)}</h2>
    <input type="hidden" name="id" value="${esc(r.id)}">
    <label>Amount $<input name="amount" type="number" min="0.01" step="0.01" required value="${r.amount}"></label>
    <label>Day of month<input name="day" type="number" min="1" max="28" required value="${r.day}"></label>
    <div class="form-actions"><button type="submit" class="btn-primary">Save</button>
    <button type="button" data-action="close-modal">Cancel</button></div>
  </form>`;
}
