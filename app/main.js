// NestEgg app shell — hash routing, one delegated event layer, and the
// month switcher. Pages themselves live in views.js; this file only wires
// them up and keeps the shared state (current month, transaction filters,
// which transaction is being edited) in one place.
//
//   #/                dashboard
//   #/transactions    transactions (add, edit, delete, filter, search)
//   #/budgets         monthly plan per category
//   #/goals           savings goals
//   #/reports         six-month income vs expenses
//   #/settings        household, categories, data
//
// window.__shotReady is false while a page renders and true once it is on
// screen, so a screenshot script knows when to capture.

import { DATA_MONTHS, allCategories, categoryById, monthLabel, resetData, save, state, uid } from './store.js';
import { budgetsPage, dashboard, goalsPage, missing, reportsPage, settingsPage, transactionsPage } from './views.js';

const app = document.getElementById('app');
const monthLabelEl = document.getElementById('current-month-label');
const prevBtn = document.getElementById('prev-month');
const nextBtn = document.getElementById('next-month');

// Route name -> [document title, page function]. The dashboard is the empty route.
const PAGES = {
  dashboard: ['Dashboard', dashboard],
  transactions: ['Transactions', (month) => transactionsPage(month, filters, editingId)],
  budgets: ['Budgets', budgetsPage],
  goals: ['Savings Goals', goalsPage],
  reports: ['Reports', reportsPage],
  settings: ['Settings', settingsPage],
};
const KNOWN_ROUTES = Object.keys(PAGES).filter((r) => r !== 'dashboard');

const filters = { q: '', cat: '', kind: '' };
// Id of the transaction being edited, or null when the form is for a new one.
let editingId = null;

