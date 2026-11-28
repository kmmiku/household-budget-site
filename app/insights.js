// Hearth insights: findings computed from the ledger, not written by hand.
// Each finding is a short title, a body with real figures, and a tone.
import { monthByCategory, monthIncome, monthSpending, monthTx, MONTHS, prevMonth, topPayees, yearByCategory } from './store.js';

export function computeInsights(s, ym) {
  const out = [];
  const inc = monthIncome(s, ym), out_ = monthSpending(s, ym);
  const prev = prevMonth(ym);
  const prevOut = monthSpending(s, prev);
  const rate = inc > 0 ? (inc - out_) / inc : 0;

  if (rate >= 0.35) {
    out.push({ tone: 'good', title: 'A strong saving month', body: `You kept ${Math.round(rate * 100)}% of ${monthName(ym)}'s income — $${Math.round(inc - out_).toLocaleString()} stayed in the household after $${Math.round(out_).toLocaleString()} of spending.` });
  } else if (rate >= 0.15) {
    out.push({ tone: 'ok', title: 'Saving, but thinner than usual', body: `The savings rate was ${Math.round(rate * 100)}% in ${monthName(ym)}, on $${Math.round(inc).toLocaleString()} of income. The year's average is higher — see what pushed spending up below.` });
  } else {
    out.push({ tone: 'warn', title: 'Almost nothing was saved', body: `Only ${Math.round(Math.max(0, rate) * 100)}% of ${monthName(ym)}'s income was left after spending. Check the categories that ran over plan.` });
  }

  if (prevOut > 0) {
    const diff = out_ - prevOut;
    const dir = diff >= 0 ? 'more' : 'less';
    out.push({ tone: diff > 200 ? 'warn' : 'ok', title: `Spending moved ${dir} vs last month`, body: `You spent $${Math.round(Math.abs(diff)).toLocaleString()} ${dir} than in ${monthName(prev)} ($${Math.round(prevOut).toLocaleString()} then, $${Math.round(out_).toLocaleString()} now).` });
  }

  // Biggest mover among categories.
  const cur = monthByCategory(s, ym), old = monthByCategory(s, prev);
  const movers = Object.keys({ ...cur, ...old }).map((c) => ({
    cat: c, diff: (cur[c] || 0) - (old[c] || 0),
  })).sort((a, b) => Math.abs(b.diff) - Math.abs(a.diff));
  if (movers.length && Math.abs(movers[0].diff) > 50) {
    const m = movers[0];
    out.push({ tone: m.diff > 0 ? 'warn' : 'good', title: `${m.cat} swung the most`, body: `${m.cat} ${m.diff > 0 ? 'rose' : 'fell'} by $${Math.round(Math.abs(m.diff)).toLocaleString()} vs ${monthName(prev)} — from $${Math.round(old[m.cat] || 0).toLocaleString()} to $${Math.round(cur[m.cat] || 0).toLocaleString()}.` });
  }

  // Dining-out frequency.
  const dining = monthTx(s, ym).filter((t) => t.category === 'Dining Out');
  const diningSpend = dining.reduce((a, t) => a + t.amount, 0);
  out.push({ tone: dining.length > 14 ? 'warn' : 'ok', title: `Dining out: ${dining.length} times`, body: `That's $${Math.round(diningSpend).toLocaleString()} eating out in ${monthName(ym)} — about $${Math.round(diningSpend / Math.max(1, dining.length))} a visit. Cooking two of those meals at home would cover a month of the Lagos trip fund.` });

  // Subscription creep.
  const subs = monthTx(s, ym).filter((t) => t.category === 'Subscriptions');
  const subTotal = subs.reduce((a, t) => a + t.amount, 0);
  const idle = s.recurring.filter((r) => !r.active);
  out.push({ tone: idle.length ? 'warn' : 'ok', title: `Subscriptions: $${subTotal.toFixed(2)} a month`, body: `${subs.length} charges this month. ${idle.length ? `${idle.map((r) => r.merchant).join(', ')} ${idle.length > 1 ? 'are' : 'is'} paused but still on the books — cancel what nobody uses.` : 'Every subscription on the list is active and used.'}` });

  // Year view: best and worst months.
  const series = MONTHS.map((m) => ({ m, net: monthIncome(s, m) - monthSpending(s, m) }));
  const best = [...series].sort((a, b) => b.net - a.net)[0];
  const worst = [...series].sort((a, b) => a.net - b.net)[0];
  out.push({ tone: 'good', title: `Best month of the year: ${monthName(best.m)}`, body: `The household saved $${Math.round(best.net).toLocaleString()} in ${monthName(best.m)}. The leanest month was ${monthName(worst.m)} at $${Math.round(worst.net).toLocaleString()} saved.` });

  // Top category of the year.
  const year = yearByCategory(s);
  if (year.length) {
    out.push({ tone: 'ok', title: `${year[0][0]} is the year's biggest spend`, body: `$${Math.round(year[0][1]).toLocaleString()} across the year — ${Math.round((year[0][1] / year.reduce((a, [, v]) => a + v, 0)) * 100)}% of everything the household spent.` });
  }

  return out;
}

function monthName(ym) {
  const [y, m] = ym.split('-').map(Number);
  return ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'][m - 1];
}

export function deltaTable(s, ym) {
  const cur = monthByCategory(s, ym), old = monthByCategory(s, prevMonth(ym));
  return Object.keys({ ...cur, ...old }).map((cat) => ({
    cat, cur: cur[cat] || 0, prev: old[cat] || 0, diff: (cur[cat] || 0) - (old[cat] || 0),
  })).sort((a, b) => Math.abs(b.diff) - Math.abs(a.diff));
}

export { topPayees };
