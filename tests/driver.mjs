// Hearth interaction tests, driven over CDP with Node's built-in
// WebSocket and the cached headless Chromium. No libraries.
// Usage: node tests/driver.mjs [port] — exits 0 when every check passes.
import { spawn } from 'node:child_process';
import { writeFileSync, mkdirSync } from 'node:fs';

const PORT = Number(process.argv[2] || 8091);
const BASE = `http://127.0.0.1:${PORT}`;
const CHROME = '/home/hatch/.cache/ms-playwright/chromium_headless_shell-1255/chrome-headless-shell-linux64/chrome-headless-shell';
const DEBUG_PORT = 9300 + (process.pid % 90); // unique per run: a stale chrome can never hijack the port

const results = [];
function check(name, ok, detail = '') {
  results.push({ name, ok: !!ok, detail });
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ' — ' + detail : ''}`);
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function main() {
  const chrome = spawn(CHROME, [
    '--headless', '--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage',
    `--remote-debugging-port=${DEBUG_PORT}`, '--window-size=1280,860', 'about:blank',
  ], { stdio: 'ignore' });
  const cleanup = () => { try { chrome.kill(); } catch (_) {} };
  process.on('exit', cleanup);
  process.on('SIGINT', () => { cleanup(); process.exit(2); });
  process.on('SIGTERM', () => { cleanup(); process.exit(2); });

  let target;
  for (let i = 0; i < 40; i++) {
    try {
      const list = await (await fetch(`http://127.0.0.1:${DEBUG_PORT}/json/list`)).json();
      target = list.find((t) => t.type === 'page');
      if (target) break;
    } catch (_) {}
    await sleep(250);
  }
  if (!target) { console.log('FAIL  chrome did not start'); process.exit(2); }

  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((res, rej) => {
    const t = setTimeout(() => rej(new Error('websocket open timed out')), 10000);
    ws.onopen = () => { clearTimeout(t); res(); };
    ws.onerror = (e) => { clearTimeout(t); rej(e); };
  });
  let idSeq = 0;
  const pending = new Map();
  const send = (method, params = {}) => new Promise((res) => {
    const id = ++idSeq;
    pending.set(id, res);
    ws.send(JSON.stringify({ id, method, params }));
  });
  const consoleErrors = [];
  const failedRequests = [];
  const externalRequests = [];
  ws.onmessage = (ev) => {
    const msg = JSON.parse(ev.data);
    if (msg.id && pending.has(msg.id)) { pending.get(msg.id)(msg); pending.delete(msg.id); }
    // Native confirm() blocks JS in headless Chrome; auto-accept it.
    if (msg.method === 'Page.javascriptDialogOpening') send('Page.handleJavaScriptDialog', { accept: true });
    if (msg.method === 'Runtime.exceptionThrown') consoleErrors.push(msg.params.exceptionDetails?.text + ' ' + (msg.params.exceptionDetails?.exception?.description || ''));
    if (msg.method === 'Runtime.consoleAPICalled' && msg.params.type === 'error') consoleErrors.push(msg.params.args.map((a) => a.value ?? a.description ?? '').join(' '));
    if (msg.method === 'Log.entryAdded' && msg.params.entry.level === 'error') consoleErrors.push(msg.params.entry.text + ' ' + (msg.params.entry.url || ''));
    if (msg.method === 'Network.loadingFailed') failedRequests.push(msg.params.errorText);
    if (msg.method === 'Network.requestWillBeSent') {
      const url = msg.params.request.url;
      if (!url.startsWith('http://127.0.0.1') && !url.startsWith('data:') && !url.startsWith('blob:')) externalRequests.push(url);
    }
  };
  const evalJs = async (expr) => {
    const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true });
    if (r.result?.exceptionDetails) return { error: r.result.exceptionDetails.text + ' ' + (r.result.exceptionDetails.exception?.description || '') };
    return { value: r.result?.result?.value };
  };
  const shot = async (path, clip) => {
    const r = await send('Page.captureScreenshot', { format: 'jpeg', quality: 82, ...(clip ? { clip, captureBeyondViewport: true } : {}) });
    if (r.result?.data) writeFileSync(path, Buffer.from(r.result.data, 'base64'));
  };

  await send('Page.enable');
  await send('Runtime.enable');
  await send('Log.enable');
  await send('Network.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 860, deviceScaleFactor: 1, mobile: false });

  // --- load the app (clean slate: clear any persisted state first) -------
  await send('Page.navigate', { url: BASE + '/' });
  await sleep(1200);
  await evalJs(`localStorage.clear(); 'ok'`);
  await send('Page.navigate', { url: BASE + '/' });
  await sleep(1500);
  let r = await evalJs(`document.querySelectorAll('.stat-card').length`);
  check('overview renders 4 stat cards', r.value === 4, `got ${r.value}`);
  r = await evalJs(`document.querySelector('.donut-wrap svg') ? 1 : 0`);
  check('overview donut chart present', r.value === 1);
  r = await evalJs(`document.querySelectorAll('.tx-row').length`);
  check('overview shows 5 recent transactions', r.value === 5, `got ${r.value}`);
  r = await evalJs(`document.querySelectorAll('svg').length`);
  check('charts render as SVG', r.value >= 2, `${r.value} svg elements`);
  r = await evalJs(`document.body.innerText.toLowerCase().includes('left to spend') && document.body.innerText.includes('$')`);
  check('overview shows money figures', r.value === true);
  r = await evalJs(`document.querySelector('.pace-check') ? 1 : 0`);
  check('pace check present', r.value === 1);

  // --- month switcher -------------------------------------------------------
  await evalJs(`document.getElementById('prev-month').click(); 'ok'`);
  await sleep(300);
  r = await evalJs(`document.getElementById('current-month-label').textContent`);
  check('prev month switches to November 2026', r.value === 'November 2026', `got "${r.value}"`);
  await evalJs(`document.getElementById('next-month').click(); 'ok'`);
  await sleep(300);
  r = await evalJs(`document.getElementById('current-month-label').textContent`);
  check('next month returns to December 2026', r.value === 'December 2026', `got "${r.value}"`);

  // --- dark mode + shortcuts overlay ----------------------------------------
  await evalJs(`document.getElementById('theme-toggle').click(); 'ok'`);
  await sleep(300);
  r = await evalJs(`document.documentElement.dataset.theme`);
  check('dark mode toggle switches theme', r.value === 'dark', `got "${r.value}"`);
  await evalJs(`document.getElementById('theme-toggle').click(); 'ok'`);
  await sleep(300);
  r = await evalJs(`document.documentElement.dataset.theme`);
  check('dark mode toggle switches back', r.value === 'light', `got "${r.value}"`);
  await evalJs(`document.getElementById('shortcuts-btn').click(); 'ok'`);
  await sleep(300);
  r = await evalJs(`document.getElementById('shortcuts-overlay').classList.contains('open')`);
  check('shortcuts overlay opens', r.value === true);
  await evalJs(`document.getElementById('shortcuts-overlay').classList.remove('open'); 'ok'`);

  // --- transactions: search + filter + sort ---------------------------------
  await evalJs(`location.hash = '#/transactions'; 'ok'`);
  await sleep(400);
  r = await evalJs(`document.querySelectorAll('.tx-row').length`);
  const totalRows = r.value;
  check('transactions page lists December entries', totalRows > 40, `${totalRows} rows`);
  await evalJs(`(() => { const q = document.getElementById('f-q'); q.value = 'Publix'; q.dispatchEvent(new Event('input', {bubbles: true})); return 'ok'; })()`);
  await sleep(400);
  r = await evalJs(`[...document.querySelectorAll('.tx-row')].every(row => row.textContent.includes('Publix')) && document.querySelectorAll('.tx-row').length > 0`);
  check('search filters to matching merchants', r.value === true);
  await evalJs(`(() => { const q = document.getElementById('f-q'); q.value = ''; q.dispatchEvent(new Event('input', {bubbles: true})); const s = document.getElementById('f-sort'); s.value = 'amount'; s.dispatchEvent(new Event('change', {bubbles: true})); return 'ok'; })()`);
  await sleep(400);
  r = await evalJs(`(() => { const amounts = [...document.querySelectorAll('.tx-amount')].map(el => parseFloat(el.textContent.replace(/[^0-9.]/g, ''))); return amounts[0] >= amounts[1]; })()`);
  check('sort by amount puts largest first', r.value === true);

  // --- add + edit + delete a transaction -------------------------------------
  await evalJs(`document.querySelector('[data-action="add-tx"]').click(); 'ok'`);
  await sleep(300);
  r = await evalJs(`!!document.querySelector('#tx-form')`);
  check('add-transaction modal opens', r.value === true);
  await evalJs(`(() => { const f = document.querySelector('#tx-form'); f.merchant.value = 'Test Market Run'; f.amount.value = '42.50'; f.date.value = '2026-12-27'; f.querySelector('button[type=submit]').click(); return 'ok'; })()`);
  await sleep(400);
  r = await evalJs(`!document.querySelector('#tx-form') && (JSON.parse(localStorage.getItem('hearth-v3')).transactions || []).some(t => t.merchant === 'Test Market Run')`);
  check('adding a transaction saves it', r.value === true);
  r = await evalJs(`document.body.innerText.includes('Test Market Run')`);
  check('added transaction appears in the list', r.value === true);
  r = await evalJs(`(() => { const row = [...document.querySelectorAll('.tx-row')].find(x => x.textContent.includes('Test Market Run')); row.querySelector('[data-action="edit-tx"]').click(); return 'ok'; })()`);
  await sleep(300);
  await evalJs(`(() => { const f = document.querySelector('#tx-form'); f.amount.value = '55.00'; f.querySelector('button[type=submit]').click(); return 'ok'; })()`);
  await sleep(400);
  r = await evalJs(`(() => { const row = [...document.querySelectorAll('.tx-row')].find(x => x.textContent.includes('Test Market Run')); return row ? row.textContent.includes('55.00') : false; })()`);
  check('editing a transaction updates its amount', r.value === true);
  await evalJs(`(() => { const row = [...document.querySelectorAll('.tx-row')].find(x => x.textContent.includes('Test Market Run')); row.querySelector('[data-action="delete-tx"]').click(); return 'ok'; })()`);
  await sleep(300);
  r = await evalJs(`!document.body.innerText.includes('Test Market Run')`);
  check('deleting a transaction removes it', r.value === true);

  // --- persistence ------------------------------------------------------------
  r = await evalJs(`(JSON.parse(localStorage.getItem('hearth-v3')).transactions.length > 200)`);
  check('ledger persists in localStorage (200+ rows)', r.value === true);

  // --- plan ------------------------------------------------------------------
  await evalJs(`location.hash = '#/plan'; 'ok'`);
  await sleep(400);
  r = await evalJs(`document.querySelectorAll('.budget-row').length`);
  check('plan page lists 13 categories', r.value === 13, `${r.value} rows`);
  r = await evalJs(`document.querySelectorAll('.meter-fill').length`);
  check('budget meters render', r.value >= 13, `${r.value} meters`);
  r = await evalJs(`document.querySelectorAll('.budget-row svg').length`);
  check('budget sparklines render', r.value >= 5, `${r.value} sparklines`);
  await evalJs(`document.querySelector('[data-action="edit-budget"]').click(); 'ok'`);
  await sleep(300);
  r = await evalJs(`!!document.querySelector('#budget-form')`);
  check('edit-budget modal opens', r.value === true);
  await evalJs(`(() => { const f = document.querySelector('#budget-form'); f.amount.value = '700'; f.querySelector('button[type=submit]').click(); return 'ok'; })()`);
  await sleep(400);
  r = await evalJs(`document.body.innerText.includes('700')`);
  check('editing a budget saves the new plan', r.value === true);

  // --- goals ----------------------------------------------------------------------
  await evalJs(`location.hash = '#/goals'; 'ok'`);
  await sleep(400);
  r = await evalJs(`document.querySelectorAll('.goal-card').length`);
  check('goals page shows 4 goals', r.value === 4, `got ${r.value}`);
  r = await evalJs(`(() => { const before = document.querySelector('.goal-card .goal-numbers strong').textContent; document.querySelector('[data-action="goal-add"][data-amount="50"]').click(); return before; })()`);
  await sleep(400);
  r = await evalJs(`document.querySelector('.goal-card .goal-numbers strong').textContent`);
  check('goal +$50 updates the saved amount', r.value.includes('12,990'), `got "${r.value}"`);

  // --- accounts -------------------------------------------------------------------
  await evalJs(`location.hash = '#/accounts'; 'ok'`);
  await sleep(400);
  r = await evalJs(`document.querySelectorAll('.account-card').length`);
  check('accounts page shows 5 accounts', r.value === 5, `got ${r.value}`);
  r = await evalJs(`document.querySelector('.networth-card svg') ? 1 : 0`);
  check('net worth line chart renders', r.value === 1);
  r = await evalJs(`document.body.innerText.includes('Net worth') || document.body.innerText.toLowerCase().includes('net worth')`);
  check('net worth total shown', r.value === true);

  // --- reports ----------------------------------------------------------------------
  await evalJs(`location.hash = '#/reports'; 'ok'`);
  await sleep(400);
  r = await evalJs(`document.querySelectorAll('.stat-card').length`);
  check('year in review shows 4 year stats', r.value === 4, `got ${r.value}`);
  r = await evalJs(`document.querySelectorAll('svg').length`);
  check('year charts render', r.value >= 2, `${r.value} svg elements`);
  r = await evalJs(`document.body.innerText.includes('Best month') || document.body.innerText.includes('best month')`);
  check('best/leanest months shown', r.value === true);

  // --- insights -------------------------------------------------------------------
  await evalJs(`location.hash = '#/insights'; 'ok'`);
  await sleep(400);
  r = await evalJs(`document.querySelectorAll('.insight').length`);
  check('insights page generates findings', r.value >= 5, `${r.value} cards`);
  r = await evalJs(`document.querySelectorAll('.delta-table tbody tr').length`);
  check('category delta table renders', r.value >= 10, `${r.value} rows`);
  r = await evalJs(`document.querySelectorAll('.rank-list li').length`);
  check('top payees list renders', r.value === 5, `got ${r.value}`);

  // --- household --------------------------------------------------------------------
  await evalJs(`location.hash = '#/household'; 'ok'`);
  await sleep(400);
  r = await evalJs(`document.querySelectorAll('.member-list li').length`);
  check('household page lists 4 members', r.value === 4, `got ${r.value}`);
  r = await evalJs(`document.querySelectorAll('.bill-list li').length`);
  check('household page lists 8 bills', r.value === 8, `got ${r.value}`);
  r = await evalJs(`document.querySelectorAll('.recurring-list li').length`);
  check('recurring charges list renders', r.value === 6, `got ${r.value}`);
  r = await evalJs(`document.querySelectorAll('.recurring-list .paused').length`);
  const pausedBefore = r.value;
  await evalJs(`document.querySelector('[data-action="toggle-recurring"]').click(); 'ok'`);
  await sleep(400);
  r = await evalJs(`document.querySelectorAll('.recurring-list .paused').length`);
  check('pausing a recurring charge works', r.value === pausedBefore + 1, `was ${pausedBefore}, now ${r.value}`);
  await evalJs(`(() => { const b = document.querySelector('[data-action="pay-bill"]'); if (b) b.click(); return 'ok'; })()`);
  await sleep(400);
  r = await evalJs(`document.body.innerText.includes('Bill marked as paid')`);
  check('marking a bill paid works', r.value === true);
  r = await evalJs(`!!document.querySelector('[data-action="export-json"]') && !!document.querySelector('[data-action="export-csv"]') && !!document.querySelector('#import-file')`);
  check('export/import controls exist', r.value === true);

  // --- phone layout ------------------------------------------------------------------
  await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  await send('Page.navigate', { url: BASE + '/#/transactions' });
  await sleep(1200);
  r = await evalJs(`document.documentElement.scrollWidth <= 391`);
  check('phone layout has no horizontal overflow', r.value === true);
  r = await evalJs(`getComputedStyle(document.querySelector('.tabs')).overflowX === 'auto'`);
  check('tab nav scrolls on phone', r.value === true);

  // --- console / network hygiene ------------------------------------------------------
  check('zero console errors across all pages', consoleErrors.length === 0, consoleErrors.slice(0, 3).join(' | '));
  check('zero failed requests', failedRequests.length === 0, failedRequests.slice(0, 3).join(' | '));
  check('zero external network requests', externalRequests.length === 0, externalRequests.slice(0, 3).join(' | '));

  // --- screenshots (from a pristine seed: wipe the test edits first) --------
  mkdirSync('/home/hatch/workspace/makefun/budget-site-03/screenshots', { recursive: true });
  await evalJs(`localStorage.clear(); 'ok'`);
  await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 860, deviceScaleFactor: 1, mobile: false });
  // Full reload (a hash-only jump would keep the old in-memory state).
  await send('Page.navigate', { url: BASE + '/?fresh=1' });
  await sleep(1400);
  await shot('/home/hatch/workspace/makefun/budget-site-03/screenshots/1-overview.jpg');
  await send('Page.navigate', { url: BASE + '/#/plan' });
  await sleep(1200);
  await shot('/home/hatch/workspace/makefun/budget-site-03/screenshots/2-plan.jpg');
  await send('Page.navigate', { url: BASE + '/#/reports' });
  await sleep(1200);
  await shot('/home/hatch/workspace/makefun/budget-site-03/screenshots/3-reports.jpg');
  await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  await send('Page.navigate', { url: BASE + '/#/transactions' });
  await sleep(1200);
  await shot('/home/hatch/workspace/makefun/budget-site-03/screenshots/4-transactions-phone.jpg');

  ws.close();
  chrome.kill();
  const failed = results.filter((x) => !x.ok);
  console.log(`\n${results.length - failed.length}/${results.length} checks passed`);
  process.exit(failed.length ? 1 : 0);
}

main().catch((e) => { console.error('DRIVER ERROR', e); process.exit(2); });