function currentRoute() {
  const path = (location.hash || '#/').replace(/^#/, '') || '/';
  if (path === '/' || path === '') return 'dashboard';
  const name = path.replace(/^\//, '').split('/')[0];
  return KNOWN_ROUTES.includes(name) ? name : 'missing';
}

function render() {
  window.__shotReady = false;
  const month = state.month ?? '2026-11';
  const route = currentRoute();
  for (const link of document.querySelectorAll('[data-nav]')) {
    link.classList.toggle('active', link.dataset.nav === route);
  }
  monthLabelEl.textContent = monthLabel(month);
  const idx = DATA_MONTHS.indexOf(month);
  prevBtn.disabled = idx <= 0;
  nextBtn.disabled = idx >= DATA_MONTHS.length - 1;

  const page = PAGES[route];
  if (page) {
    document.title = `${page[0]} · NestEgg`;
    app.innerHTML = page[1](month);
  } else {
    document.title = 'Not found · NestEgg';
    app.innerHTML = missing();
  }
  window.scrollTo(0, 0);
  window.__shotReady = true;
}

// Move to another month in the seed data and remember it.
function setMonth(month) {
  state.month = month;
  save();
  render();
}

prevBtn.addEventListener('click', () => {
  const idx = DATA_MONTHS.indexOf(state.month ?? '2026-11');
  if (idx > 0) setMonth(DATA_MONTHS[idx - 1]);
});
nextBtn.addEventListener('click', () => {
  const idx = DATA_MONTHS.indexOf(state.month ?? '2026-11');
  if (idx < DATA_MONTHS.length - 1) setMonth(DATA_MONTHS[idx + 1]);
});

window.addEventListener('hashchange', () => {
  editingId = null;
  render();
});

// ---- Delegated events: everything inside #app ----

app.addEventListener('input', (event) => {
  const el = event.target;
  // Live search: re-render on each keystroke, then put the caret back.
  if (el.id === 'f-q') {
    filters.q = el.value;
    const pos = el.selectionStart;
    render();
    const again = document.getElementById('f-q');
    if (again) {
      again.focus();
      again.setSelectionRange(pos, pos);
    }
    return;
  }
  if (el.id === 'f-cat') {
    filters.cat = el.value;
    render();
    return;
  }
  if (el.id === 'f-kind') {
    filters.kind = el.value;
    render();
    return;
  }
  if (el.dataset.budget) {
    // Budget amount typed: keep the value, re-render only when the field
    // loses focus (the 'change' event below), so typing stays smooth.
    state.budgets[el.dataset.budget] = Math.max(0, Number(el.value) || 0);
    save();
  }
});

app.addEventListener('change', (event) => {
  if (event.target.dataset.budget) render();
});

// A savings contribution (fixed button or custom amount) is also a
// transaction, so the dashboard and reports move with the goal.
function contribute(goalId, amount) {
  const goal = state.goals.find((g) => g.id === goalId);
  if (!goal || !(amount > 0)) return false;
  goal.saved = Math.min(goal.target, goal.saved + amount);
  state.transactions.push({
    id: uid('t'),
    date: `${state.month ?? '2026-11'}-25`,
    desc: `Transfer — ${goal.name}`,
    cat: 'savings',
    amount: -amount,
  });
  save();
  render();
  return true;
}

app.addEventListener('click', (event) => {
  const el = event.target.closest('button');
  if (!el) return;

  if (el.id === 'toggle-add') {
    editingId = null;
    const form = document.getElementById('tx-form');
    if (form) {
      form.hidden = !form.hidden;
      el.textContent = form.hidden ? '+ Add transaction' : 'Cancel';
    }
    return;
  }
  if (el.id === 'clear-filters') {
    filters.q = '';
    filters.cat = '';
    filters.kind = '';
    render();
    return;
  }
  if (el.dataset.editTx) {
    editingId = el.dataset.editTx;
    render();
    const form = document.getElementById('tx-form');
    if (form) form.hidden = false;
    return;
  }
  if (el.dataset.delTx) {
    const tx = state.transactions.find((t) => t.id === el.dataset.delTx);
    if (tx && window.confirm(`Delete "${tx.desc}" (${tx.amount < 0 ? '-' : '+'}$${Math.abs(tx.amount).toFixed(2)})?`)) {
      state.transactions = state.transactions.filter((t) => t.id !== tx.id);
      save();
      render();
    }
    return;
  }
  if (el.dataset.contribute) {
    contribute(el.dataset.contribute, Number(el.dataset.amount) || 0);
    return;
  }
  if (el.dataset.contributeCustom) {
    const input = document.querySelector(`[data-custom-amount="${el.dataset.contributeCustom}"]`);
    const amount = input ? Number(input.value) || 0 : 0;
    if (!contribute(el.dataset.contributeCustom, amount) && input) input.focus();
    return;
  }
  if (el.dataset.delCat) {
    const cat = categoryById(el.dataset.delCat);
    if (cat && window.confirm(`Remove the "${cat.label}" category? Its transactions stay, filed under Miscellaneous.`)) {
      for (const t of state.transactions) {
        if (t.cat === cat.id) t.cat = 'misc';
      }
      state.customCategories = state.customCategories.filter((c) => c.id !== cat.id);
      delete state.budgets[cat.id];
      save();
      render();
    }
    return;
  }
  if (el.id === 'export-data') {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'nestegg-data.json';
    a.click();
    URL.revokeObjectURL(url);
    return;
  }
  if (el.id === 'reset-data') {
    if (window.confirm('Reset everything to the example Alvarez household? Your changes will be lost.')) {
      resetData();
      filters.q = '';
      filters.cat = '';
      filters.kind = '';
      editingId = null;
      render();
    }
  }
});

app.addEventListener('submit', (event) => {
  event.preventDefault();
  const form = event.target;
  // NB: form.id is shadowed by the hidden control named "id", so read the attribute.
  const formId = form.getAttribute('id');
  const data = new FormData(form);

  if (formId === 'tx-form') {
    const amount = Math.abs(Number(data.get('amount')) || 0);
    if (!amount) return;
    const kind = data.get('kind');
    const id = data.get('id');
    const record = {
      id: id || uid('t'),
      date: String(data.get('date')),
      desc: String(data.get('desc')).trim(),
      cat: String(data.get('cat')),
      amount: kind === 'in' ? amount : -amount,
    };
    if (id) {
      const idx = state.transactions.findIndex((t) => t.id === id);
      if (idx >= 0) state.transactions[idx] = record;
    } else {
      state.transactions.push(record);
    }
    save();
    editingId = null;
    render();
    return;
  }

  if (formId === 'goal-form') {
    const name = String(data.get('name')).trim();
    const target = Number(data.get('target')) || 0;
    const date = String(data.get('date'));
    if (!name || !target) return;
    state.goals.push({ id: uid('g'), name, note: 'A new goal — add a note in Settings later.', target, saved: 0, targetDate: date });
    save();
    render();
    return;
  }

  if (formId === 'settings-form') {
    state.householdName = String(data.get('householdName')).trim() || 'My Household';
    state.currency = String(data.get('currency'));
    save();
    render();
    return;
  }

  if (formId === 'category-form') {
    const label = String(data.get('label')).trim();
    const budget = Math.max(0, Number(data.get('budget')) || 0);
    if (!label) return;
    const slug = label.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    const id = `custom-${slug || uid('c')}`;
    if (allCategories().some((c) => c.id === id)) return;
    state.customCategories.push({ id, label, color: '#57534e', budget, custom: true });
    state.budgets[id] = budget;
    save();
    render();
  }
});

render();
