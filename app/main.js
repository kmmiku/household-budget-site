// Hearth main: routing, rendering, and every interaction.
// Static module — no network, no libraries.
import { loadState, saveState, resetState, prevMonth, nextMonth, monthLabel, MONTHS } from './store.js';
import * as views from './views.js';

let state = loadState();
let txFilter = { q: '', cat: '', type: '', sort: 'date' };

const app = document.getElementById('app');
const modalRoot = document.getElementById('modal-root');
const toastEl = document.getElementById('toast');

function toast(msg) {
  toastEl.textContent = msg;
  toastEl.classList.add('show');
  setTimeout(() => toastEl.classList.remove('show'), 2600);
}

function applyTheme() {
  document.documentElement.dataset.theme = state.theme || 'light';
  const btn = document.getElementById('theme-toggle');
  if (btn) btn.textContent = state.theme === 'dark' ? '☀ Light' : '◐ Dark';
}

function route() {
  const hash = location.hash.replace(/^#\/?/, '') || 'overview';
  const page = hash.split('/')[0] || 'overview';
  document.querySelectorAll('[data-nav]').forEach((a) => {
    a.classList.toggle('active', a.dataset.nav === page);
  });
  const renderers = {
    overview: views.viewOverview,
    transactions: (s) => views.viewTransactions(s, txFilter),
    plan: views.viewPlan,
    goals: views.viewGoals,
    accounts: views.viewAccounts,
    reports: views.viewReports,
    insights: views.viewInsights,
    household: views.viewHousehold,
  };
  const render = renderers[page] || renderers.overview;
  app.innerHTML = render(state);
  document.getElementById('current-month-label').textContent = monthLabel(state.month);
  window.scrollTo(0, 0);
}

function openModal(html) {
  modalRoot.innerHTML = `<div class="modal-backdrop"><div class="modal" role="dialog" aria-modal="true">${html}</div></div>`;
  const first = modalRoot.querySelector('input, select, button');
  if (first) first.focus();
}
function closeModal() { modalRoot.innerHTML = ''; }

function download(name, text, type) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type }));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

function toCSV(s) {
  const rows = [['date', 'merchant', 'category', 'type', 'amount', 'account', 'note']];
  for (const t of s.transactions) {
    rows.push([t.date, t.merchant, t.category, t.type, t.amount, t.account || '', (t.note || '').replace(/,/g, ';')]);
  }
  return rows.map((r) => r.join(',')).join('\n');
}

function importFile(file) {
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const text = String(reader.result);
      if (file.name.endsWith('.json')) {
        const data = JSON.parse(text);
        if (!Array.isArray(data.transactions)) throw new Error('no transactions');
        state = { ...state, ...data, version: 3 };
      } else {
        const lines = text.trim().split('\n').slice(1);
        const imported = lines.map((line, i) => {
          const [date, merchant, category, type, amount, account, note] = line.split(',');
          return { id: `imp${Date.now()}${i}`, date, merchant, category, type, amount: Number(amount), account: account || 'checking', recurring: false, note: note || '' };
        }).filter((t) => t.date && t.merchant && !Number.isNaN(t.amount));
        state.transactions = [...state.transactions, ...imported];
      }
      saveState(state);
      route();
      toast('Import finished');
    } catch (_) {
      toast('That file could not be imported');
    }
  };
  reader.readAsText(file);
}

// --- events -----------------------------------------------------------------
document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-action]');
  const backdrop = e.target.classList?.contains('modal-backdrop');
  if (backdrop) { closeModal(); return; }
  if (!el) return;
  const action = el.dataset.action;
  const id = el.dataset.id;

  if (action === 'close-modal') closeModal();
  if (action === 'add-tx') openModal(views.txForm());
  if (action === 'edit-tx') {
    const t = state.transactions.find((x) => x.id === id);
    if (t) openModal(views.txForm(t));
  }
  if (action === 'delete-tx') {
    if (confirm('Delete this transaction?')) {
      state.transactions = state.transactions.filter((x) => x.id !== id);
      saveState(state); route(); toast('Transaction deleted');
    }
  }
  if (action === 'edit-budget') openModal(views.budgetForm(el.dataset.cat, state.budgets[el.dataset.cat]));
  if (action === 'goal-add') {
    const g = state.goals.find((x) => x.id === id);
    if (g) { g.saved += Number(el.dataset.amount); saveState(state); route(); toast(`Added ${fmt$(el.dataset.amount)} to ${g.name}`); }
  }
  if (action === 'pay-bill') {
    const b = state.bills.find((x) => x.id === id);
    if (b) { b.paid[state.month] = true; saveState(state); route(); toast('Bill marked as paid'); }
  }
  if (action === 'toggle-recurring') {
    const r = state.recurring.find((x) => x.id === id);
    if (r) { r.active = !r.active; saveState(state); route(); toast(r.active ? `${r.merchant} resumed` : `${r.merchant} paused`); }
  }
  if (action === 'edit-recurring') {
    const r = state.recurring.find((x) => x.id === id);
    if (r) openModal(views.recurringForm(r));
  }
  if (action === 'export-json') { download(`hearth-${state.month}.json`, JSON.stringify(state, null, 2), 'application/json'); toast('JSON exported'); }
  if (action === 'export-csv') { download(`hearth-${state.month}.csv`, toCSV(state), 'text/csv'); toast('CSV exported'); }
  if (action === 'reset-demo') {
    if (confirm('Reset to the original demo ledger? Your edits will be gone.')) {
      state = resetState(); txFilter = { q: '', cat: '', type: '', sort: 'date' };
      route(); toast('Demo data restored');
    }
  }
});

