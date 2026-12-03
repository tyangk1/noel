// Black-box end-to-end check of the live site, driven like a user (no debug hooks).
// Usage: node review/live-e2e.mjs <chromium|webkit> <outDir> [url]
import { chromium, webkit, devices } from 'playwright';
import { mkdirSync } from 'node:fs';

const engine = process.argv[2] || 'chromium';
const out = process.argv[3] || 'review/live';
const url = process.argv[4] || 'https://noel.yan.io.vn/';
mkdirSync(out, { recursive: true });

const browser = engine === 'webkit'
  ? await webkit.launch()
  : await chromium.launch({ headless: false, args: ['--use-angle=d3d11', '--ignore-gpu-blocklist'] });
const base = engine === 'webkit' ? devices['iPhone 13'] : { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true };
// hasTouch false so Playwright's mouse produces pointer drags the app handles like a finger.
const ctx = await browser.newContext({ ...base, hasTouch: false });
await ctx.addInitScript(() => {
  window.__shared = [];
  navigator.canShare = () => true;
  navigator.share = async d => { window.__shared.push({ url: d.url || null, files: d.files ? d.files.length : 0, type: d.files?.[0]?.type || null }); };
});

const results = []; const errors = [];
const check = (name, ok, detail = '') => { results.push({ name, ok: !!ok, detail }); console.log((ok ? 'PASS ' : 'FAIL ') + name + (detail ? '  ' + detail : '')); };
function watch(p, tag) {
  p.on('pageerror', e => errors.push(tag + ' pageerror: ' + e.message));
  p.on('console', m => { if (m.type() === 'error') errors.push(tag + ' console: ' + m.text().slice(0, 200)); });
}
const W = base.viewport.width, H = base.viewport.height;
const shot = (p, n) => p.screenshot({ path: `${out}/${engine}-${n}.png` });
const count = p => p.evaluate(() => window.noel.deserialize(window.noel.serialize()).items.length);
const tapAction = async (p, k) => { const b = p.locator(`[data-action="${k}"]`).filter({ visible: true }).first(); await b.click({ force: true }); };
async function drag(p, from, to) {
  await p.mouse.move(from.x, from.y); await p.mouse.down();
  for (let i = 1; i <= 14; i++) await p.mouse.move(from.x + (to.x - from.x) * i / 14, from.y + (to.y - from.y) * i / 14);
  await p.waitForTimeout(150); await p.mouse.up(); await p.waitForTimeout(500);
}
const centre = async loc => { const b = await loc.boundingBox(); return { x: b.x + b.width / 2, y: b.y + b.height / 2 }; };
async function fps(p, ms = 3000) {
  return p.evaluate(ms => new Promise(r => { let n = 0; const t0 = performance.now(); const f = t => { n++; if (t - t0 < ms) requestAnimationFrame(f); else r(Math.round(n * 1000 / (t - t0))); }; requestAnimationFrame(f); }), ms);
}

const page = await ctx.newPage(); watch(page, 'main');
const t0 = Date.now();
await page.goto(url);
await page.locator('[data-action="enter"]').waitFor({ state: 'visible', timeout: 60000 });
check('loads and shows the start button', true, `${Date.now() - t0} ms`);
check('title is Merry Christmas!', (await page.title()) === 'Merry Christmas!');
const gl = await page.evaluate(() => { const c = document.createElement('canvas').getContext('webgl2'); const d = c?.getExtension('WEBGL_debug_renderer_info'); return c ? (d ? c.getParameter(d.UNMASKED_RENDERER_WEBGL) : 'webgl2') : 'NO WEBGL2'; });
console.log('GPU:', gl);
await page.waitForTimeout(2500); await shot(page, '01-globe');

await tapAction(page, 'enter'); await page.waitForTimeout(7000);
await shot(page, '02-entered');
check('dive into the village shows the toolbar', await page.locator('[data-action="ornaments"]').isVisible());
await page.mouse.click(W / 2, 140); await page.waitForTimeout(800); // dismiss the gesture guide
const before = await count(page);

// Ornaments tray + auto-sprinkle three times.
if (!(await page.locator('[data-action="auto-sprinkle"]').isVisible())) await tapAction(page, 'ornaments');
for (let i = 0; i < 3; i++) { await tapAction(page, 'auto-sprinkle'); await page.waitForTimeout(700); }
const sprinkled = await count(page);
check('auto-sprinkle adds ornaments', sprinkled - before >= 24, `${before} -> ${sprinkled}`);
await shot(page, '03-sprinkled');

// Drag one bauble from the tray onto the tree.
const tree = { x: W / 2, y: H * 0.47 };
await drag(page, await centre(page.locator('[data-action="bauble"]')), tree);
const dragged = await count(page);
check('drag a bauble from the tray onto the tree', dragged === sprinkled + 1, `${sprinkled} -> ${dragged}`);

// Undo / redo.
await tapAction(page, 'undo'); await page.waitForTimeout(400); const undone = await count(page);
await tapAction(page, 'more'); await page.waitForTimeout(400); await tapAction(page, 'redo'); await page.waitForTimeout(400); await tapAction(page, 'close-panel').catch(() => {}); await page.mouse.click(W / 2, 140); await page.waitForTimeout(300); const redone = await count(page);
check('undo and redo', undone === dragged - 1 && redone === dragged, `${dragged} -> ${undone} -> ${redone}`);

