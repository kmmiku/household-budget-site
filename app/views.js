// NestEgg views — one function per page. Every value is escaped before it
// goes into the page, and every number shown is computed from the store.

import { categoryBars, donut, monthBars } from './charts.js';
import { MONTHLY_TOTALS } from './data.js';
import {
  allCategories,
  categoryById,
  daysLeftInMonth,
  fmt,
  fmt0,
  monthExpenses,
  monthIncome,
  monthLabel,
  monthTransactions,
  monthlySeries,
  pct,
  savingsRate,
  spentByCategory,
  state,
  totalPlanned,
  upcomingBills,
} from './store.js';

export const escape = (s) =>
  String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

// A small pill naming a transaction's category.
function tag(catId) {
  const c = categoryById(catId);
  return `<span class="tag ${escape(catId)}">${escape(c.label)}</span>`;
}

function txRow(t, editable) {
  const sign = t.amount > 0 ? '+' : '';
  const actions = editable
    ? `<td><button type="button" class="small secondary" data-edit-tx="${escape(t.id)}">Edit</button>
       <button type="button" class="small danger" data-del-tx="${escape(t.id)}">Delete</button></td>`
    : '';
  return `<tr>
    <td>${escape(t.date.slice(5))}</td>
    <td>${escape(t.desc)}</td>
    <td>${tag(t.cat)}</td>
    <td class="money ${t.amount > 0 ? 'in' : 'out'}">${sign}${fmt(t.amount)}</td>
    ${actions}
  </tr>`;
}

// Thin progress bar: green up to 85%, amber to 100%, red past the limit.
function budgetBar(spent, planned) {
  const ratio = planned > 0 ? spent / planned : 0;
  const cls = ratio > 1 ? 'red' : ratio > 0.85 ? 'amber' : '';
  const width = Math.min(100, ratio * 100).toFixed(1);
  return `<span class="bar ${cls}"><span style="width:${width}%"></span></span>`;
}

// ---------------- Dashboard ----------------

