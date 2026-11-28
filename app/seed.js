// Hearth — demo ledger for the Okafor household, Atlanta GA.
// Twelve months (Jan–Dec 2026), deterministic: the same seed always
// builds the same ledger, so screenshots and tests are reproducible.
// Everything here is invented: names, merchants and figures are fiction.

export function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const MONTHS = [
  '2026-01', '2026-02', '2026-03', '2026-04', '2026-05', '2026-06',
  '2026-07', '2026-08', '2026-09', '2026-10', '2026-11', '2026-12',
];

export const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

export function monthLabel(ym) {
  const [y, m] = ym.split('-').map(Number);
  return `${MONTH_NAMES[m - 1]} ${y}`;
}

export const CATEGORIES = {
  Housing:       { budget: 1750, color: '#1f4d3a' },
  Groceries:     { budget: 720,  color: '#c29b2e' },
  'Dining Out':  { budget: 380,  color: '#b3402e' },
  Transport:     { budget: 550,  color: '#4a6b8a' },
  Utilities:     { budget: 520,  color: '#7a5c9e' },
  Subscriptions: { budget: 96,   color: '#8a8f98' },
  Entertainment: { budget: 180,  color: '#2e7d6b' },
  Health:        { budget: 240,  color: '#a85b7a' },
  Shopping:      { budget: 320,  color: '#6b7f3f' },
  'Kids & School': { budget: 260, color: '#d08a2d' },
  Travel:        { budget: 200,  color: '#3f6d8e' },
  Personal:      { budget: 150,  color: '#9c6b4f' },
  Giving:        { budget: 150,  color: '#5b7d5a' },
};

export const INCOME_CATEGORIES = ['Paycheck', 'Side income', 'Interest', 'Refund'];

export const PEOPLE = [
  { name: 'Adaeze Okafor', role: 'Registered nurse · Piedmont Atlanta', payday: '1st & 15th', allowance: 0 },
  { name: 'Chidi Okafor', role: 'Software engineer · Midtown', payday: '7th & 21st', allowance: 0 },
  { name: 'Zara Okafor', role: '9th grade · North Atlanta High', payday: 'Allowance $40/mo', allowance: 40 },
  { name: 'Nnamdi Okafor', role: '4th grade · Bolton Academy', payday: 'Allowance $25/mo', allowance: 25 },
];

export const ACCOUNTS = [
  { id: 'checking', name: 'Everyday Checking', type: 'Checking · Chase', balance: 8412, note: 'Bills and daily spending' },
  { id: 'savings', name: 'Rainy-Day Savings', type: 'Savings · Marcus', balance: 12940, note: 'Emergency fund lives here' },
  { id: 'amex', name: 'Amex Blue Cash', type: 'Credit card', balance: -1284, note: 'Paid in full each month' },
  { id: 'roth', name: 'Roth IRA', type: 'Retirement · Fidelity', balance: 48000, note: 'Adaeze + Chidi, maxed in 2025' },
  { id: 'brokerage', name: 'Brokerage', type: 'Investing · Fidelity', balance: 22000, note: 'Index funds, auto-invest $300/mo' },
];

export const GOALS = [
  { id: 'g1', name: 'Emergency fund', target: 15000, saved: 12940, monthly: 400, note: 'Six months of essentials' },
  { id: 'g2', name: 'Trip to Lagos', target: 4500, saved: 2150, monthly: 250, note: 'Flights for four, next summer' },
  { id: 'g3', name: 'New minivan', target: 18000, saved: 6300, monthly: 500, note: 'Replace the 2014 Odyssey' },
  { id: 'g4', name: "Zara's college starter", target: 10000, saved: 3800, monthly: 300, note: '529 plan, started 2024' },
];

export const BILLS = [
  { id: 'b1', name: 'Mortgage — Wells Fargo', amount: 1650, dueDay: 1, category: 'Housing' },
  { id: 'b2', name: 'Georgia Power', amount: 148, dueDay: 12, category: 'Utilities' },
  { id: 'b3', name: 'Atlanta water & sewer', amount: 86, dueDay: 18, category: 'Utilities' },
  { id: 'b4', name: 'Xfinity internet', amount: 119, dueDay: 9, category: 'Utilities' },
  { id: 'b5', name: 'T-Mobile', amount: 142, dueDay: 21, category: 'Utilities' },
  { id: 'b6', name: 'State Farm insurance', amount: 187, dueDay: 5, category: 'Transport' },
  { id: 'b7', name: 'Planet Fitness', amount: 48, dueDay: 3, category: 'Health' },
  { id: 'b8', name: 'City trash & recycling', amount: 36, dueDay: 15, category: 'Housing' },
];