// Light string stroke across the tree.
await tapAction(page, 'lights'); await page.waitForTimeout(400);
const lightsBefore = await page.evaluate(() => window.noel.deserialize(window.noel.serialize()).strokes.length);
const warm = await centre(page.locator('[data-action="warm"]'));
await page.mouse.move(warm.x, warm.y); await page.mouse.down();
const path = [[0.35, 0.40], [0.45, 0.42], [0.55, 0.44], [0.65, 0.46], [0.55, 0.50], [0.45, 0.52], [0.38, 0.54]];
for (const [x, y] of path) for (let i = 0; i < 4; i++) await page.mouse.move(W * x, H * y);
await page.mouse.up(); await page.waitForTimeout(600);
const lightsAfter = await page.evaluate(() => window.noel.deserialize(window.noel.serialize()).strokes.length);
check('draw a light string on the tree', lightsAfter > lightsBefore, `${lightsBefore} -> ${lightsAfter} strokes`);

// Topper: drag the gold star to the top of the tree.
await tapAction(page, 'toppers'); await page.waitForTimeout(400);
const star = await centre(page.locator('[data-action="goldStar"]'));
let topped = false;
for (const y of [0.405, 0.415, 0.395, 0.425, 0.385, 0.435]) {
  await drag(page, star, { x: W / 2, y: H * y });
  topped = await page.locator('[data-action="finale"]').isVisible();
  if (topped) break;
}
check('topper placed, finale gift button appears', topped);
await shot(page, '04-decorated');

// Props: a snowman on the ground.
await tapAction(page, 'props'); await page.waitForTimeout(400);
const n1 = await count(page);
let placed = false;
for (const [x, y] of [[0.36, 0.555], [0.30, 0.60], [0.55, 0.60], [0.25, 0.53]]) {
  await drag(page, await centre(page.locator('[data-action="snowman"]')), { x: W * x, y: H * y });
  if ((await count(page)) === n1 + 1) { placed = true; break; }
}
check('place a snowman on the ground', placed);

// Performance on this machine (not an iPhone number).
await tapAction(page, 'home'); await page.waitForTimeout(1500);
console.log('fps overview:', await fps(page));

// Finale.
if (topped) {
  await tapAction(page, 'finale');
  await page.waitForTimeout(6000); await shot(page, '05-finale-a');
  await page.waitForTimeout(9000); await shot(page, '06-finale-b');
  await page.waitForTimeout(12000); await shot(page, '07-finale-end');
  check('finale runs without errors', errors.length === 0, errors.slice(0, 2).join(' | '));
}

// Photo: square + story via the share sheet stub.
// R5+: one 'Chia sẻ' sheet (after the finale the R6 card opens it via 'Gửi cho bạn bè').
const openShare = async () => { if (await page.locator('[data-action="share-friends"]').filter({ visible: true }).count()) await tapAction(page, 'share-friends');
  else { await tapAction(page, 'more'); await page.waitForTimeout(400); await tapAction(page, 'share'); } await page.waitForTimeout(600); };
await openShare();
await shot(page, '08-photo-sheet');
await tapAction(page, 'story'); await page.waitForTimeout(4000);
const photo = (await page.evaluate(() => window.__shared)).find(s => s.files > 0);
const overlay = await page.locator('img').filter({ visible: true }).count();
check('photo is produced (share sheet with an image file, or long-press overlay)', !!photo || overlay > 0, JSON.stringify(photo || { overlay }));
await shot(page, '09-photo-done');
if (await page.locator('[data-action="close-photo"]').isVisible()) await tapAction(page, 'close-photo');

// Share link round trip.
if (!(await page.locator('[data-action="send-link"]').filter({ visible: true }).count())) await openShare();
await tapAction(page, 'send-link'); await page.waitForTimeout(1500);
const link = (await page.evaluate(() => window.__shared)).map(s => s.url).filter(Boolean).pop();
check('share produces a link with the village in it', !!link && link.includes('#t='), link ? `${link.length} chars` : 'none');
const mine = await count(page);

if (link) {
  const viewer = await ctx.newPage(); watch(viewer, 'viewer');
  await viewer.goto(link);
  await viewer.waitForTimeout(6000);
  if (await viewer.locator('[data-action="enter"]').isVisible()) await tapAction(viewer, 'enter');
  await viewer.mouse.click(W / 2, 140); await viewer.waitForTimeout(6000);
  check('shared link shows the same number of items', (await count(viewer)) === mine, `${await count(viewer)} vs ${mine}`);
  await shot(viewer, '10-viewer');
  await viewer.waitForTimeout(22000); await shot(viewer, '11-viewer-end');
  check('viewer gets the "make your own" button after the finale', await viewer.locator('[data-action="own"]').isVisible());
  await viewer.close();
}

// Reload keeps the village (localStorage).
await page.goto(url); await page.waitForTimeout(6000);
check('reload keeps the village', (await count(page)) === mine, `${await count(page)} vs ${mine}`);

// Day mode.
if (await page.locator('[data-action="enter"]').isVisible()) { await tapAction(page, 'enter'); await page.waitForTimeout(7000); }
await tapAction(page, 'more'); await page.waitForTimeout(400); await tapAction(page, 'day-night'); await page.waitForTimeout(2500); await shot(page, '12-day');

check('no console or page errors overall', errors.length === 0, errors.slice(0, 3).join(' | '));
await browser.close();
const failed = results.filter(r => !r.ok);
console.log(`\n${engine}: ${results.length - failed.length}/${results.length} passed`);
process.exit(failed.length ? 1 : 0);
