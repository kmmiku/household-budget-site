// NestEgg charts — hand-drawn SVG and plain HTML bars. No chart library, no
// network: every picture on the page is computed from the numbers passed in.

import { fmt0 } from './store.js';

// Point on a circle of radius r around (cx, cy), at angleDeg measured from
// the top, clockwise.
function onCircle(cx, cy, r, angleDeg) {
  const a = ((angleDeg - 90) * Math.PI) / 180;
  return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
}

function arc(cx, cy, r, fromDeg, toDeg) {
  const [sx, sy] = onCircle(cx, cy, r, fromDeg);
  const [ex, ey] = onCircle(cx, cy, r, toDeg);
  const large = toDeg - fromDeg > 180 ? 1 : 0;
  return `M ${sx.toFixed(2)} ${sy.toFixed(2)} A ${r} ${r} 0 ${large} 1 ${ex.toFixed(2)} ${ey.toFixed(2)}`;
}

// Donut of spending by category. slices: [{label, color, value}]
export function donut(slices, size = 220) {
  const total = slices.reduce((s, x) => s + x.value, 0);
  const c = size / 2;
  const r = size / 2 - 16;
  const width = 30;
  if (total <= 0) {
    return `<svg viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" role="img" aria-label="No spending yet">
      <circle cx="${c}" cy="${c}" r="${r}" fill="none" stroke="#f5f5f4" stroke-width="${width}"/>
      <text x="${c}" y="${c}" text-anchor="middle" font-size="15" fill="#57534e">No spending</text>
    </svg>`;
  }
  let start = 0;
  const paths = slices
    .map((s) => {
      const span = (s.value / total) * 360;
      const gap = s.value / total > 0.97 ? 0 : 1.2;
      const d = arc(c, c, r, start + gap / 2, start + span - gap / 2);
      start += span;
      return `<path d="${d}" fill="none" stroke="${s.color}" stroke-width="${width}" stroke-linecap="butt"/>`;
    })
    .join('');
  return `<svg viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" role="img" aria-label="Spending by category">
    ${paths}
    <text x="${c}" y="${c - 4}" text-anchor="middle" font-size="13" fill="#57534e">Total spent</text>
    <text x="${c}" y="${c + 18}" text-anchor="middle" font-size="19" font-weight="800" fill="#1c1917">${fmt0(total)}</text>
  </svg>`;
}

// Grouped bars: rows [{label, income, expenses}], values in dollars.
export function monthBars(rows, height = 190) {
  const top = Math.max(...rows.map((r) => Math.max(r.income, r.expenses)), 1);
  const plotH = 150;
  const cols = rows
    .map((r) => {
      const incH = Math.max(3, Math.round((r.income / top) * plotH));
      const expH = Math.max(3, Math.round((r.expenses / top) * plotH));
      return `<div class="month-col">
        <div class="pair">
          <span class="inc" style="height:${incH}px" title="Income ${fmt0(r.income)}"></span>
          <span class="exp" style="height:${expH}px" title="Expenses ${fmt0(r.expenses)}"></span>
        </div>
        <span class="mlabel">${r.label}</span>
      </div>`;
    })
    .join('');
  return `<div class="month-chart" style="height:${height}px">${cols}</div>
  <div class="chart-key"><span><i style="background:#0f766e"></i>Income</span><span><i style="background:#f59e0b"></i>Expenses</span></div>`;
}

// Horizontal bars for one month's spending by category: rows [{label, color, value, budget}]
export function categoryBars(rows) {
  const top = Math.max(...rows.map((r) => Math.max(r.value, r.budget)), 1);
  const lines = rows.map((r) => {
    const w = Math.min(100, (r.value / top) * 100).toFixed(1);
    return `<div class="bar-row">
        <span>${r.label}</span>
        <span class="bar"><span style="width:${w}%;background:${r.color}"></span></span>
        <span class="amt">${fmt0(r.value)}</span>
      </div>`;
  });
  return `<div class="bars">${lines.join('')}</div>`;
}