export const RECURRING = [
  { id: 'r1', merchant: 'Netflix', category: 'Subscriptions', amount: 15.49, day: 15, active: true },
  { id: 'r2', merchant: 'Spotify Family', category: 'Subscriptions', amount: 11.99, day: 8, active: true },
  { id: 'r3', merchant: 'iCloud+ 200GB', category: 'Subscriptions', amount: 2.99, day: 22, active: true },
  { id: 'r4', merchant: 'Audible', category: 'Subscriptions', amount: 14.95, day: 11, active: true },
  { id: 'r5', merchant: 'Planet Fitness', category: 'Health', amount: 48, day: 3, active: true },
  { id: 'r6', merchant: 'HBO Max', category: 'Subscriptions', amount: 15.99, day: 27, active: false },
];

const MERCHANTS = {
  Groceries: [['Publix', 45, 160], ['Kroger', 40, 140], ["Trader Joe's", 35, 110], ['Costco', 90, 260], ['Walmart', 30, 120]],
  'Dining Out': [['Chick-fil-A', 12, 38], ['The Varsity', 10, 28], ['Fox Bros BBQ', 28, 75], ['Starbucks', 5, 14], ['Ponce City Market', 18, 55], ['Chipotle', 11, 26]],
  Transport: [['Shell', 28, 65], ['MARTA', 5, 34], ['Uber', 9, 42], ['Firestone Auto', 90, 320], ['QuickTrip', 22, 58]],
  Entertainment: [['AMC Phipps Plaza', 22, 58], ['Regal Atlantic Station', 18, 44], ['Atlanta United', 45, 120], ['High Museum', 16, 40]],
  Health: [['Piedmont Pharmacy', 12, 68], ['CVS Pharmacy', 9, 55], ['Delta Dental', 85, 85], ['Peachtree Ortho', 120, 220]],
  Shopping: [['Target', 25, 140], ['Amazon', 12, 95], ['Home Depot', 30, 220], ['Old Navy', 25, 90]],
  'Kids & School': [['Kumon', 120, 120], ['School lunch', 45, 90], ['Soccer fees', 60, 140], ['Barnes & Noble', 12, 45]],
  Personal: [['Great Clips', 18, 35], ['Sephora', 20, 70], ['Dry cleaner', 15, 40]],
  Giving: [['Church offering', 100, 100], ['Red Cross', 25, 60]],
};

const FIXED = {
  Housing: [['Mortgage — Wells Fargo', 1650, 1], ['HOA dues', 85, 5]],
  Utilities: [['Georgia Power', 148, 12], ['Atlanta water & sewer', 86, 18], ['Xfinity internet', 119, 9], ['T-Mobile', 142, 21]],
  Subscriptions: [['Netflix', 15.49, 15], ['Spotify Family', 11.99, 8], ['iCloud+ 200GB', 2.99, 22], ['Audible', 14.95, 11], ['HBO Max', 15.99, 27]],
};

const COUNTS = {
  Groceries: 6, 'Dining Out': 7, Transport: 5, Entertainment: 3,
  Health: 2, Shopping: 4, 'Kids & School': 3, Personal: 3, Giving: 2,
};

const ONE_OFFS = {
  '2026-03': [
    ['2026-03-14', 'Delta Air Lines', 'Travel', 486, 'Spring break flights'],
    ['2026-03-15', 'Airbnb — Savannah', 'Travel', 320, 'Spring break stay'],
  ],
  '2026-04': [['2026-04-12', 'IRS tax refund', 'Refund', 1240, 'Federal refund']],
  '2026-06': [['2026-06-09', 'Firestone Auto', 'Transport', 640, 'Brake job on the Odyssey']],
  '2026-07': [['2026-07-20', 'Delta Air Lines', 'Travel', 890, 'Lagos flights deposit']],
  '2026-09': [['2026-09-08', 'Peachtree Ortho', 'Health', 1150, "Zara's braces, first payment"]],
  '2026-11': [['2026-11-24', 'Delta Air Lines', 'Travel', 310, 'Thanksgiving flights']],
};

