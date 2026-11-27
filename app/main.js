// KeepHouse main: the router, the month switcher, and every button.
// Pages are rendered by views.js; this file mounts them and handles
// all the doing — add, edit, delete, pay, save, import and export.

import { getState, monthLabel, listMonths, addTransaction, updateTransaction, deleteTransaction, setBudget, addGoal, moveGoal, deleteGoal, toggleBillPaid, resetDemo, exportJSON, exportCSV, importRows, categoryOf, incomeCategoryOf, CATEGORIES, INCOME_CATEGORIES, CURRENT_MONTH } from './store.js';
import { overview, transactionsPage, budgetsPage, goalsPage, insightsPage, householdPage, missingPage } from './views.js';

const app = document.getElementById('app');
const monthLabelEl = document.getElementById('current-month-label');

let month = CURRENT_MONTH;
let filters = { q: '', category: 'all', type: 'all', sort: 'date' };
let editingId = null;

const PAGES = [
  { hash: '#/', id: 'overview', label: 'Overview', render: () => overview(month) },
  { hash: '#/transactions', id: 'transactions', label: 'Transactions', render: () => transactionsPage(month, filters) },
  { hash: '#/budgets', id: 'budgets', label: 'Plan', render: () => budgetsPage(month) },
  { hash: '#/goals', id: 'goals', label: 'Goals', render: () => goalsPage() },
  { hash: '#/insights', id: 'insights', label: 'Insights', render: () => insightsPage(month) },
  { hash: '#/household', id: 'household', label: 'Household', render: () => householdPage(month) },
];

function currentPage() {
  const hash = location.hash || '#/';
  return PAGES.find((p) => hash === p.hash || hash.startsWith(p.hash + '?')) || null;
}

function render() {
  const page = currentPage();
  monthLabelEl.textContent = monthLabel(month);
  document.querySelectorAll('[data-nav]').forEach((a) => a.classList.toggle('active', page && a.dataset.nav === page.id));
  app.innerHTML = page ? page.render() : missingPage();
  bindFilters();
}

function setMonth(next) {
  const months = listMonths();
  if (months.includes(next)) { month = next; render(); }
}

function toast(msg) {
  let el = document.querySelector('.toast');
  if (!el) {
    el = document.createElement('div');
    el.className = 'toast';
    el.setAttribute('role', 'status');
    document.body.appendChild(el);
  }
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(el._t);
  el._t = setTimeout(() => el.classList.remove('show'), 2600);
}

