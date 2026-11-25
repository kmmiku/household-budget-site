// NestEgg seed data — the Alvarez household, November 2026.
// Every figure is written out here, so the site works with no network and no server.
// Amounts are in US dollars. Expenses are negative, income is positive.

export const HOUSEHOLD = {
  name: 'The Alvarez Family',
  members: 'Maya & Daniel Alvarez',
  currency: '$',
  payday: '1st & 15th',
  month: '2026-11',
};

export const CATEGORIES = [
  { id: 'housing', label: 'Housing', color: '#2563eb', budget: 1850 },
  { id: 'groceries', label: 'Groceries', color: '#16a34a', budget: 720 },
  { id: 'utilities', label: 'Utilities', color: '#4f46e5', budget: 310 },
  { id: 'transport', label: 'Transport', color: '#ea580c', budget: 420 },
  { id: 'dining', label: 'Dining Out', color: '#db2777', budget: 260 },
  { id: 'entertainment', label: 'Entertainment', color: '#7c3aed', budget: 150 },
  { id: 'health', label: 'Health', color: '#0891b2', budget: 180 },
  { id: 'shopping', label: 'Shopping', color: '#ca8a04', budget: 300 },
  { id: 'kids', label: 'Kids & School', color: '#dc2626', budget: 340 },
  { id: 'savings', label: 'Savings', color: '#0f766e', budget: 1200 },
  { id: 'misc', label: 'Miscellaneous', color: '#78716c', budget: 120 },
];

export const INCOME_CATEGORY = { id: 'income', label: 'Income', color: '#15803d' };

export const MONTHLY_INCOME = [
  { source: 'Maya Alvarez — Lincoln High School (teacher)', amount: 3800, day: 1 },
  { source: 'Daniel Alvarez — freelance design', amount: 2600, day: 15 },
];

// Monthly totals for the five full months before November, used by the Reports chart.
export const MONTHLY_TOTALS = [
  { month: '2026-06', label: 'Jun', income: 6400, expenses: 5120 },
  { month: '2026-07', label: 'Jul', income: 6400, expenses: 5480 },
  { month: '2026-08', label: 'Aug', income: 6400, expenses: 5940 },
  { month: '2026-09', label: 'Sep', income: 6400, expenses: 5210 },
  { month: '2026-10', label: 'Oct', income: 6400, expenses: 5330 },
];

export const GOALS = [
  {
    id: 'emergency',
    name: 'Emergency Fund',
    note: 'Three months of essential expenses, kept in a high-yield savings account.',
    target: 10000,
    saved: 7450,
    targetDate: '2027-06-30',
  },
  {
    id: 'vacation',
    name: 'Family Vacation — Oregon Coast',
    note: 'A week at the coast next summer: rental, food and gas.',
    target: 3500,
    saved: 1980,
    targetDate: '2027-07-15',
  },
  {
    id: 'car',
    name: 'New Car — replace the 2012 Civic',
    note: 'Saving for a reliable used car before the Civic gives up.',
    target: 12000,
    saved: 3200,
    targetDate: '2028-03-01',
  },
  {
    id: 'college',
    name: "Kids' College Fund",
    note: 'Monthly transfers into the 529 plans for Sofia and Leo.',
    target: 25000,
    saved: 5600,
    targetDate: '2030-09-01',
  },
];

export const BILLS = [
  { name: 'Rent — Maple Court Apartments', amount: 1850, day: 1, autopay: true },
  { name: 'Gym — FitLife', amount: 45, day: 5, autopay: true },
  { name: 'Electric — City Power & Light', amount: 132, day: 12, autopay: false },
  { name: 'Internet — FiberNet', amount: 79, day: 15, autopay: true },
  { name: 'Water — City Water', amount: 64, day: 18, autopay: false },
  { name: 'Car Insurance — SafeDrive', amount: 148, day: 22, autopay: true },
  { name: 'Phone — Tello Mobile', amount: 96, day: 25, autopay: true },
];

