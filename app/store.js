// Hearth store: the ledger in memory, saved to localStorage, and every
// "how much?" question the pages ask. Pure data — no DOM here.
import { buildSeed, CATEGORIES, MONTHS, monthLabel } from './seed.js';

export { CATEGORIES, MONTHS, monthLabel };

const KEY = 'hearth-v3';

export const fmt = (n) =>
  (n < 0 ? '-$' : '$') + Math.abs(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const fmt0 = (n) =>
  (n < 0 ? '-$' : '$') + Math.round(Math.abs(n)).toLocaleString('en-US');

export function loadState() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const s = JSON.parse(raw);
      if (s && s.version === 3 && Array.isArray(s.transactions)) return s;
    }
  } catch (_) {}
  const fresh = buildSeed();
  // December: the mortgage, power, water, internet and fitness are paid;
  // the phone and insurance are still due.
  const paidDec = { b1: true, b2: true, b3: true, b4: true, b7: true };
  for (const b of fresh.bills) b.paid = { '2026-12': !!paidDec[b.id] };
  return fresh;
}

export function saveState(s) {
  try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (_) {}
}

export function resetState() {
  localStorage.removeItem(KEY);
  return loadState();
}

// --- months ---------------------------------------------------------------
export function prevMonth(ym) {
  const i = MONTHS.indexOf(ym);
  return MONTHS[Math.max(0, i - 1)];
}
export function nextMonth(ym) {
  const i = MONTHS.indexOf(ym);
  return MONTHS[Math.min(MONTHS.length - 1, i + 1)];
}

// --- queries --------------------------------------------------------------
export const isCounted = (t) => t.type === 'expense' || t.type === 'income';

export function monthTx(s, ym) {
  return s.transactions.filter((t) => t.date.startsWith(ym) && isCounted(t));
}
export function monthIncome(s, ym) {
  return monthTx(s, ym).filter((t) => t.type === 'income').reduce((a, t) => a + t.amount, 0);
}
export function monthSpending(s, ym) {
  return monthTx(s, ym).filter((t) => t.type === 'expense').reduce((a, t) => a + t.amount, 0);
}
export function monthByCategory(s, ym) {
  const out = {};
  for (const t of monthTx(s, ym)) {
    if (t.type !== 'expense') continue;
    out[t.category] = (out[t.category] || 0) + t.amount;
  }
  return out;
}
export function budgetTotal(s) {
  return Object.values(s.budgets).reduce((a, b) => a + b, 0);
}
export function leftToSpend(s, ym) {
  return monthIncome(s, ym) - monthSpending(s, ym);
}
export function savingsRate(s, ym) {
  const inc = monthIncome(s, ym);
  return inc > 0 ? Math.max(0, (inc - monthSpending(s, ym)) / inc) : 0;
}
export function pace(s, ym) {
  // How far through the month are we, and how far through the budget?
  const now = new Date();
  const [y, m] = ym.split('-').map(Number);
  const days = new Date(y, m, 0).getDate();
  const elapsed = (y === now.getFullYear() && m === now.getMonth() + 1)
    ? Math.min(now.getDate(), days) : days;
  const spent = monthSpending(s, ym);
  const plan = budgetTotal(s);
  return { elapsed, days, spent, plan, dayPct: elapsed / days, spendPct: plan ? spent / plan : 0 };
}
export function budgetsAttention(s, ym) {
  const byCat = monthByCategory(s, ym);
  return Object.entries(s.budgets)
    .map(([cat, plan]) => ({ cat, plan, spent: byCat[cat] || 0, pct: plan ? (byCat[cat] || 0) / plan : 0 }))
    .filter((b) => b.pct >= 0.85)
    .sort((a, b) => b.pct - a.pct);
}
export function upcomingBills(s, ym) {
  return s.bills
    .filter((b) => !b.paid[ym])
    .sort((a, b) => a.dueDay - b.dueDay);
}
export function recentTx(s, n = 5) {
  return [...s.transactions].filter(isCounted).sort((a, b) => (a.date < b.date ? 1 : -1)).slice(0, n);
}
export function monthSeries(s) {
  return MONTHS.map((ym) => ({
    ym, label: monthLabel(ym).slice(0, 3),
    income: monthIncome(s, ym), spending: monthSpending(s, ym),
  }));
}
export function yearTotals(s) {
  const inc = MONTHS.reduce((a, ym) => a + monthIncome(s, ym), 0);
  const out = MONTHS.reduce((a, ym) => a + monthSpending(s, ym), 0);
  return { income: inc, spending: out, saved: inc - out, months: MONTHS.length };
}
export function yearByCategory(s) {
  const out = {};
  for (const ym of MONTHS) {
    const byCat = monthByCategory(s, ym);
    for (const [c, v] of Object.entries(byCat)) out[c] = (out[c] || 0) + v;
  }
  return Object.entries(out).sort((a, b) => b[1] - a[1]);
}
export function topPayees(s, n = 5) {
  const out = {};
  for (const t of s.transactions) {
    if (t.type !== 'expense') continue;
    out[t.merchant] = (out[t.merchant] || 0) + t.amount;
  }
  return Object.entries(out).sort((a, b) => b[1] - a[1]).slice(0, n);
}
export function netWorth(s) {
  // Walk the year: start where December's account balances end up, minus
  // everything the year saved — so the line always agrees with Accounts.
  const total = s.accounts.reduce((a, x) => a + x.balance, 0);
  const series = [];
  let running = total;
  for (let i = MONTHS.length - 1; i >= 0; i--) {
    series.unshift({ ym: MONTHS[i], value: running });
    running -= (monthIncome(s, MONTHS[i]) - monthSpending(s, MONTHS[i]));
  }
  return { total, series };
}
export function goalProjection(g) {
  if (g.saved >= g.target) return { months: 0, done: true };
  const left = g.target - g.saved;
  return { months: Math.ceil(left / Math.max(1, g.monthly)), done: false };
}
