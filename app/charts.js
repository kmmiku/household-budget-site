// Hearth charts: hand-rolled SVG, no libraries. Every chart takes plain
// numbers and returns an SVG string the views drop into the page.
import { fmt0 } from './store.js';

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');

export function donut(parts, size = 190) {
  // parts: [{label, value, color}]
  const total = parts.reduce((a, p) => a + p.value, 0) || 1;
  const r = 78, cx = size / 2, cy = size / 2;
  let a0 = -Math.PI / 2, arcs = '';
  for (const p of parts) {
    const frac = p.value / total;
    const a1 = a0 + frac * Math.PI * 2;
    if (frac <= 0) continue;
    const large = frac > 0.5 ? 1 : 0;
    const x0 = cx + r * Math.cos(a0), y0 = cy + r * Math.sin(a0);
    const x1 = cx + r * Math.cos(a1), y1 = cy + r * Math.sin(a1);
    arcs += `<path d="M ${x0.toFixed(1)} ${y0.toFixed(1)} A ${r} ${r} 0 ${large} 1 ${x1.toFixed(1)} ${y1.toFixed(1)}" fill="none" stroke="${p.color}" stroke-width="26"/>`;
    a0 = a1;
  }
  const top = parts[0];
  return `<svg viewBox="0 0 ${size} ${size}" role="img" aria-label="Spending by category">
    <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="var(--line)" stroke-width="26"/>
    ${arcs}
    <text x="${cx}" y="${cy - 4}" text-anchor="middle" class="donut-big">${top ? esc(top.label) : ''}</text>
    <text x="${cx}" y="${cy + 18}" text-anchor="middle" class="donut-small">${top ? fmt0(top.value) : ''}</text>
  </svg>`;
}

export function vbars(series, { height = 170, color = '#1f4d3a', highlight = null } = {}) {
  // series: [{label, value}]
  const w = 560, pad = 8, max = Math.max(...series.map((s) => s.value), 1);
  const bw = (w - pad * 2) / series.length;
  const bars = series.map((s, i) => {
    const h = Math.max(2, (s.value / max) * (height - 34));
    const x = pad + i * bw + 3, y = height - 24 - h;
    const fill = highlight !== null && i === highlight ? '#c29b2e' : color;
    return `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${(bw - 6).toFixed(1)}" height="${h.toFixed(1)}" rx="3" fill="${fill}"><title>${esc(s.label)}: ${fmt0(s.value)}</title></rect>
    <text x="${(x + (bw - 6) / 2).toFixed(1)}" y="${height - 8}" text-anchor="middle" class="chart-label">${esc(s.label)}</text>`;
  }).join('');
  return `<svg viewBox="0 0 ${w} ${height}" role="img" aria-label="Monthly bars">${bars}</svg>`;
}

export function hbars(rows, { width = 560, maxLabel = 12 } = {}) {
  // rows: [{label, value, color}]
  const max = Math.max(...rows.map((r) => r.value), 1);
  const rowH = 30;
  const body = rows.map((r, i) => {
    const y = i * rowH;
    const w = Math.max(3, (r.value / max) * (width - 190));
    return `<text x="0" y="${y + 15}" class="chart-label">${esc(r.label.slice(0, maxLabel))}</text>
    <rect x="118" y="${y + 4}" width="${w.toFixed(1)}" height="16" rx="3" fill="${r.color || '#1f4d3a'}"/>
    <text x="${(122 + w).toFixed(1)}" y="${y + 17}" class="chart-label">${fmt0(r.value)}</text>`;
  }).join('');
  return `<svg viewBox="0 0 ${width} ${rows.length * rowH}" role="img" aria-label="Category totals">${body}</svg>`;
}

export function lineChart(points, { width = 560, height = 180, color = '#1f4d3a', fill = true } = {}) {
  // points: [{label, value}]
  const max = Math.max(...points.map((p) => p.value), 1);
  const min = Math.min(...points.map((p) => p.value), 0);
  const span = max - min || 1;
  const step = (width - 20) / Math.max(1, points.length - 1);
  const xy = points.map((p, i) => [
    10 + i * step,
    height - 26 - ((p.value - min) / span) * (height - 46),
  ]);
  const line = xy.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
  const area = fill
    ? `<path d="${line} L${xy[xy.length - 1][0].toFixed(1)},${height - 26} L${xy[0][0].toFixed(1)},${height - 26} Z" fill="${color}" opacity="0.12"/>`
    : '';
  const dots = xy.map(([x, y], i) =>
    `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="3" fill="${color}"><title>${esc(points[i].label)}: ${fmt0(points[i].value)}</title></circle>`).join('');
  const labels = xy.map(([x], i) =>
    `<text x="${x.toFixed(1)}" y="${height - 8}" text-anchor="middle" class="chart-label">${esc(points[i].label)}</text>`).join('');
  return `<svg viewBox="0 0 ${width} ${height}" role="img" aria-label="Line chart">${area}<path d="${line}" fill="none" stroke="${color}" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>${dots}${labels}</svg>`;
}

export function sparkline(values, { width = 110, height = 30, color = '#1f4d3a' } = {}) {
  if (!values.length) return '';
  const max = Math.max(...values, 1), min = Math.min(...values, 0);
  const span = max - min || 1;
  const step = width / Math.max(1, values.length - 1);
  const pts = values.map((v, i) =>
    `${(i * step).toFixed(1)},${(height - 3 - ((v - min) / span) * (height - 6)).toFixed(1)}`).join(' ');
  return `<svg viewBox="0 0 ${width} ${height}" class="spark" role="img" aria-label="Trend"><polyline points="${pts}" fill="none" stroke="${color}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/></svg>`;
}

export function dualBars(series, { height = 190 } = {}) {
  // series: [{label, a, b}] — income vs spending, two bars per month.
  const w = 560, pad = 8;
  const max = Math.max(...series.flatMap((s) => [s.a, s.b]), 1);
  const group = (w - pad * 2) / series.length;
  const body = series.map((s, i) => {
    const x = pad + i * group;
    const ha = Math.max(2, (s.a / max) * (height - 34));
    const hb = Math.max(2, (s.b / max) * (height - 34));
    return `<rect x="${(x + 3).toFixed(1)}" y="${(height - 24 - ha).toFixed(1)}" width="${((group - 8) / 2).toFixed(1)}" height="${ha.toFixed(1)}" rx="2" fill="#1f4d3a"><title>${esc(s.label)} income: ${fmt0(s.a)}</title></rect>
    <rect x="${(x + 3 + (group - 8) / 2 + 2).toFixed(1)}" y="${(height - 24 - hb).toFixed(1)}" width="${((group - 8) / 2).toFixed(1)}" height="${hb.toFixed(1)}" rx="2" fill="#c29b2e"><title>${esc(s.label)} spending: ${fmt0(s.b)}</title></rect>
    <text x="${(x + group / 2).toFixed(1)}" y="${height - 8}" text-anchor="middle" class="chart-label">${esc(s.label)}</text>`;
  }).join('');
  return `<svg viewBox="0 0 ${w} ${height}" role="img" aria-label="Income versus spending">${body}</svg>`;
}
