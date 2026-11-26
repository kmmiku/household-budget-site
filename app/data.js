// NestEgg seed data — the Alvarez household, November 2026.
//
// The whole example lives here as plain values, so the planner works with no
// server and no network at all. Money is in US dollars; spending is negative,
// income is positive. Compact rows below are expanded into records by the
// small builders at the bottom of this file.

export const HOUSEHOLD = {
  name: 'The Alvarez Family',
  members: 'Maya & Daniel Alvarez',
  currency: '$',
  payday: '1st & 15th',
  month: '2026-11',
};

// One helper per record shape, so the tables underneath stay short.
const cat = (id, label, color, budget) => ({ id, label, color, budget });
const goal = (id, name, note, target, saved, targetDate) => ({ id, name, note, target, saved, targetDate });
const bill = (name, amount, day, autopay) => ({ name, amount, day, autopay });
const monthTotal = (month, label, income, expenses) => ({ month, label, income, expenses });

export const CATEGORIES = [
  cat('housing', 'Housing', '#2563eb', 1850),
  cat('groceries', 'Groceries', '#16a34a', 720),
  cat('utilities', 'Utilities', '#4f46e5', 310),
  cat('transport', 'Transport', '#ea580c', 420),
  cat('dining', 'Dining Out', '#db2777', 260),
  cat('entertainment', 'Entertainment', '#7c3aed', 150),
  cat('health', 'Health', '#0891b2', 180),
  cat('shopping', 'Shopping', '#ca8a04', 300),
  cat('kids', 'Kids & School', '#dc2626', 340),
  cat('savings', 'Savings', '#0f766e', 1200),
  cat('misc', 'Miscellaneous', '#78716c', 120),
];

export const INCOME_CATEGORY = { id: 'income', label: 'Income', color: '#15803d' };

export const MONTHLY_INCOME = [
  { source: 'Maya Alvarez — Lincoln High School (teacher)', amount: 3800, day: 1 },
  { source: 'Daniel Alvarez — freelance design', amount: 2600, day: 15 },
];

// Full months before November, for the Reports chart.
export const MONTHLY_TOTALS = [
  monthTotal('2026-06', 'Jun', 6400, 5120),
  monthTotal('2026-07', 'Jul', 6400, 5480),
  monthTotal('2026-08', 'Aug', 6400, 5940),
  monthTotal('2026-09', 'Sep', 6400, 5210),
  monthTotal('2026-10', 'Oct', 6400, 5330),
];

export const GOALS = [
  goal('emergency', 'Emergency Fund', 'Three months of essential expenses, kept in a high-yield savings account.', 10000, 7450, '2027-06-30'),
  goal('vacation', 'Family Vacation — Oregon Coast', 'A week at the coast next summer: rental, food and gas.', 3500, 1980, '2027-07-15'),
  goal('car', 'New Car — replace the 2012 Civic', 'Saving for a reliable used car before the Civic gives up.', 12000, 3200, '2028-03-01'),
  goal('college', "Kids' College Fund", 'Monthly transfers into the 529 plans for Sofia and Leo.', 25000, 5600, '2030-09-01'),
];

export const BILLS = [
  bill('Rent — Maple Court Apartments', 1850, 1, true),
  bill('Gym — FitLife', 45, 5, true),
  bill('Electric — City Power & Light', 132, 12, false),
  bill('Internet — FiberNet', 79, 15, true),
  bill('Water — City Water', 64, 18, false),
  bill('Car Insurance — SafeDrive', 148, 22, true),
  bill('Phone — Tello Mobile', 96, 25, true),
];

