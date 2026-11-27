// KeepHouse demo data: the Linden household, June – November 2026.
// Every figure on the site is computed from these rows, so the totals,
// charts and insights always agree. The generator is seeded, so the
// same data comes out on every load. November 2026 is the current month.

export const CURRENT_MONTH = '2026-11';
export const TODAY = '2026-11-27';

export const HOUSEHOLD = {
  name: 'The Linden Household',
  tagline: 'Alex & Priya Linden · Portland, Oregon',
  members: [
    { id: 'alex', name: 'Alex Linden', role: 'High-school teacher', income: 'Salary · 1st & 15th' },
    { id: 'priya', name: 'Priya Linden', role: 'Registered nurse', income: 'Salary · 5th & 20th' },
    { id: 'noor', name: 'Noor Linden', role: 'Age 9 · 4th grade', income: '—' },
  ],
  paydayNote: 'Paydays land on the 1st, 5th, 15th and 20th. Rent is due on the 1st.',
};

// Category catalogue: id, label, colour (used by charts, tags and bars),
// and whether the category is a fixed bill or everyday spending.
export const CATEGORIES = [
  { id: 'housing', label: 'Housing', color: '#6b5ca8', kind: 'fixed' },
  { id: 'groceries', label: 'Groceries', color: '#4f7fa8', kind: 'everyday' },
  { id: 'dining', label: 'Dining Out', color: '#c65d3b', kind: 'everyday' },
  { id: 'transport', label: 'Transport', color: '#8a6d3b', kind: 'everyday' },
  { id: 'utilities', label: 'Utilities', color: '#7a7a72', kind: 'fixed' },
  { id: 'health', label: 'Health', color: '#c25e7a', kind: 'everyday' },
  { id: 'kids', label: 'Kids & School', color: '#5b8a72', kind: 'everyday' },
  { id: 'fun', label: 'Fun & Leisure', color: '#d9a441', kind: 'everyday' },
  { id: 'clothing', label: 'Clothing', color: '#9a6b8f', kind: 'everyday' },
  { id: 'home', label: 'Home & Garden', color: '#b0703c', kind: 'everyday' },
  { id: 'subscriptions', label: 'Subscriptions', color: '#5b7fa6', kind: 'fixed' },
  { id: 'giving', label: 'Giving', color: '#8a9a5b', kind: 'everyday' },
  { id: 'other', label: 'Other', color: '#9a9a9a', kind: 'everyday' },
];

export const INCOME_CATEGORIES = [
  { id: 'salary', label: 'Salary' },
  { id: 'freelance', label: 'Freelance & Tutoring' },
  { id: 'refund', label: 'Refunds & Rebates' },
  { id: 'other-income', label: 'Other Income' },
];

// Monthly budget plan (November plan; the same plan applies every month).
export const BUDGETS = {
  housing: 1850,
  groceries: 1200,
  dining: 320,
  transport: 350,
  utilities: 350,
  health: 180,
  kids: 310,
  fun: 180,
  clothing: 175,
  home: 190,
  subscriptions: 60,
  giving: 100,
  other: 80,
};

export const GOALS = [
  { id: 'emergency', name: 'Emergency Fund', target: 10000, saved: 6400, note: 'Six months of essentials, for the unexpected.', monthly: 400 },
  { id: 'trip', name: 'Summer Road Trip', target: 2400, saved: 1150, note: 'Two weeks down the Oregon coast next July.', monthly: 150 },
  { id: 'car', name: 'New Car Down Payment', target: 5000, saved: 2050, note: 'Replacing the 2012 Civic before it gives up.', monthly: 250 },
  { id: 'college', name: "Noor's College Fund", target: 25000, saved: 8900, note: 'A little every month, since she was five.', monthly: 200 },
];

export const BILLS = [
  { id: 'rent', name: 'Rent — Maple Court Apt 4B', amount: 1850, due: 1, category: 'housing', autopay: true },
  { id: 'electric', name: 'Portland General Electric', amount: 118, due: 12, category: 'utilities', autopay: true },
  { id: 'internet', name: 'Comcast Internet', amount: 65, due: 15, category: 'utilities', autopay: true },
  { id: 'water', name: 'City Water & Sewer', amount: 54, due: 18, category: 'utilities', autopay: false },
  { id: 'phone', name: 'T-Mobile Family Plan', amount: 90, due: 22, category: 'utilities', autopay: true },
  { id: 'gym', name: 'Community Gym — Family', amount: 40, due: 8, category: 'health', autopay: true },
  { id: 'streaming', name: 'Streaming Bundle', amount: 28.97, due: 3, category: 'subscriptions', autopay: true },
];

// --- deterministic generator ------------------------------------------------
// A tiny seeded PRNG so the demo ledger is identical on every fresh load.
function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const rand = mulberry32(20261127);
const pick = (arr) => arr[Math.floor(rand() * arr.length)];
const jitter = (base, spread = 0.15) => Math.round(base * (1 - spread + rand() * spread * 2) * 100) / 100;