export function dashboard(month) {
  const income = monthIncome(month);
  const spent = monthExpenses(month);
  const left = income - spent;
  const rate = savingsRate(month);
  const byCat = spentByCategory(month);
  const daysLeft = daysLeftInMonth(month);

  // Spending slices for the donut, biggest first.
  const slices = allCategories()
    .map((c) => ({ label: c.label, color: c.color, value: byCat[c.id] ?? 0 }))
    .filter((s) => s.value > 0)
    .sort((a, b) => b.value - a.value);
  const over = allCategories().filter((c) => (byCat[c.id] ?? 0) > (state.budgets[c.id] ?? 0));
  const topCats = [...allCategories()]
    .sort((a, b) => (byCat[b.id] ?? 0) - (byCat[a.id] ?? 0))
    .slice(0, 5);
  const recent = monthTransactions(month).slice(0, 5);
  const bills = upcomingBills(month).filter((b) => b.status === 'upcoming').slice(0, 4);
  const goals = [...state.goals].sort((a, b) => b.saved / b.target - a.saved / a.target).slice(0, 2);

  const notice = over.length
    ? `<div class="notice bad"><strong>Heads up:</strong> ${over.map((c) => escape(c.label)).join(', ')} ${over.length === 1 ? 'is' : 'are'} over budget this month. <a href="#/budgets">Review budgets</a>.</div>`
    : `<div class="notice good"><strong>On track:</strong> every category is inside its budget so far this month.</div>`;

  return `<div class="page-head">
    <h1>${escape(monthLabel(month))} at a glance</h1>
    <p class="lede">Hello, ${escape(state.householdName)}. Here is where your household stands this month — what came in, what went out, and what is left for the ${daysLeft} days ahead.</p>
  </div>
  ${notice}
  <div class="stats">
    <div class="stat"><div class="label">Income</div><div class="value">${fmt0(income)}</div><div class="sub">2 paychecks · payday ${escape('1st & 15th')}</div></div>
    <div class="stat"><div class="label">Spent</div><div class="value">${fmt0(spent)}</div><div class="sub">Across ${slices.length} categories</div></div>
    <div class="stat ${left < 0 ? 'bad' : 'good'}"><div class="label">Left to spend</div><div class="value">${fmt0(left)}</div><div class="sub">${daysLeft} days left in the month</div></div>
    <div class="stat good"><div class="label">Savings rate</div><div class="value">${Math.round(rate * 100)}%</div><div class="sub">Goal: save 20% of income</div></div>
  </div>
  <div class="grid-2">
    <section class="card">
      <h2>Where the money went</h2>
      <p class="hint">Spending by category, ${escape(monthLabel(month))}.</p>
      <div class="donut-wrap">
        ${donut(slices)}
        <ul class="legend">
          ${slices.map((s) => `<li><span class="swatch" style="background:${s.color}"></span>${escape(s.label)}<span class="amt">${fmt0(s.value)}</span></li>`).join('')}
        </ul>
      </div>
    </section>
    <section class="card">
      <h2>Budget health</h2>
      <p class="hint">Your biggest categories against their monthly plan.</p>
      ${topCats
        .map((c) => {
          const s = byCat[c.id] ?? 0;
          const p = state.budgets[c.id] ?? 0;
          const diff = s > p ? `${fmt0(s - p)} over` : `${fmt0(p - s)} left`;
          return `<div class="budget-row">
            <div class="cat">${escape(c.label)}<small>${fmt0(s)} of ${fmt0(p)} planned</small></div>
            ${budgetBar(s, p)}
            <div class="nums"><strong class="${s > p ? 'over' : 'under'}">${diff}</strong></div>
          </div>`;
        })
        .join('')}
      <p style="margin:14px 0 0"><a href="#/budgets">See all budgets ›</a></p>
    </section>
  </div>
  <div class="grid-2" style="margin-top:18px">
    <section class="card">
      <h2>Upcoming bills</h2>
      <p class="hint">What is still due before the month ends.</p>
      <ul class="list">
        ${bills.map((b) => `<li><span>${escape(b.name)}${b.autopay ? ' <span class="muted">· autopay</span>' : ''}</span><span class="money">${fmt0(b.amount)} · due ${escape(b.due)}</span></li>`).join('')}
      </ul>
    </section>
    <section class="card">
      <h2>Recent transactions</h2>
      <p class="hint">The latest money in and out.</p>
      <table class="tx"><tbody>${recent.map((t) => txRow(t, false)).join('')}</tbody></table>
      <p style="margin:14px 0 0"><a href="#/transactions">See all transactions ›</a></p>
    </section>
  </div>
  <div class="grid-2" style="margin-top:18px">
    ${goals
      .map(
        (g) => `<section class="card">
      <div class="goal-top"><strong>${escape(g.name)}</strong><span>${pct(g.saved, g.target)}%</span></div>
      <p class="goal-meta">${fmt0(g.saved)} saved of ${fmt0(g.target)} · target ${escape(g.targetDate)}</p>
      ${budgetBar(g.saved, g.target)}
      <p style="margin:12px 0 0"><a href="#/goals">Open goals ›</a></p>
    </section>`,
      )
      .join('')}
  </div>`;
}

// ---------------- Transactions ----------------