function download(filename, text, type) {
  const blob = new Blob([text], { type });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

// --- modal ----------------------------------------------------------------------
function openModal(title, bodyHtml) {
  closeModal();
  const wrap = document.createElement('div');
  wrap.className = 'modal-backdrop';
  wrap.innerHTML = `<div class="modal" role="dialog" aria-label="${title}">
    <h2>${title}</h2>
    <div class="modal-body">${bodyHtml}</div>
  </div>`;
  wrap.addEventListener('click', (e) => { if (e.target === wrap) closeModal(); });
  document.body.appendChild(wrap);
  const first = wrap.querySelector('input, select');
  if (first) first.focus();
  return wrap;
}

function closeModal() {
  document.querySelector('.modal-backdrop')?.remove();
}

function txForm(tx) {
  const isIncome = tx?.type === 'income';
  const cats = isIncome ? INCOME_CATEGORIES : CATEGORIES;
  return `<form id="tx-form">
    <label>Merchant or source <input name="merchant" required maxlength="60" value="${tx ? escAttr(tx.merchant) : ''}" placeholder="e.g. Fred Meyer"></label>
    <div class="form-row">
      <label>Amount ($) <input name="amount" type="number" min="0.01" step="0.01" required value="${tx ? tx.amount : ''}" placeholder="0.00"></label>
      <label>Date <input name="date" type="date" required value="${tx ? tx.date : CURRENT_MONTH + '-27'}"></label>
    </div>
    <div class="form-row">
      <label>Type <select name="type" id="tx-type">
        <option value="expense" ${!isIncome ? 'selected' : ''}>Spending</option>
        <option value="income" ${isIncome ? 'selected' : ''}>Income</option>
      </select></label>
      <label>Category <select name="category" id="tx-cat">${cats.map((c) => `<option value="${c.id}" ${tx && tx.category === c.id ? 'selected' : ''}>${c.label}</option>`).join('')}</select></label>
    </div>
    <label>Note <input name="note" maxlength="80" value="${tx ? escAttr(tx.note || '') : ''}" placeholder="Optional"></label>
    <label class="check"><input type="checkbox" name="recurring" ${tx?.recurring ? 'checked' : ''}> Recurring — repeats every month</label>
    <div class="modal-actions">
      <button type="button" class="mini-btn" data-close>Cancel</button>
      <button type="submit" class="primary-btn">${tx ? 'Save changes' : 'Add transaction'}</button>
    </div>
  </form>`;
}

function escAttr(s) { return String(s ?? '').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;'); }

// --- filters --------------------------------------------------------------------
function bindFilters() {
  app.querySelectorAll('[data-filter]').forEach((el) => {
    el.addEventListener('input', () => {
      filters[el.dataset.filter] = el.value;
      if (el.dataset.filter === 'q') {
        // Live search: re-render but keep focus in the search box.
        const pos = el.selectionStart;
        render();
        const next = document.getElementById('f-q');
        if (next) { next.focus(); next.setSelectionRange(pos, pos); }
      } else render();
    });
    el.addEventListener('change', () => { filters[el.dataset.filter] = el.value; render(); });
  });
  const imp = document.getElementById('import-file');
  if (imp) imp.addEventListener('change', handleImport);
}

async function handleImport(e) {
  const file = e.target.files?.[0];
  if (!file) return;
  const text = await file.text();
  try {
    let added = 0;
    if (file.name.endsWith('.json')) {
      const data = JSON.parse(text);
      const rows = Array.isArray(data) ? data : data.transactions || [];
      added = importRows(rows);
    } else {
      const lines = text.trim().split(/\r?\n/).slice(1);
      added = importRows(lines.map((l) => {
        const [date, merchant, category, type, amount, note] = l.split(',').map((s) => s?.replace(/^"|"$/g, ''));
        return { date, merchant, category, type, amount, note };
      }));
    }
    toast(added ? `Imported ${added} transactions.` : 'No rows could be imported.');
    render();
  } catch (_) {
    toast('That file could not be read. Try a CSV or JSON export from KeepHouse.');
  }
}

// --- global clicks ----------------------------------------------------------------
document.addEventListener('click', (e) => {
  const closeBtn = e.target.closest('[data-close]');
  if (closeBtn) { closeModal(); return; }
  const el = e.target.closest('[data-action]');
  if (!el) return;
  const action = el.dataset.action;
  const id = el.dataset.id;

  if (action === 'add-tx') {
    const wrap = openModal('Add a transaction', txForm(null));
    wireTxForm(wrap, null);
  } else if (action === 'edit-tx') {
    const tx = getState().transactions.find((t) => t.id === id);
    if (!tx) return;
    const wrap = openModal('Edit transaction', txForm(tx));
    wireTxForm(wrap, tx);
  } else if (action === 'delete-tx') {
    if (confirm('Delete this transaction?')) { deleteTransaction(id); toast('Transaction deleted.'); render(); }
  } else if (action === 'edit-budget') {
    const cat = categoryOf(id);
    const current = getState().budgets[id] || 0;
    const wrap = openModal(`Monthly plan — ${cat.label}`, `<form id="budget-form">
      <label>Planned spending each month ($) <input name="amount" type="number" min="0" step="1" required value="${current}"></label>
      <p class="hint">The plan rolls forward: this amount applies to every month until you change it.</p>
      <div class="modal-actions"><button type="button" class="mini-btn" data-close>Cancel</button><button type="submit" class="primary-btn">Save plan</button></div>
    </form>`);
    wrap.querySelector('#budget-form').addEventListener('submit', (ev) => {
      ev.preventDefault();
      setBudget(id, +new FormData(ev.target).get('amount'));
      closeModal(); toast(`${cat.label} plan set to $${getState().budgets[id]} a month.`); render();
    });
  } else if (action === 'add-goal') {
    const wrap = openModal('New savings goal', `<form id="goal-form">
      <label>Goal name <input name="name" required maxlength="50" placeholder="e.g. Holiday fund"></label>
      <div class="form-row">
        <label>Target ($) <input name="target" type="number" min="1" step="1" required placeholder="1000"></label>
        <label>Monthly amount ($) <input name="monthly" type="number" min="0" step="1" value="100"></label>
      </div>
      <label>Why this matters <input name="note" maxlength="90" placeholder="Optional note"></label>
      <div class="modal-actions"><button type="button" class="mini-btn" data-close>Cancel</button><button type="submit" class="primary-btn">Create goal</button></div>
    </form>`);
    wrap.querySelector('#goal-form').addEventListener('submit', (ev) => {
      ev.preventDefault();
      const fd = new FormData(ev.target);
      addGoal({ name: fd.get('name'), target: +fd.get('target'), monthly: +fd.get('monthly') || 100, note: fd.get('note') || '' });
      closeModal(); toast('Goal created.'); render();
    });
  } else if (action === 'goal-add') {
    moveGoal(id, +el.dataset.amount);
    toast(`${el.dataset.amount > 0 ? 'Added' : 'Withdrew'} $${Math.abs(+el.dataset.amount)} ${el.dataset.amount > 0 ? 'to' : 'from'} the goal.`);
    render();
  } else if (action === 'goal-delete') {
    if (confirm('Remove this goal? Its saved amount is not refunded anywhere — it just leaves the list.')) { deleteGoal(id); toast('Goal removed.'); render(); }
  } else if (action === 'pay-bill') {
    const paid = toggleBillPaid(id);
    toast(paid ? 'Bill marked as paid.' : 'Bill marked as unpaid.');
    render();
  } else if (action === 'export-json') {
    download('keephouse-data.json', exportJSON(), 'application/json');
    toast('Downloaded your data as JSON.');
  } else if (action === 'export-csv') {
    download(`keephouse-${month}.csv`, exportCSV(month), 'text/csv');
    toast('Downloaded this month as CSV.');
  } else if (action === 'reset-demo') {
    if (confirm('Reset everything back to the Linden demo ledger? Your changes will be lost.')) { resetDemo(); toast('Demo data restored.'); render(); }
  }
});

function wireTxForm(wrap, tx) {
  const typeSel = wrap.querySelector('#tx-type');
  const catSel = wrap.querySelector('#tx-cat');
  typeSel.addEventListener('change', () => {
    const cats = typeSel.value === 'income' ? INCOME_CATEGORIES : CATEGORIES;
    catSel.innerHTML = cats.map((c) => `<option value="${c.id}">${c.label}</option>`).join('');
  });
  wrap.querySelector('#tx-form').addEventListener('submit', (ev) => {
    ev.preventDefault();
    const fd = new FormData(ev.target);
    const row = {
      merchant: String(fd.get('merchant')).trim(),
      amount: Math.round(+fd.get('amount') * 100) / 100,
      date: String(fd.get('date')),
      type: fd.get('type'),
      category: fd.get('category'),
      note: String(fd.get('note') || '').trim(),
      recurring: fd.get('recurring') === 'on',
    };
    if (tx) { updateTransaction(tx.id, row); toast('Transaction updated.'); }
    else { addTransaction(row); toast('Transaction added.'); }
    closeModal();
    // Bring the saved row into view: newest first, no filters hiding it.
    month = row.date.slice(0, 7);
    Object.assign(filters, { q: '', category: 'all', type: 'all', sort: 'newest' });
    render();
  });
}

// --- month switcher + routing -------------------------------------------------------
document.getElementById('prev-month').addEventListener('click', () => {
  const months = listMonths();
  const i = months.indexOf(month);
  if (i > 0) setMonth(months[i - 1]);
});
document.getElementById('next-month').addEventListener('click', () => {
  const months = listMonths();
  const i = months.indexOf(month);
  if (i >= 0 && i < months.length - 1) setMonth(months[i + 1]);
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') closeModal();
});

window.addEventListener('hashchange', render);
render();