// Merchant templates per category: [merchant, typical amount, times a month].
const TEMPLATES = {
  groceries: [
    ['Fred Meyer', 148, 4], ['New Seasons Market', 86, 2], ['Costco', 172, 1],
    ['Trader Joe\u2019s', 64, 2], ['Farmers Market', 38, 2],
  ],
  dining: [
    ['Luc Lac Vietnamese', 34, 2], ['Pine State Biscuits', 26, 2], ['Le Pigeon', 72, 1],
    ['Food Cart Pod', 16, 3], ['Starbucks', 12, 3], ['Pizza Schmizza', 28, 1],
  ],
  transport: [
    ['Chevron', 42, 3], ['TriMet Monthly Pass', 100, 1], ['Shell', 38, 1],
    ['Parking — Downtown', 14, 2], ['Uber', 18, 2],
  ],
  utilities: [
    ['Portland General Electric', 118, 1], ['City Water & Sewer', 54, 1],
    ['Comcast Internet', 65, 1], ['T-Mobile', 90, 1],
  ],
  health: [
    ['CVS Pharmacy', 28, 2], ['Community Gym', 40, 1], ['Kaiser Copay', 35, 1],
    ['Dentist — Cleaning', 45, 0.3],
  ],
  kids: [
    ['School Lunch Account', 60, 2], ['Soccer Club Fees', 75, 1], ['Powell\u2019s Books — Kids', 24, 1],
    ['Swim Lessons', 55, 1], ['Craft Store', 18, 1],
  ],
  fun: [
    ['Streaming Bundle', 28.97, 1], ['Regal Cinemas', 32, 1], ['Powell\u2019s Books', 22, 1],
    ['Concert Tickets', 65, 0.4], ['Board Game Night', 19, 1],
  ],
  clothing: [
    ['Target — Clothing', 52, 1], ['REI', 68, 0.5], ['Thrift Store', 22, 1],
    ['Kids\u2019 Shoes', 45, 0.5],
  ],
  home: [
    ['Home Depot', 48, 1], ['Garden Center', 32, 1], ['IKEA', 85, 0.4],
    ['Hardware Store', 24, 1],
  ],
  subscriptions: [
    ['Streaming Bundle', 28.97, 1], ['Cloud Storage', 9.99, 1], ['News App', 12.99, 1],
  ],
  giving: [
    ['Oregon Food Bank', 50, 1], ['School Fundraiser', 25, 1], ['Red Cross', 25, 0.5],
  ],
  other: [
    ['Bank Fee', 12, 1], ['Post Office', 9, 1], ['Miscellaneous', 28, 1],
  ],
};

const MONTHS = ['2026-06', '2026-07', '2026-08', '2026-09', '2026-10', '2026-11'];

function daysInMonth(monthKey) {
  const [y, m] = monthKey.split('-').map(Number);
  return new Date(y, m, 0).getDate();
}

function buildTransactions() {
  const rows = [];
  let n = 0;
  for (const monthKey of MONTHS) {
    const dim = daysInMonth(monthKey);
    const lastDay = monthKey === CURRENT_MONTH ? 27 : dim; // November is in progress
    const id = (tag) => `t-${monthKey}-${tag}-${++n}`;

    // Rent on the 1st.
    rows.push({ id: id('rent'), date: `${monthKey}-01`, merchant: 'Maple Court Apartments', category: 'housing', amount: 1850, type: 'expense', note: 'Monthly rent' });

    // Income: Alex 1st & 15th, Priya 5th & 20th.
    rows.push({ id: id('inc'), date: `${monthKey}-01`, merchant: 'Portland Public Schools', category: 'salary', amount: 1925, type: 'income', note: 'Alex — salary' });
    rows.push({ id: id('inc'), date: `${monthKey}-05`, merchant: 'OHSU Hospital', category: 'salary', amount: 1300, type: 'income', note: 'Priya — salary' });
    rows.push({ id: id('inc'), date: `${monthKey}-15`, merchant: 'Portland Public Schools', category: 'salary', amount: 1925, type: 'income', note: 'Alex — salary' });
    rows.push({ id: id('inc'), date: `${monthKey}-20`, merchant: 'OHSU Hospital', category: 'salary', amount: 1300, type: 'income', note: 'Priya — salary' });
    // Priya overtime most months; Alex tutoring some months.
    if (rand() < 0.8) rows.push({ id: id('inc'), date: `${monthKey}-${10 + Math.floor(rand() * 15)}`, merchant: 'OHSU Hospital', category: 'salary', amount: jitter(320, 0.25), type: 'income', note: 'Priya — overtime' });
    if (rand() < 0.6) rows.push({ id: id('inc'), date: `${monthKey}-${8 + Math.floor(rand() * 18)}`, merchant: 'Private Tutoring', category: 'freelance', amount: jitter(180, 0.3), type: 'income', note: 'Alex — SAT tutoring' });
    if (rand() < 0.35) rows.push({ id: id('inc'), date: `${monthKey}-${12 + Math.floor(rand() * 12)}`, merchant: 'REI Dividend', category: 'refund', amount: jitter(45, 0.4), type: 'income', note: 'Annual member refund' });

    // Everyday spending from the templates.
    for (const [cat, templates] of Object.entries(TEMPLATES)) {
      for (const [merchant, base, times] of templates) {
        const count = Math.round(times + (rand() - 0.5));
        for (let i = 0; i < Math.max(0, count); i++) {
          const day = 1 + Math.floor(rand() * lastDay);
          rows.push({
            id: id('exp'), date: `${monthKey}-${String(day).padStart(2, '0')}`,
            merchant, category: cat, amount: jitter(base), type: 'expense',
            recurring: ['Portland General Electric', 'Comcast Internet', 'T-Mobile', 'Community Gym', 'Streaming Bundle', 'Cloud Storage', 'News App', 'TriMet Monthly Pass'].includes(merchant),
          });
        }
      }
    }
  }
  rows.sort((a, b) => (a.date < b.date ? 1 : -1));
  return rows;
}

export function buildSeed() {
  return {
    version: 2,
    household: HOUSEHOLD,
    budgets: { ...BUDGETS },
    goals: GOALS.map((g) => ({ ...g })),
    bills: BILLS.map((b) => ({ ...b })),
    transactions: buildTransactions(),
    // Which bills are already paid in the current month (rent + early ones).
    paidBills: { rent: true, streaming: true, gym: true },
    createdAt: '2026-11-27',
  };
}