export const TRANSACTIONS = [
  // November 2026
  { id: 't-nov-01', date: '2026-11-01', desc: 'Rent — Maple Court Apartments', cat: 'housing', amount: -1850.0 },
  { id: 't-nov-02', date: '2026-11-01', desc: 'Salary — Maya Alvarez, Lincoln High School', cat: 'income', amount: 3800.0 },
  { id: 't-nov-03', date: '2026-11-02', desc: 'Whole Foods Market', cat: 'groceries', amount: -142.38 },
  { id: 't-nov-04', date: '2026-11-03', desc: 'Shell — fuel', cat: 'transport', amount: -48.2 },
  { id: 't-nov-05', date: '2026-11-04', desc: 'Netflix', cat: 'entertainment', amount: -15.49 },
  { id: 't-nov-06', date: '2026-11-05', desc: 'Gym — FitLife monthly', cat: 'health', amount: -45.0 },
  { id: 't-nov-07', date: '2026-11-06', desc: "Trader Joe's", cat: 'groceries', amount: -86.54 },
  { id: 't-nov-08', date: '2026-11-07', desc: 'Chipotle — family dinner', cat: 'dining', amount: -38.75 },
  { id: 't-nov-09', date: '2026-11-08', desc: 'Amazon — school supplies', cat: 'kids', amount: -64.99 },
  { id: 't-nov-10', date: '2026-11-09', desc: 'Electric — City Power & Light', cat: 'utilities', amount: -132.4 },
  { id: 't-nov-11', date: '2026-11-10', desc: 'Uber — airport ride', cat: 'transport', amount: -28.6 },
  { id: 't-nov-12', date: '2026-11-11', desc: 'Costco — bulk groceries', cat: 'groceries', amount: -214.75 },
  { id: 't-nov-13', date: '2026-11-12', desc: 'Pharmacy — CVS', cat: 'health', amount: -32.18 },
  { id: 't-nov-14', date: '2026-11-13', desc: 'Internet — FiberNet', cat: 'utilities', amount: -79.0 },
  { id: 't-nov-15', date: '2026-11-14', desc: "Pizza night — Domino's", cat: 'dining', amount: -27.9 },
  { id: 't-nov-16', date: '2026-11-15', desc: 'Salary — Daniel Alvarez, freelance design', cat: 'income', amount: 2600.0 },
  { id: 't-nov-17', date: '2026-11-15', desc: 'Transfer — Emergency fund', cat: 'savings', amount: -600.0 },
  { id: 't-nov-18', date: '2026-11-16', desc: 'Whole Foods Market', cat: 'groceries', amount: -118.62 },
  { id: 't-nov-19', date: '2026-11-17', desc: 'Gas — Chevron', cat: 'transport', amount: -41.35 },
  { id: 't-nov-20', date: '2026-11-18', desc: 'Movie night — AMC', cat: 'entertainment', amount: -34.0 },
  { id: 't-nov-21', date: '2026-11-19', desc: 'Target — household', cat: 'shopping', amount: -87.43 },
  { id: 't-nov-22', date: '2026-11-20', desc: 'Water bill — City Water', cat: 'utilities', amount: -64.25 },
  { id: 't-nov-23', date: '2026-11-21', desc: 'Lunch — Panera Bread', cat: 'dining', amount: -22.4 },
  { id: 't-nov-24', date: '2026-11-22', desc: 'Car insurance — SafeDrive', cat: 'transport', amount: -148.0 },
  { id: 't-nov-25', date: '2026-11-22', desc: "Kids' piano lessons", cat: 'kids', amount: -120.0 },
  { id: 't-nov-26', date: '2026-11-23', desc: 'Transfer — Vacation fund', cat: 'savings', amount: -300.0 },
  { id: 't-nov-27', date: '2026-11-24', desc: "Trader Joe's", cat: 'groceries', amount: -94.18 },
  { id: 't-nov-28', date: '2026-11-25', desc: 'Phone — Tello Mobile', cat: 'utilities', amount: -96.0 },
  { id: 't-nov-29', date: '2026-11-25', desc: 'H&M — winter jackets', cat: 'shopping', amount: -112.6 },
  { id: 't-nov-30', date: '2026-11-25', desc: 'Farmers market', cat: 'groceries', amount: -38.5 },
  // October 2026
  { id: 't-oct-01', date: '2026-10-01', desc: 'Rent — Maple Court Apartments', cat: 'housing', amount: -1850.0 },
  { id: 't-oct-02', date: '2026-10-01', desc: 'Salary — Maya Alvarez, Lincoln High School', cat: 'income', amount: 3800.0 },
  { id: 't-oct-03', date: '2026-10-03', desc: 'Whole Foods Market', cat: 'groceries', amount: -156.2 },
  { id: 't-oct-04', date: '2026-10-05', desc: 'Shell — fuel', cat: 'transport', amount: -52.4 },
  { id: 't-oct-05', date: '2026-10-06', desc: 'Electric — City Power & Light', cat: 'utilities', amount: -128.9 },
  { id: 't-oct-06', date: '2026-10-08', desc: "Trader Joe's", cat: 'groceries', amount: -98.33 },
  { id: 't-oct-07', date: '2026-10-10', desc: 'Costco — bulk groceries', cat: 'groceries', amount: -198.5 },
  { id: 't-oct-08', date: '2026-10-11', desc: 'AMC — movie night', cat: 'entertainment', amount: -31.5 },
  { id: 't-oct-09', date: '2026-10-12', desc: 'Internet — FiberNet', cat: 'utilities', amount: -79.0 },
  { id: 't-oct-10', date: '2026-10-14', desc: 'Target — household', cat: 'shopping', amount: -112.75 },
  { id: 't-oct-11', date: '2026-10-15', desc: 'Salary — Daniel Alvarez, freelance design', cat: 'income', amount: 2600.0 },
  { id: 't-oct-12', date: '2026-10-15', desc: 'Transfer — Emergency fund', cat: 'savings', amount: -600.0 },
  { id: 't-oct-13', date: '2026-10-17', desc: 'Chipotle — family dinner', cat: 'dining', amount: -41.2 },
  { id: 't-oct-14', date: '2026-10-19', desc: 'Gas — Chevron', cat: 'transport', amount: -44.8 },
  { id: 't-oct-15', date: '2026-10-21', desc: 'Pharmacy — CVS', cat: 'health', amount: -28.45 },
  { id: 't-oct-16', date: '2026-10-22', desc: 'Water bill — City Water', cat: 'utilities', amount: -61.8 },
  { id: 't-oct-17', date: '2026-10-24', desc: "Kids' soccer fees", cat: 'kids', amount: -85.0 },
  { id: 't-oct-18', date: '2026-10-25', desc: 'Phone — Tello Mobile', cat: 'utilities', amount: -96.0 },
  { id: 't-oct-19', date: '2026-10-26', desc: 'Whole Foods Market', cat: 'groceries', amount: -131.6 },
  { id: 't-oct-20', date: '2026-10-28', desc: 'Transfer — Vacation fund', cat: 'savings', amount: -300.0 },
  { id: 't-oct-21', date: '2026-10-30', desc: 'H&M — fall clothes', cat: 'shopping', amount: -96.4 },
  { id: 't-oct-22', date: '2026-10-31', desc: 'Halloween — pumpkins & candy', cat: 'misc', amount: -42.75 },
];
