// KeepHouse store: the household's money, in one place.
// Loads the demo ledger on first run, keeps every change in localStorage,
// and answers every "how much?" question the pages ask.

import { buildSeed, CURRENT_MONTH, CATEGORIES, INCOME_CATEGORIES } from './seed.js';

export const STORAGE_KEY = 'keephouse-v2';
export { CATEGORIES, INCOME_CATEGORIES, CURRENT_MONTH };

let state = load();

function load() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && parsed.version === 2 && Array.isArray(parsed.transactions)) return parsed;
    }
  } catch (_) { /* fall through to the demo ledger */ }
  const fresh = buildSeed();
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh)); } catch (_) {}
  return fresh;
}

export function resetDemo() {
  state = buildSeed();
  persist();
  return state;
}

export function getState() { return state; }

export function persist() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (_) {}
}

// --- dates ------------------------------------------------------------------
export function monthKeyOf(dateStr) { return dateStr.slice(0, 7); }

export function monthLabel(monthKey) {
  const [y, m] = monthKey.split('-').map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
}

export function monthShort(monthKey) {
  const [y, m] = monthKey.split('-').map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString('en-US', { month: 'short' });
}

export function listMonths() {
  const keys = [...new Set(state.transactions.map((t) => monthKeyOf(t.date)))];
  keys.sort();
  return keys;
}

export function daysInMonth(monthKey) {
  const [y, m] = monthKey.split('-').map(Number);
  return new Date(y, m, 0).getDate();
}

// --- money ------------------------------------------------------------------
export const fmt = (n) => '$' + Number(n || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const fmt0 = (n) => '$' + Math.round(Number(n || 0)).toLocaleString('en-US');
export const fmtSigned = (n) => (n < 0 ? '−' : '+') + fmt(Math.abs(n));

export function categoryOf(id) {
  return CATEGORIES.find((c) => c.id === id) || { id, label: id, color: '#9a9a9a', kind: 'everyday' };
}

export function incomeCategoryOf(id) {
  return INCOME_CATEGORIES.find((c) => c.id === id) || { id, label: id };
}

// --- queries ----------------------------------------------------------------
export function txInMonth(monthKey) {
  return state.transactions.filter((t) => monthKeyOf(t.date) === monthKey);
}

export function monthTotals(monthKey) {
  let income = 0, expenses = 0;
  for (const t of txInMonth(monthKey)) {
    if (t.type === 'income') income += t.amount;
    else expenses += t.amount;
  }
  return { income, expenses, remaining: income - expenses };
}

export function categorySpend(monthKey) {
  const spend = {};
  for (const t of txInMonth(monthKey)) {
    if (t.type !== 'expense') continue;
    spend[t.category] = (spend[t.category] || 0) + t.amount;
  }
  return spend;
}

export function budgetStatus(monthKey) {
  const spend = categorySpend(monthKey);
  return CATEGORIES.map((c) => {
    const planned = state.budgets[c.id] || 0;
    const spent = spend[c.id] || 0;
    return { ...c, planned, spent, left: planned - spent, pct: planned ? spent / planned : 0 };
  });
}

export function trendSeries() {
  return listMonths().map((mk) => {
    const t = monthTotals(mk);
    return { month: mk, label: monthShort(mk), income: t.income, expenses: t.expenses, saved: t.remaining };
  });
}

export function savingsRate(monthKey) {
  const t = monthTotals(monthKey);
  return t.income ? t.remaining / t.income : 0;
}

export function goalProgress(goal) {
  const pct = goal.target ? goal.saved / goal.target : 0;
  const left = Math.max(0, goal.target - goal.saved);
  const monthsLeft = goal.monthly ? Math.ceil(left / goal.monthly) : null;
  return { pct, left, monthsLeft };
}

export function topMerchants(monthKey, limit = 5) {
  const totals = {};
  for (const t of txInMonth(monthKey)) {
    if (t.type !== 'expense') continue;
    totals[t.merchant] = (totals[t.merchant] || 0) + t.amount;
  }
  return Object.entries(totals).sort((a, b) => b[1] - a[1]).slice(0, limit)
    .map(([merchant, amount]) => ({ merchant, amount }));
}

// --- edits ------------------------------------------------------------------
let nextId = 1;
export function addTransaction(tx) {
  const row = { id: `u-${Date.now()}-${nextId++}`, ...tx };
  state.transactions.unshift(row);
  persist();
  return row;
}

export function updateTransaction(id, patch) {
  const row = state.transactions.find((t) => t.id === id);
  if (!row) return null;
  Object.assign(row, patch);
  persist();
  return row;
}

export function deleteTransaction(id) {
  state.transactions = state.transactions.filter((t) => t.id !== id);
  persist();
}

export function setBudget(catId, amount) {
  state.budgets[catId] = Math.max(0, Math.round(amount * 100) / 100);
  persist();
}

export function addGoal(goal) {
  const row = { id: `g-${Date.now()}`, saved: 0, monthly: 100, note: '', ...goal };
  state.goals.push(row);
  persist();
  return row;
}

export function moveGoal(id, delta) {
  const goal = state.goals.find((g) => g.id === id);
  if (!goal) return null;
  goal.saved = Math.max(0, Math.round((goal.saved + delta) * 100) / 100);
  persist();
  return goal;
}

export function deleteGoal(id) {
  state.goals = state.goals.filter((g) => g.id !== id);
  persist();
}

export function toggleBillPaid(billId) {
  state.paidBills[billId] = !state.paidBills[billId];
  persist();
  return state.paidBills[billId];
}

export function billsDue(monthKey) {
  const [, m] = monthKey.split('-').map(Number);
  return state.bills.map((b) => ({
    ...b,
    dueDate: `${monthKey}-${String(b.due).padStart(2, '0')}`,
    paid: !!state.paidBills[b.id],
    overdue: !state.paidBills[b.id] && m === 11 && b.due <= 27,
  }));
}

// --- import / export ----------------------------------------------------------
export function exportJSON() {
  return JSON.stringify(state, null, 2);
}

export function exportCSV(monthKey) {
  const rows = [['Date', 'Merchant', 'Category', 'Type', 'Amount', 'Note']];
  for (const t of txInMonth(monthKey)) {
    rows.push([t.date, t.merchant, categoryOf(t.category).label, t.type, t.amount.toFixed(2), (t.note || '').replace(/"/g, '""')]);
  }
  return rows.map((r) => r.map((c) => /[",]/.test(String(c)) ? `"${c}"` : c).join(',')).join('\n');
}

export function importRows(rows) {
  // rows: [{date, merchant, category, amount, type, note?}]
  let added = 0;
  for (const r of rows) {
    if (!r.date || !r.merchant || !Number.isFinite(+r.amount)) continue;
    const cat = CATEGORIES.some((c) => c.id === r.category) ? r.category : 'other';
    addTransaction({
      date: String(r.date).slice(0, 10),
      merchant: String(r.merchant),
      category: cat,
      amount: Math.abs(+r.amount),
      type: r.type === 'income' ? 'income' : 'expense',
      note: r.note || '',
    });
    added++;
  }
  return added;
}
