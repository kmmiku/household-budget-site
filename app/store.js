// NestEgg store — one object holds the household's data, saved to
// localStorage after every change. Every page reads from this same state and
// re-renders from it, so the dashboard, budgets, goals and reports always
// agree with each other.

import { BILLS, CATEGORIES, GOALS, HOUSEHOLD, MONTHLY_INCOME, MONTHLY_TOTALS, TRANSACTIONS } from './data.js';

const STORAGE_KEY = 'nestegg-v1';
// Months the seed data covers, oldest first. The month switcher walks this list.
export const DATA_MONTHS = ['2026-10', '2026-11'];

// Read the saved state back, or null when there is nothing usable stored.
function readSaved() {
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null');
    if (parsed && Array.isArray(parsed.transactions)) return parsed;
  } catch {
    // A corrupt entry is treated as no entry at all.
  }
  return null;
}

// A fresh copy of the example household, as if first opened.
function freshState() {
  return {
    householdName: HOUSEHOLD.name,
    currency: HOUSEHOLD.currency,
    transactions: structuredClone(TRANSACTIONS),
    budgets: Object.fromEntries(CATEGORIES.map((c) => [c.id, c.budget])),
    customCategories: [],
    goals: structuredClone(GOALS),
  };
}

export const state = readSaved() ?? freshState();

export function save() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Private mode or a blocked store: the site keeps working in memory.
  }
}

export function resetData() {
  const fresh = freshState();
  for (const key of Object.keys(fresh)) state[key] = fresh[key];
  save();
}

export function allCategories() {
  return [...CATEGORIES, ...state.customCategories];
}

export function categoryById(id) {
  if (id === 'income') return { id: 'income', label: 'Income', color: '#15803d' };
  return allCategories().find((c) => c.id === id) ?? { id, label: id, color: '#78716c' };
}

// --- Month math -----------------------------------------------------------

export function monthTransactions(month) {
  return state.transactions
    .filter((t) => t.date.startsWith(month))
    .sort((a, b) => b.date.localeCompare(a.date));
}

export function monthIncome(month) {
  return monthTransactions(month).reduce((sum, t) => sum + Math.max(0, t.amount), 0);
}

export function monthExpenses(month) {
  return monthTransactions(month).reduce((sum, t) => sum + Math.max(0, -t.amount), 0);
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

// --- Labels, series and bills ----------------------------------------------

export function monthLabel(month) {
  const [y, m] = month.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, 1)).toLocaleDateString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' });
}

export function shortMonthLabel(month) {
  const [y, m] = month.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, 1)).toLocaleDateString('en-US', { month: 'short', timeZone: 'UTC' });
}

export function monthlySeries() {
  // Five full months from the seed data, plus the open month computed live,
  // so the Reports chart always agrees with the Transactions page.
  const current = state.month ?? '2026-11';
  return [
    ...MONTHLY_TOTALS.map((m) => ({ ...m })),
    { month: current, label: shortMonthLabel(current), income: monthIncome(current), expenses: monthExpenses(current) },
  ];
}

export function upcomingBills(month) {
  // "Today" inside the demo month is the 25th of November, the last day otherwise.
  const today = month === '2026-11' ? 25 : 31;
  return BILLS.map((b) => {
    const paid = b.day < today;
    return { ...b, due: paid ? `Paid ${b.day} ${shortMonthLabel(month)}` : `${b.day} ${shortMonthLabel(month)}`, status: paid ? 'paid' : 'upcoming' };
  }).sort((a, b) => a.day - b.day);
}

export function incomeSources() {
  return MONTHLY_INCOME;
}

export function daysLeftInMonth(month) {
  const [y, m] = month.split('-').map(Number);
  const lastDay = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const today = month === '2026-11' ? 25 : lastDay;
  return Math.max(0, lastDay - today);
}

// --- Formatting ------------------------------------------------------------

function money(amount, currency, digits) {
  const sign = amount < 0 ? '-' : '';
  const abs = Math.abs(amount);
  return `${sign}${currency}${abs.toLocaleString('en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits })}`;
}

export function fmt(amount, currency = state.currency) {
  return money(amount, currency, 2);
}

export function fmt0(amount, currency = state.currency) {
  return money(amount, currency, 0);
}

export function pct(numerator, denominator) {
  if (!denominator) return 0;
  return Math.round((numerator / denominator) * 100);
}

export function uid(prefix) {
  return `${prefix}-${Date.now().toString(36)}-${Math.floor(Math.random() * 1e6).toString(36)}`;
}