function daysIn(ym) {
  const [y, m] = ym.split('-').map(Number);
  return new Date(y, m, 0).getDate();
}

export function buildSeed() {
  const rnd = mulberry32(20261225);
  const txs = [];
  let id = 1;
  const pick = (arr) => arr[Math.floor(rnd() * arr.length)];
  const money = (lo, hi) => Math.round((lo + rnd() * (hi - lo)) * 100) / 100;
  const day = (ym, lo, hi) => {
    const d = lo + Math.floor(rnd() * (hi - lo + 1));
    return `${ym}-${String(Math.min(d, daysIn(ym))).padStart(2, '0')}`;
  };
  const push = (date, merchant, category, amount, type = 'expense', extra = {}) => {
    txs.push({ id: `t${id++}`, date, merchant, category, amount, type, account: 'checking', recurring: false, note: '', ...extra });
  };

  for (const ym of MONTHS) {
    // Paychecks: Adaeze 1st & 15th, Chidi 7th & 21st.
    push(`${ym}-01`, 'Piedmont Atlanta — payroll', 'Paycheck', 2050, 'income');
    push(`${ym}-15`, 'Piedmont Atlanta — payroll', 'Paycheck', 2050, 'income');
    push(`${ym}-07`, 'Midtown Tech — payroll', 'Paycheck', 2600, 'income');
    push(`${ym}-21`, 'Midtown Tech — payroll', 'Paycheck', 2600, 'income');
    // Savings interest on the last day.
    push(`${ym}-${daysIn(ym)}`, 'Marcus savings interest', 'Interest', money(18, 35), 'income', { account: 'savings' });
    // Chidi's freelance in Feb, May, Aug, Nov.
    if (['2026-02', '2026-05', '2026-08', '2026-11'].includes(ym)) {
      push(day(ym, 10, 24), 'Freelance — weekend project', 'Side income', money(350, 600), 'income');
    }
    // Fixed bills and subscriptions.
    for (const [cat, rows] of Object.entries(FIXED)) {
      for (const [merchant, amount, d] of rows) {
        const recurring = cat === 'Subscriptions' || merchant.startsWith('Mortgage');
        push(`${ym}-${String(d).padStart(2, '0')}`, merchant, cat, amount, 'expense', { recurring, account: cat === 'Subscriptions' ? 'amex' : 'checking' });
      }
    }
    // State Farm on the 5th.
    push(`${ym}-05`, 'State Farm insurance', 'Transport', 187, 'expense');
    // Variable spending per category. Groceries always start with Publix.
    for (const [cat, count] of Object.entries(COUNTS)) {
      const list = MERCHANTS[cat];
      for (let i = 0; i < count; i++) {
        const [merchant, lo, hi] = (cat === 'Groceries' && i === 0) ? ['Publix', 45, 160] : pick(list);
        push(day(ym, 1, daysIn(ym)), merchant, cat, money(lo, hi), 'expense', { account: rnd() < 0.3 ? 'amex' : 'checking' });
      }
    }
    // Travel only in a few months.
    if (['2026-03', '2026-07', '2026-11'].includes(ym)) {
      push(day(ym, 5, 20), 'Delta Air Lines', 'Travel', money(120, 320), 'expense', { account: 'amex' });
    }
    // One-off events.
    for (const [date, merchant, cat, amount, note] of (ONE_OFFS[ym] || [])) {
      push(date, merchant, cat, amount, cat === 'Refund' ? 'income' : 'expense', { note });
    }
    // Brokerage auto-invest on the 10th — a transfer, not spending.
    push(`${ym}-10`, 'Fidelity auto-invest', 'Transfer', 300, 'transfer', { note: 'Checking → brokerage' });
  }

  txs.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : a.id.localeCompare(b.id)));

  const budgets = {};
  for (const [name, def] of Object.entries(CATEGORIES)) budgets[name] = def.budget;

  return {
    version: 3,
    month: '2026-12',
    theme: 'light',
    transactions: txs,
    budgets,
    goals: GOALS.map((g) => ({ ...g })),
    bills: BILLS.map((b) => ({ ...b, paid: {} })),
    recurring: RECURRING.map((r) => ({ ...r })),
    accounts: ACCOUNTS.map((a) => ({ ...a })),
    people: PEOPLE.map((p) => ({ ...p })),
  };
}