function fmt$(n) { return '$' + Number(n).toLocaleString(); }

document.addEventListener('submit', (e) => {
  e.preventDefault();
  const f = e.target;
  // NB: the forms carry a hidden input named "id", which shadows the
  // form's own id property via the named getter — read the attribute.
  const fid = f.getAttribute('id');
  if (fid === 'tx-form') {
    const d = new FormData(f);
    const amount = Number(d.get('amount'));
    if (d.get('id')) {
      const t = state.transactions.find((x) => x.id === d.get('id'));
      Object.assign(t, { merchant: d.get('merchant'), amount, date: d.get('date'), category: d.get('category'), type: d.get('type'), note: d.get('note') });
      toast('Transaction updated');
    } else {
      state.transactions.push({ id: `t${Date.now()}`, merchant: d.get('merchant'), amount, date: d.get('date'), category: d.get('category'), type: d.get('type'), account: 'checking', recurring: false, note: d.get('note') || '' });
      toast('Transaction added');
    }
    saveState(state); closeModal(); route();
  }
  if (fid === 'budget-form') {
    const d = new FormData(f);
    state.budgets[d.get('cat')] = Number(d.get('amount'));
    saveState(state); closeModal(); route(); toast('Plan updated');
  }
  if (fid === 'goal-form') {
    const d = new FormData(f);
    state.goals.push({ id: `g${Date.now()}`, name: d.get('name'), target: Number(d.get('target')), saved: 0, monthly: Number(d.get('monthly')), note: 'Added by you' });
    saveState(state); route(); toast('Goal added');
  }
  if (fid === 'recurring-form') {
    const d = new FormData(f);
    const r = state.recurring.find((x) => x.id === d.get('id'));
    if (r) { r.amount = Number(d.get('amount')); r.day = Number(d.get('day')); }
    saveState(state); closeModal(); route(); toast('Recurring charge updated');
  }
});

document.addEventListener('input', (e) => {
  if (e.target.id === 'f-q') { txFilter.q = e.target.value; route(); restoreFocus('f-q', e.target.selectionStart); }
  if (e.target.id === 'import-file' && e.target.files[0]) importFile(e.target.files[0]);
});
document.addEventListener('change', (e) => {
  if (e.target.id === 'f-cat') { txFilter.cat = e.target.value; route(); }
  if (e.target.id === 'f-type') { txFilter.type = e.target.value; route(); }
  if (e.target.id === 'f-sort') { txFilter.sort = e.target.value; route(); }
  if (e.target.id === 'import-file' && e.target.files[0]) importFile(e.target.files[0]);
});

function restoreFocus(id, pos) {
  const el = document.getElementById(id);
  if (el) { el.focus(); try { el.setSelectionRange(pos, pos); } catch (_) {} }
}

// --- top bar ----------------------------------------------------------------
document.getElementById('prev-month').addEventListener('click', () => { state.month = prevMonth(state.month); saveState(state); route(); });
document.getElementById('next-month').addEventListener('click', () => { state.month = nextMonth(state.month); saveState(state); route(); });
document.getElementById('theme-toggle').addEventListener('click', () => {
  state.theme = state.theme === 'dark' ? 'light' : 'dark';
  saveState(state); applyTheme();
});
document.getElementById('shortcuts-btn').addEventListener('click', () => {
  document.getElementById('shortcuts-overlay').classList.toggle('open');
});
document.getElementById('shortcuts-overlay').addEventListener('click', (e) => {
  if (e.target.id === 'shortcuts-overlay' || e.target.closest('[data-action="close-modal"]')) {
    document.getElementById('shortcuts-overlay').classList.remove('open');
  }
});
document.getElementById('new-tx-btn').addEventListener('click', () => openModal(views.txForm()));

// --- keyboard shortcuts -------------------------------------------------------
const PAGES = ['overview', 'transactions', 'plan', 'goals', 'accounts', 'reports', 'insights', 'household'];
document.addEventListener('keydown', (e) => {
  if (e.target.matches('input, select, textarea')) return;
  if (e.key === 'Escape') { closeModal(); document.getElementById('shortcuts-overlay').classList.remove('open'); return; }
  if (e.key === '?') { document.getElementById('shortcuts-overlay').classList.toggle('open'); return; }
  if (e.key === 'n' || e.key === 'N') { openModal(views.txForm()); return; }
  if (e.key === 'd' || e.key === 'D') {
    state.theme = state.theme === 'dark' ? 'light' : 'dark';
    saveState(state); applyTheme(); return;
  }
  const n = Number(e.key);
  if (n >= 1 && n <= 8) location.hash = '#/' + PAGES[n - 1];
});

window.addEventListener('hashchange', route);
applyTheme();
route();