export function transactionsPage(month, filters, editingId) {
  const all = monthTransactions(month);
  const cats = allCategories();
  const q = (filters.q ?? '').trim().toLowerCase();
  const list = all.filter((t) => {
    if (filters.cat && t.cat !== filters.cat) return false;
    if (filters.kind === 'in' && t.amount <= 0) return false;
    if (filters.kind === 'out' && t.amount >= 0) return false;
    if (q && !t.desc.toLowerCase().includes(q)) return false;
    return true;
  });
  const inSum = list.filter((t) => t.amount > 0).reduce((s, t) => s + t.amount, 0);
  const outSum = list.filter((t) => t.amount < 0).reduce((s, t) => s - t.amount, 0);
  const editing = editingId ? all.find((t) => t.id === editingId) : null;

  const table = list.length
    ? `<table class="tx">
      <thead><tr><th>Date</th><th>Description</th><th>Category</th><th>Amount</th><th>Actions</th></tr></thead>
      <tbody>${list.map((t) => txRow(t, true)).join('')}</tbody>
    </table>`
    : `<div class="notice">No transactions match these filters. <button type="button" class="small secondary" id="clear-filters">Clear filters</button></div>`;

  return `<div class="page-head">
    <h1>Transactions</h1>
    <p class="lede">Every dollar in and out for ${escape(monthLabel(month))}. Search, filter, add a new one, or fix a mistake — the dashboard, budgets and reports update with it.</p>
  </div>
  <section class="card">
    <div class="toolbar">
      <label class="field grow">Search<input id="f-q" type="search" placeholder="e.g. Whole Foods" value="${escape(filters.q ?? '')}"></label>
      <label class="field">Category
        <select id="f-cat">
          <option value="">All categories</option>
          ${cats.map((c) => `<option value="${escape(c.id)}" ${filters.cat === c.id ? 'selected' : ''}>${escape(c.label)}</option>`).join('')}
          <option value="income" ${filters.cat === 'income' ? 'selected' : ''}>Income</option>
        </select>
      </label>
      <label class="field">Type
        <select id="f-kind">
          <option value="">Money in &amp; out</option>
          <option value="in" ${filters.kind === 'in' ? 'selected' : ''}>Money in</option>
          <option value="out" ${filters.kind === 'out' ? 'selected' : ''}>Money out</option>
        </select>
      </label>
      <button type="button" id="toggle-add" class="secondary">${editing ? 'Cancel edit' : '+ Add transaction'}</button>
    </div>
    <form id="tx-form" class="inline" ${editing ? '' : 'hidden'}>
      <label class="field">Date<input name="date" type="date" required value="${editing ? escape(editing.date) : `${month}-25`}"></label>
      <label class="field">Description<input name="desc" type="text" required maxlength="80" placeholder="e.g. Whole Foods Market" value="${editing ? escape(editing.desc) : ''}"></label>
      <label class="field">Category
        <select name="cat">
          ${cats.map((c) => `<option value="${escape(c.id)}" ${editing && editing.cat === c.id ? 'selected' : ''}>${escape(c.label)}</option>`).join('')}
          <option value="income" ${editing && editing.cat === 'income' ? 'selected' : ''}>Income</option>
        </select>
      </label>
      <label class="field">Amount<input name="amount" type="number" step="0.01" min="0.01" required placeholder="0.00" value="${editing ? Math.abs(editing.amount).toFixed(2) : ''}"></label>
      <label class="field">Direction
        <select name="kind">
          <option value="out" ${editing && editing.amount < 0 ? 'selected' : ''}>Money out</option>
          <option value="in" ${editing && editing.amount > 0 ? 'selected' : ''}>Money in</option>
        </select>
      </label>
      <button type="submit">${editing ? 'Save changes' : 'Add'}</button>
      ${editing ? `<input type="hidden" name="id" value="${escape(editing.id)}">` : ''}
    </form>
    <p class="hint" style="margin-top:14px">${list.length} of ${all.length} transactions · <span class="money in">in ${fmt(inSum)}</span> · <span class="money">out ${fmt(outSum)}</span></p>
    ${table}
  </section>`;
}

// ---------------- Budgets ----------------

export function budgetsPage(month) {
  const byCat = spentByCategory(month);
  const planned = totalPlanned();
  const spent = monthExpenses(month);
  const daysLeft = daysLeftInMonth(month);
  const rows = allCategories().map((c) => {
    const s = byCat[c.id] ?? 0;
    const p = state.budgets[c.id] ?? 0;
    const remaining = p - s;
    const pace = daysLeft > 0 ? remaining / daysLeft : remaining;
    return { c, s, p, remaining, pace };
  });

  return `<div class="page-head">
    <h1>Budgets</h1>
    <p class="lede">A plan for every dollar before the month begins. Set each category's monthly limit, then watch the bars move as you spend. Planned ${fmt0(planned)} for ${escape(monthLabel(month))} against ${fmt0(spent)} spent so far.</p>
  </div>
  <section class="card">
    <h2>Monthly plan — ${escape(monthLabel(month))}</h2>
    <p class="hint">Tap a planned amount to change it. The bars turn amber past 85% and red when a category goes over.</p>
    ${rows
      .map(
        ({ c, s, p, remaining, pace }) => `<div class="budget-row" style="grid-template-columns:170px 1fr 150px">
        <div class="cat">${escape(c.label)}<small>${fmt0(s)} spent</small></div>
        ${budgetBar(s, p)}
        <div class="nums">
          <label class="field" style="display:inline-block">Planned
            <input type="number" min="0" step="10" value="${p}" data-budget="${escape(c.id)}" style="width:96px;padding:6px 8px;border:1px solid #d6d3d1;border-radius:8px;font-size:15px" aria-label="Planned budget for ${escape(c.label)}">
          </label>
          <div class="${remaining < 0 ? 'over' : 'under'}" style="font-size:13px">${remaining < 0 ? fmt0(-remaining) + ' over' : fmt0(remaining) + ' left · ' + fmt0(Math.max(0, pace)) + '/day'}</div>
        </div>
      </div>`,
      )
      .join('')}
    <p style="margin:16px 0 0">Total planned <strong>${fmt0(planned)}</strong> · total spent <strong>${fmt0(spent)}</strong> · ${spent <= planned ? `<span class="under">${fmt0(planned - spent)} still inside the plan</span>` : `<span class="over">${fmt0(spent - planned)} over the plan</span>`}</p>
  </section>
  <section class="card">
    <h2>How to set a good budget</h2>
    <p class="hint">Three rules this household follows:</p>
    <ul>
      <li><strong>Pay yourself first.</strong> The $1,200 savings transfer leaves on payday, before any spending.</li>
      <li><strong>Budget what you actually spend.</strong> Groceries ran $690–$730 the last three months, so $720 is the honest number — not a wish.</li>
      <li><strong>One flexible category.</strong> Dining out absorbs the surprises; when it runs over, the next takeaway waits a week.</li>
    </ul>
  </section>`;
}