// Each transaction row: [date, description, category, amount].
// Rows are listed newest month first, in the order they happened.
const NOVEMBER = [
  ['2026-11-01', 'Rent — Maple Court Apartments', 'housing', -1850],
  ['2026-11-01', 'Salary — Maya Alvarez, Lincoln High School', 'income', 3800],
  ['2026-11-02', 'Whole Foods Market', 'groceries', -142.38],
  ['2026-11-03', 'Shell — fuel', 'transport', -48.2],
  ['2026-11-04', 'Netflix', 'entertainment', -15.49],
  ['2026-11-05', 'Gym — FitLife monthly', 'health', -45],
  ['2026-11-06', "Trader Joe's", 'groceries', -86.54],
  ['2026-11-07', 'Chipotle — family dinner', 'dining', -38.75],
  ['2026-11-08', 'Amazon — school supplies', 'kids', -64.99],
  ['2026-11-09', 'Electric — City Power & Light', 'utilities', -132.4],
  ['2026-11-10', 'Uber — airport ride', 'transport', -28.6],
  ['2026-11-11', 'Costco — bulk groceries', 'groceries', -214.75],
  ['2026-11-12', 'Pharmacy — CVS', 'health', -32.18],
  ['2026-11-13', 'Internet — FiberNet', 'utilities', -79],
  ['2026-11-14', "Pizza night — Domino's", 'dining', -27.9],
  ['2026-11-15', 'Salary — Daniel Alvarez, freelance design', 'income', 2600],
  ['2026-11-15', 'Transfer — Emergency fund', 'savings', -600],
  ['2026-11-16', 'Whole Foods Market', 'groceries', -118.62],
  ['2026-11-17', 'Gas — Chevron', 'transport', -41.35],
  ['2026-11-18', 'Movie night — AMC', 'entertainment', -34],
  ['2026-11-19', 'Target — household', 'shopping', -87.43],
  ['2026-11-20', 'Water bill — City Water', 'utilities', -64.25],
  ['2026-11-21', 'Lunch — Panera Bread', 'dining', -22.4],
  ['2026-11-22', 'Car insurance — SafeDrive', 'transport', -148],
  ['2026-11-22', "Kids' piano lessons", 'kids', -120],
  ['2026-11-23', 'Transfer — Vacation fund', 'savings', -300],
  ['2026-11-24', "Trader Joe's", 'groceries', -94.18],
  ['2026-11-25', 'Phone — Tello Mobile', 'utilities', -96],
  ['2026-11-25', 'H&M — winter jackets', 'shopping', -112.6],
  ['2026-11-25', 'Farmers market', 'groceries', -38.5],
];

const OCTOBER = [
  ['2026-10-01', 'Rent — Maple Court Apartments', 'housing', -1850],
  ['2026-10-01', 'Salary — Maya Alvarez, Lincoln High School', 'income', 3800],
  ['2026-10-03', 'Whole Foods Market', 'groceries', -156.2],
  ['2026-10-05', 'Shell — fuel', 'transport', -52.4],
  ['2026-10-06', 'Electric — City Power & Light', 'utilities', -128.9],
  ['2026-10-08', "Trader Joe's", 'groceries', -98.33],
  ['2026-10-10', 'Costco — bulk groceries', 'groceries', -198.5],
  ['2026-10-11', 'AMC — movie night', 'entertainment', -31.5],
  ['2026-10-12', 'Internet — FiberNet', 'utilities', -79],
  ['2026-10-14', 'Target — household', 'shopping', -112.75],
  ['2026-10-15', 'Salary — Daniel Alvarez, freelance design', 'income', 2600],
  ['2026-10-15', 'Transfer — Emergency fund', 'savings', -600],
  ['2026-10-17', 'Chipotle — family dinner', 'dining', -41.2],
  ['2026-10-19', 'Gas — Chevron', 'transport', -44.8],
  ['2026-10-21', 'Pharmacy — CVS', 'health', -28.45],
  ['2026-10-22', 'Water bill — City Water', 'utilities', -61.8],
  ['2026-10-24', "Kids' soccer fees", 'kids', -85],
  ['2026-10-25', 'Phone — Tello Mobile', 'utilities', -96],
  ['2026-10-26', 'Whole Foods Market', 'groceries', -131.6],
  ['2026-10-28', 'Transfer — Vacation fund', 'savings', -300],
  ['2026-10-30', 'H&M — fall clothes', 'shopping', -96.4],
  ['2026-10-31', 'Halloween — pumpkins & candy', 'misc', -42.75],
];

// Expand one month's rows into transaction records. Ids are stable and count
// up in row order (t-nov-01 … t-nov-30, t-oct-01 … t-oct-22), so a saved
// state from an earlier visit still matches its rows.
function expand(rows, tag) {
  return rows.map(([date, desc, cat, amount], i) => ({
    id: `t-${tag}-${String(i + 1).padStart(2, '0')}`,
    date,
    desc,
    cat,
    amount,
  }));
}

export const TRANSACTIONS = [...expand(NOVEMBER, 'nov'), ...expand(OCTOBER, 'oct')];
