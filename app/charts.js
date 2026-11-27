// KeepHouse charts: small hand-rolled SVG charts. No libraries, no network,
// nothing but numbers in and pictures out. Every chart is a pure function
// of the rows it is given, so the same data always draws the same picture.

function polar(cx, cy, r, angleDeg) {
  const a = (angleDeg - 90) * Math.PI / 180;
  return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
}

function arcPath(cx, cy, r, startAngle, endAngle) {
  const [sx, sy] = polar(cx, cy, r, startAngle);
  const [ex, ey] = polar(cx, cy, r, endAngle);
  const large = endAngle - startAngle > 180 ? 1 : 0;
  return `M ${sx.toFixed(2)} ${sy.toFixed(2)} A ${r} ${r} 0 ${large} 1 ${ex.toFixed(2)} ${ey.toFixed(2)}`;
}

// Donut of spending by category. segments: [{label, value, color}].
export function donutChart(segments, size = 220, thickness = 34) {
  const total = segments.reduce((s, x) => s + x.value, 0);
  const cx = size / 2, cy = size / 2, r = (size - thickness) / 2;
  if (!total) {
    return `<svg viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" role="img" aria-label="No spending yet"><circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="#e8e0d0" stroke-width="${thickness}"/><text x="${cx}" y="${cy}" text-anchor="middle" font-size="15" fill="#6b655a">No spending</text></svg>`;
  }
  let angle = 0;
  const paths = segments.map((s) => {
    const sweep = (s.value / total) * 360;
    const gap = sweep > 4 ? 1.5 : 0; // hairline gap between slices
    const d = arcPath(cx, cy, r, angle + gap / 2, angle + sweep - gap / 2);
    angle += sweep;
    return `<path d="${d}" fill="none" stroke="${s.color}" stroke-width="${thickness}" stroke-linecap="butt"><title>${s.label}: $${s.value.toFixed(2)}</title></path>`;
  }).join('');
  return `<svg viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" role="img" aria-label="Spending by category">${paths}<circle cx="${cx}" cy="${cy}" r="${(size - thickness * 2) / 2 - 4}" fill="none"/><text x="${cx}" y="${cy - 4}" text-anchor="middle" font-size="13" fill="#6b655a">Total spent</text><text x="${cx}" y="${cy + 18}" text-anchor="middle" font-size="19" font-weight="700" fill="#26303b">$${Math.round(total).toLocaleString()}</text></svg>`;
}

// Horizontal bars for the monthly cash flow: income vs spending per month.
export function cashFlowBars(series, width = 560, height = 190) {
  const max = Math.max(...series.flatMap((s) => [s.income, s.expenses]), 1);
  const barW = Math.min(26, (width - 40) / series.length / 2 - 6);
  const gap = 4;
  const labelH = 18, topPad = 8;
  const plotH = height - labelH - topPad;
  let out = `<svg viewBox="0 0 ${width} ${height}" width="100%" role="img" aria-label="Income and spending by month">`;
  series.forEach((s, i) => {
    const x = 20 + i * ((width - 40) / series.length) + ((width - 40) / series.length - barW * 2 - gap) / 2;
    const ih = (s.income / max) * plotH;
    const eh = (s.expenses / max) * plotH;
    out += `<rect x="${x.toFixed(1)}" y="${(topPad + plotH - ih).toFixed(1)}" width="${barW}" height="${ih.toFixed(1)}" rx="3" fill="#5b8a72"><title>${s.label} income $${s.income.toFixed(0)}</title></rect>`;
    out += `<rect x="${(x + barW + gap).toFixed(1)}" y="${(topPad + plotH - eh).toFixed(1)}" width="${barW}" height="${eh.toFixed(1)}" rx="3" fill="#c65d3b"><title>${s.label} spending $${s.expenses.toFixed(0)}</title></rect>`;
    out += `<text x="${(x + barW + gap / 2).toFixed(1)}" y="${height - 4}" text-anchor="middle" font-size="11" fill="#6b655a">${s.label}</text>`;
  });
  return out + '</svg>';
}

// Line chart of the amount saved each month (income minus spending).
export function savingsLine(series, width = 560, height = 180) {
  const vals = series.map((s) => s.saved);
  const max = Math.max(...vals, 1), min = Math.min(...vals, 0);
  const range = max - min || 1;
  const padL = 44, padR = 12, padT = 26, padB = 20;
  const x = (i) => padL + (i * (width - padL - padR)) / Math.max(1, series.length - 1);
  const y = (v) => padT + (1 - (v - min) / range) * (height - padT - padB);
  const zeroY = y(0);
  let out = `<svg viewBox="0 0 ${width} ${height}" width="100%" role="img" aria-label="Savings by month">`;
  out += `<line x1="${padL}" y1="${zeroY}" x2="${width - padR}" y2="${zeroY}" stroke="#d8cfba" stroke-width="1"/>`;
  const line = series.map((s, i) => `${i ? 'L' : 'M'} ${x(i).toFixed(1)} ${y(s.saved).toFixed(1)}`).join(' ');
  out += `<path d="${line}" fill="none" stroke="#26303b" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>`;
  out += `<path d="${line} L ${x(series.length - 1).toFixed(1)} ${zeroY} L ${x(0).toFixed(1)} ${zeroY} Z" fill="#5b8a72" opacity="0.12"/>`;
  series.forEach((s, i) => {
    const anchor = i === 0 ? 'start' : i === series.length - 1 ? 'end' : 'middle';
    out += `<circle cx="${x(i).toFixed(1)}" cy="${y(s.saved).toFixed(1)}" r="4" fill="#f6f1e7" stroke="#26303b" stroke-width="2"><title>${s.label}: saved $${s.saved.toFixed(0)}</title></circle>`;
    out += `<text x="${x(i).toFixed(1)}" y="${(y(s.saved) - 10).toFixed(1)}" text-anchor="${anchor}" font-size="11" font-weight="600" fill="#26303b">$${Math.round(s.saved).toLocaleString()}</text>`;
    out += `<text x="${x(i).toFixed(1)}" y="${height - 5}" text-anchor="middle" font-size="11" fill="#6b655a">${s.label}</text>`;
  });
  return out + '</svg>';
}

// Tiny sparkline for a row of monthly values (used in the budget table).
export function sparkline(values, width = 96, height = 28, color = '#c65d3b') {
  if (values.length < 2) return '';
  const max = Math.max(...values, 1);
  const step = width / (values.length - 1);
  const pts = values.map((v, i) => `${(i * step).toFixed(1)},${(height - 3 - (v / max) * (height - 6)).toFixed(1)}`).join(' ');
  return `<svg viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" aria-hidden="true"><polyline points="${pts}" fill="none" stroke="${color}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/></svg>`;
}

// A single horizontal progress bar (budgets, goals).
export function meter(pct, color, width = 100) {
  const clamped = Math.max(0, Math.min(1, pct));
  return `<span class="meter" style="--w:${width}px" role="img" aria-label="${Math.round(clamped * 100)} percent"><span class="meter-fill" style="width:${(clamped * 100).toFixed(1)}%;background:${color}"></span></span>`;
}