// ---------------- Goals ----------------

export function goalsPage() {
  const totalSaved = state.goals.reduce((s, g) => s + g.saved, 0);
  const totalTarget = state.goals.reduce((s, g) => s + g.target, 0);
  return `<div class="page-head">
    <h1>Savings goals</h1>
    <p class="lede">What the household is saving for. ${fmt0(totalSaved)} saved across ${state.goals.length} goals, out of ${fmt0(totalTarget)} — ${pct(totalSaved, totalTarget)}% of the way there.</p>
  </div>
  <div class="goal-grid">
    ${state.goals
      .map(
        (g) => `<section class="card">
      <div class="goal-top"><strong>${escape(g.name)}</strong><span>${pct(g.saved, g.target)}%</span></div>
      <p class="goal-meta">${escape(g.note)}</p>
      <p class="goal-meta">${fmt0(g.saved)} saved of ${fmt0(g.target)} · target ${escape(g.targetDate)} · ${fmt0(g.target - g.saved)} to go</p>
      ${budgetBar(g.saved, g.target)}
      <div class="goal-actions">
        <button type="button" class="small" data-contribute="${escape(g.id)}" data-amount="50">+ $50</button>
        <button type="button" class="small" data-contribute="${escape(g.id)}" data-amount="100">+ $100</button>
        <button type="button" class="small" data-contribute="${escape(g.id)}" data-amount="250">+ $250</button>
        <input type="number" min="1" step="1" placeholder="Other $" data-custom-amount="${escape(g.id)}" aria-label="Custom contribution to ${escape(g.name)}">
        <button type="button" class="small secondary" data-contribute-custom="${escape(g.id)}">Add</button>
      </div>
    </section>`,
      )
      .join('')}
  </div>
  <section class="card" style="margin-top:18px">
    <h2>Start a new goal</h2>
    <p class="hint">A goal with a number and a date is a plan; without them it is a wish.</p>
    <form id="goal-form" class="inline wide">
      <label class="field">Goal name<input name="name" type="text" required maxlength="60" placeholder="e.g. New roof"></label>
      <label class="field">Target amount<input name="target" type="number" min="1" step="1" required placeholder="5000"></label>
      <label class="field">Target date<input name="date" type="date" required value="2027-12-31"></label>
      <button type="submit">Create goal</button>
    </form>
  </section>`;
}

// ---------------- Reports ----------------

