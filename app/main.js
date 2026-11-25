// NestEgg — hash router and all the wiring. One render from the store on every
// change, so the dashboard, budgets, goals and reports can never disagree.
//
//   #/                dashboard
//   #/transactions    transactions (add, edit, delete, filter, search)
//   #/budgets         monthly plan per category
//   #/goals           savings goals
//   #/reports         six-month income vs expenses
//   #/settings        household, categories, data
//
// window.__shotReady is false while a page renders and true once it is on screen,
// so a screenshot script knows when to capture.

import { DATA_MONTHS, allCategories, categoryById, monthLabel, resetData, save, state, uid } from './store.js';
import { budgetsPage, dashboard, goalsPage, missing, reportsPage, settingsPage, transactionsPage } from './views.js';

const app = document.getElementById('app');
const monthLabelEl = document.getElementById('current-month-label');
const prevBtn = document.getElementById('prev-month');
const nextBtn = document.getElementById('next-month');

const filters = { q: '', cat: '', kind: '' };
let editingId = null;

function currentRoute() {
  const hash = location.hash || '#/';
  const path = hash.replace(/^#/, '') || '/';
  if (path === '/' || path === '') return 'dashboard';
  const name = path.replace(/^\//, '').split('/')[0];
  return ['transactions', 'budgets', 'goals', 'reports', 'settings'].includes(name) ? name : 'missing';
}

function render() {
  window.__shotReady = false;
  const month = state.month ?? '2026-11';
  const route = currentRoute();
  document.querySelectorAll('[data-nav]').forEach((a) => {
    a.classList.toggle('active', a.dataset.nav === route);
  });
  monthLabelEl.textContent = monthLabel(month);
  const idx = DATA_MONTHS.indexOf(month);
  prevBtn.disabled = idx <= 0;
  nextBtn.disabled = idx >= DATA_MONTHS.length - 1;

  if (route === 'dashboard') {
    document.title = `Dashboard · NestEgg`;
    app.innerHTML = dashboard(month);
  } else if (route === 'transactions') {
    document.title = `Transactions · NestEgg`;
    app.innerHTML = transactionsPage(month, filters, editingId);
  } else if (route === 'budgets') {
    document.title = `Budgets · NestEgg`;
    app.innerHTML = budgetsPage(month);
  } else if (route === 'goals') {
    document.title = `Savings Goals · NestEgg`;
    app.innerHTML = goalsPage();
  } else if (route === 'reports') {
    document.title = `Reports · NestEgg`;
    app.innerHTML = reportsPage(month);
  } else if (route === 'settings') {
    document.title = `Settings · NestEgg`;
    app.innerHTML = settingsPage();
  } else {
    document.title = `Not found · NestEgg`;
    app.innerHTML = missing();
  }
  window.scrollTo(0, 0);
  window.__shotReady = true;
}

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
  if (el.id === 'f-q') {
    filters.q = el.value;
    const pos = el.selectionStart;
    render();
    const again = document.getElementById('f-q');
    if (again) {
      again.focus();
      again.setSelectionRange(pos, pos);
    }
  }
  if (el.id === 'f-cat') {
    filters.cat = el.value;
    render();
  }
  if (el.id === 'f-kind') {
    filters.kind = el.value;
    render();
  }
  if (el.dataset.budget) {
    const value = Math.max(0, Number(el.value) || 0);
    state.budgets[el.dataset.budget] = value;
    save();
    // Do not re-render on every keystroke: the bar below is updated on change.
  }
});

app.addEventListener('change', (event) => {
  const el = event.target;
  if (el.dataset.budget) {
    render();
  }
  if (el.dataset.customAmount) {
    // Custom contribution amount typed; applied by the Add button beside it.
  }
});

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
    const goal = state.goals.find((g) => g.id === el.dataset.contribute);
    const amount = Number(el.dataset.amount) || 0;
    if (goal && amount > 0) {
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
    }
    return;
  }
  if (el.dataset.contributeCustom) {
    const goal = state.goals.find((g) => g.id === el.dataset.contributeCustom);
    const input = document.querySelector(`[data-custom-amount="${el.dataset.contributeCustom}"]`);
    const amount = input ? Number(input.value) || 0 : 0;
    if (goal && amount > 0) {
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
    } else if (input) {
      input.focus();
    }
    return;
  }
  if (el.dataset.delCat) {
    const cat = categoryById(el.dataset.delCat);
    if (cat && window.confirm(`Remove the "${cat.label}" category? Its transactions stay, filed under Miscellaneous.`)) {
      state.transactions.forEach((t) => {
        if (t.cat === cat.id) t.cat = 'misc';
      });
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
    return;
  }
});

app.addEventListener('submit', (event) => {
  event.preventDefault();
  const form = event.target;
  // NB: form.id is shadowed by a control named "id", so read the attribute.
  const formId = form.getAttribute('id');
  const data = new FormData(form);

  if (formId === 'tx-form') {
    const amount = Math.abs(Number(data.get('amount')) || 0);
    const kind = data.get('kind');
    const id = data.get('id');
    if (!amount) return;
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
    const id = `custom-${label.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || uid('c')}`;
    if (allCategories().some((c) => c.id === id)) return;
    state.customCategories.push({ id, label, color: '#57534e', budget, custom: true });
    state.budgets[id] = budget;
    save();
    render();
  }
});

render();
