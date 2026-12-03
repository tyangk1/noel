// Make a village with N auto-sprinkles, share it, then time how long the viewer waits until the finale and "make your own".
// Usage: node review/viewer-time.mjs <base-url> [sprinkles]
import { chromium } from 'playwright';
const base = process.argv[2] || 'http://localhost:4199/'; const n = +(process.argv[3] || 3);
const b = await chromium.launch({ headless: false, args: ['--use-angle=d3d11', '--ignore-gpu-blocklist'] });
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
const p = await ctx.newPage();
await p.addInitScript(() => { navigator.share = async d => { window.__sent = d.url; }; navigator.canShare = () => true; });
const act = async a => p.locator(`[data-action="${a}"]`).filter({ visible: true }).first().click({ force: true });
await p.goto(base + '?debug'); await p.locator('[data-action="enter"]').waitFor({ timeout: 60000 }); await act('enter');
await p.waitForFunction(() => document.body.classList.contains('inside') && !window.review.app.nav.flying, null, { timeout: 30000 });
if (!(await p.locator('[data-action="auto-sprinkle"]').isVisible())) await act('ornaments'); await p.waitForTimeout(500);
for (let i = 0; i < n; i++) { await act('auto-sprinkle'); await p.waitForTimeout(700); }
const items = await p.evaluate(() => window.review.state.items.length);
await act('more'); await p.waitForTimeout(400); await act('share'); await p.waitForTimeout(500); await act('send-link'); await p.waitForTimeout(800);
let link = await p.evaluate(() => window.__sent); await p.close();
const nm = process.argv[4]; if (nm) link += '&to=' + encodeURIComponent(nm);
const v = await ctx.newPage(); await v.goto(link.replace('#', '?debug#')); const t0 = Date.now();
const e = v.locator('[data-action="enter"]'); if (await e.isVisible({ timeout: 8000 }).catch(() => false)) await e.click({ force: true });
const marks = { items };
for (let i = 0; i < 150; i++) {
  const s = await v.evaluate(() => ({ done: window.review?.app.performance.completed, own: !!document.querySelector('[data-action=own]')?.checkVisibility() }));
  if (s.done && !marks.finaleDone) marks.finaleDone = (Date.now() - t0) / 1000;
  if (s.own) { marks.own = (Date.now() - t0) / 1000; await v.screenshot({ path: 'review/r8hw/viewer-name.png' }); break; } await v.waitForTimeout(1000);
}
console.log(JSON.stringify(marks)); await b.close();
