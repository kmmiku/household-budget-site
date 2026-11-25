// NestEgg store — the household's data, kept in memory and saved to localStorage.
// Everything the site shows is computed from this state, so every control that
// changes data re-renders the page from the same numbers.

import { BILLS, CATEGORIES, GOALS, HOUSEHOLD, MONTHLY_INCOME, MONTHLY_TOTALS, TRANSACTIONS } from './data.js';

const STORAGE_KEY = 'nestegg-v1';
export const DATA_MONTHS = ['2026-10', '2026-11'];

function load() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.transactions)) return null;
    return parsed;
  } catch {
    return null;
  }
}

function seed() {
  return {
    householdName: HOUSEHOLD.name,
    currency: HOUSEHOLD.currency,
    transactions: structuredClone(TRANSACTIONS),
    budgets: Object.fromEntries(CATEGORIES.map((c) => [c.id, c.budget])),
    customCategories: [],
    goals: structuredClone(GOALS),
  };
}

export const state = load() ?? seed();

export function save() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Private mode or a blocked store: the site keeps working in memory.
  }
}

export function resetData() {
  const fresh = seed();
  state.householdName = fresh.householdName;
  state.currency = fresh.currency;
  state.transactions = fresh.transactions;
  state.budgets = fresh.budgets;
  state.customCategories = fresh.customCategories;
  state.goals = fresh.goals;
  save();
}

export function allCategories() {
  return [...CATEGORIES, ...state.customCategories];
}

export function categoryById(id) {
  if (id === 'income') return { id: 'income', label: 'Income', color: '#15803d' };
  return allCategories().find((c) => c.id === id) ?? { id, label: id, color: '#78716c' };
}

export function monthTransactions(month) {
  return state.transactions
    .filter((t) => t.date.startsWith(month))
    .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
}

export function monthIncome(month) {
  return monthTransactions(month)
    .filter((t) => t.amount > 0)
    .reduce((sum, t) => sum + t.amount, 0);
}

export function monthExpenses(month) {
  return monthTransactions(month)
    .filter((t) => t.amount < 0)
    .reduce((sum, t) => sum - t.amount, 0);
}

export function spentByCategory(month) {
  const out = {};
  for (const t of monthTransactions(month)) {
    if (t.amount >= 0 || t.cat === 'income') continue;
    out[t.cat] = (out[t.cat] ?? 0) + -t.amount;
  }
  return out;
}

export function totalPlanned() {
  return allCategories().reduce((sum, c) => sum + (state.budgets[c.id] ?? 0), 0);
}

export function savingsRate(month) {
  const income = monthIncome(month);
  if (income <= 0) return 0;
  return Math.max(0, (income - monthExpenses(month)) / income);
}

export function monthLabel(month) {
  const [y, m] = month.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, 1)).toLocaleDateString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' });
}

export function shortMonthLabel(month) {
  const [y, m] = month.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, 1)).toLocaleDateString('en-US', { month: 'short', timeZone: 'UTC' });
}

export function monthlySeries() {
  // Five full months from the seed data, plus the current month computed live,
  // so the Reports chart always agrees with the Transactions page.
  const rows = MONTHLY_TOTALS.map((m) => ({ ...m }));
  const current = state.month ?? '2026-11';
  rows.push({
    month: current,
    label: shortMonthLabel(current),
    income: monthIncome(current),
    expenses: monthExpenses(current),
  });
  return rows;
}

export function upcomingBills(month) {
  const day = month === '2026-11' ? 25 : 31; // "today" inside the demo month
  return BILLS.map((b) => ({
    ...b,
    due: b.day >= day ? `${b.day} ${shortMonthLabel(month)}` : `Paid ${b.day} ${shortMonthLabel(month)}`,
    status: b.day >= day ? 'upcoming' : 'paid',
  })).sort((a, b) => a.day - b.day);
}

export function incomeSources() {
  return MONTHLY_INCOME;
}

export function fmt(amount, currency = state.currency) {
  const sign = amount < 0 ? '-' : '';
  const abs = Math.abs(amount);
  return `${sign}${currency}${abs.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export function fmt0(amount, currency = state.currency) {
  const sign = amount < 0 ? '-' : '';
  const abs = Math.abs(amount);
  return `${sign}${currency}${abs.toLocaleString('en-US', { maximumFractionDigits: 0 })}`;
}

export function pct(numerator, denominator) {
  if (!denominator) return 0;
  return Math.round((numerator / denominator) * 100);
}

export function daysLeftInMonth(month) {
  const [y, m] = month.split('-').map(Number);
  const lastDay = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const today = month === '2026-11' ? 25 : lastDay;
  return Math.max(0, lastDay - today);
}

export function uid(prefix) {
  return `${prefix}-${Date.now().toString(36)}-${Math.floor(Math.random() * 1e6).toString(36)}`;
}