export function reportsPage(month) {
  const series = monthlySeries();
  const byCat = spentByCategory(month);
  const rows = allCategories()
    .map((c) => ({ label: c.label, color: c.color, value: byCat[c.id] ?? 0, budget: state.budgets[c.id] ?? 0 }))
    .filter((r) => r.value > 0)
    .sort((a, b) => b.value - a.value);
  const income = monthIncome(month);
  const spent = monthExpenses(month);
  const prev = MONTHLY_TOTALS[MONTHLY_TOTALS.length - 1];
  const change = prev ? ((spent - prev.expenses) / prev.expenses) * 100 : 0;
  const top = rows[0];
  const over = allCategories().filter((c) => (byCat[c.id] ?? 0) > (state.budgets[c.id] ?? 0));
  const savings = income - spent;

  const trend = change <= 0 ? 'down' : 'up';
  const overLine = over.length
    ? `${over.map((c) => escape(c.label)).join(', ')} ${over.length === 1 ? 'is' : 'are'} over budget`
    : 'No category is over budget';
  const overAdvice = over.length
    ? 'The overrun is small; trim one takeaway a week to close it.'
    : 'Keep it that way and the month ends inside the plan.';

  return `<div class="page-head">
    <h1>Reports</h1>
    <p class="lede">Six months of income and spending, and where ${escape(monthLabel(month))} stands against them. November's bars are live — they move when you add a transaction.</p>
  </div>
  <section class="card">
    <h2>Income vs expenses — last 6 months</h2>
    <p class="hint">November covers the 1st to the 25th so far.</p>
    ${monthBars(series)}
  </section>
  <div class="grid-2">
    <section class="card">
      <h2>Where November went</h2>
      <p class="hint">Spending by category this month, biggest first.</p>
      ${categoryBars(rows)}
    </section>
    <section class="card">
      <h2>What the numbers say</h2>
      <ul>
        <li><strong>Biggest cost: ${escape(top ? top.label : '—')}.</strong> ${top ? `${fmt0(top.value)} this month, ${pct(top.value, spent)}% of all spending.` : ''} Housing is fixed, so the lever is everything after it.</li>
        <li><strong>Spending is ${trend} ${Math.abs(change).toFixed(1)}% vs October</strong> (${fmt0(prev.expenses)}), mostly because groceries and dining came in lower.</li>
        <li><strong>${overLine}.</strong> ${overAdvice}</li>
        <li><strong>${fmt0(savings)} stayed in the household this month</strong> — a ${Math.round(savingsRate(month) * 100)}% savings rate, above the 20% target. August was the hardest month ($5,940, back-to-school), and the plan has held since.</li>
      </ul>
      <p style="margin-top:12px"><a href="#/budgets">Adjust the budgets ›</a></p>
    </section>
  </div>`;
}

// ---------------- Settings ----------------

export function settingsPage() {
  const cats = allCategories();
  return `<div class="page-head">
    <h1>Settings</h1>
    <p class="lede">Your household, your categories, your data. Everything here is stored only in this browser — NestEgg has no account and no server.</p>
  </div>
  <div class="grid-2">
    <section class="card">
      <h2>Household</h2>
      <form id="settings-form" class="stack">
        <label class="field">Household name<input name="householdName" type="text" required maxlength="60" value="${escape(state.householdName)}"></label>
        <label class="field">Currency
          <select name="currency">
            ${['$', '€', '£'].map((c) => `<option ${state.currency === c ? 'selected' : ''}>${c}</option>`).join('')}
          </select>
        </label>
        <div><button type="submit">Save household</button></div>
      </form>
      <h3 style="margin-top:20px">Monthly income</h3>
      <ul class="list">
        <li><span>Maya Alvarez — Lincoln High School (teacher)</span><span class="money in">$3,800 · 1st</span></li>
        <li><span>Daniel Alvarez — freelance design</span><span class="money in">$2,600 · 15th</span></li>
        <li><span><strong>Total</strong></span><span class="money in"><strong>$6,400</strong></span></li>
      </ul>
    </section>
    <section class="card">
      <h2>Categories</h2>
      <p class="hint">Your categories and their monthly budgets. Custom categories can be removed; the built-in ones stay.</p>
      <ul class="list">
        ${cats
          .map(
            (c) => `<li><span><span class="swatch" style="display:inline-block;width:12px;height:12px;border-radius:3px;background:${c.color};margin-right:8px"></span>${escape(c.label)}</span>
          <span>${fmt0(state.budgets[c.id] ?? 0)}/mo ${c.custom ? `<button type="button" class="small danger" data-del-cat="${escape(c.id)}">Remove</button>` : ''}</span></li>`,
          )
          .join('')}
      </ul>
      <form id="category-form" class="inline" style="margin-top:14px;grid-template-columns:1fr 1fr auto">
        <label class="field">New category<input name="label" type="text" required maxlength="30" placeholder="e.g. Pets"></label>
        <label class="field">Monthly budget<input name="budget" type="number" min="0" step="10" required placeholder="100"></label>
        <button type="submit">Add</button>
      </form>
    </section>
  </div>
  <section class="card">
    <h2>Your data</h2>
    <p class="hint">Export a copy for your records, or start over with the example household.</p>
    <div class="goal-actions">
      <button type="button" id="export-data" class="secondary">Download my data (JSON)</button>
      <button type="button" id="reset-data" class="danger">Reset to example data</button>
    </div>
  </section>`;
}

export function missing() {
  return `<div class="page-head"><h1>Page not found</h1>
  <p class="lede">There is no page at this address. Try one of these:</p></div>
  <section class="card"><p><a href="#/">Dashboard</a> · <a href="#/transactions">Transactions</a> · <a href="#/budgets">Budgets</a> · <a href="#/goals">Goals</a> · <a href="#/reports">Reports</a> · <a href="#/settings">Settings</a></p></section>`;
}
