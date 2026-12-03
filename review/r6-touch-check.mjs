// R6 hardware-GL real-touch check: dive -> close-up, tap-to-hang, swipe turns the tree, vertical drag orbits,
// home -> overview where one-finger drag orbits and two-finger drag pans. Usage: node review/r6-touch-check.mjs <out> [url]
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';
const out = process.argv[2] || 'review/r6hw'; mkdirSync(out, { recursive: true });
const url = (process.argv[3] || 'https://noel.yan.io.vn/') + '?debug';
const b = await chromium.launch({ headless: false, args: ['--use-angle=d3d11', '--ignore-gpu-blocklist'] });
const res = []; const errors = [];
const check = (n, ok, d = '') => { res.push(ok); console.log((ok ? 'PASS ' : 'FAIL ') + n + (d ? '  ' + d : '')); };
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
const p = await ctx.newPage();
p.on('pageerror', e => errors.push(e.message)); p.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
const cdp = await ctx.newCDPSession(p);
const touch = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y], id) => ({ x, y, id, radiusX: 8, radiusY: 8, force: 1 })) });
const tap = async (x, y) => { await touch('touchStart', [[x, y]]); await touch('touchEnd', []); };
async function gesture(from, to, steps = 16) { await touch('touchStart', from); for (let i = 1; i <= steps; i++) { await touch('touchMove', from.map(([x, y], k) => [x + (to[k][0] - x) * i / steps, y + (to[k][1] - y) * i / steps])); await new Promise(r => setTimeout(r, 16)); } await touch('touchEnd', []); }
const cam = () => p.evaluate(() => { const { app } = window.review; const c = app.camera.position; return { x: +c.x.toFixed(2), y: +c.y.toFixed(2), z: +c.z.toFixed(2), d: +app.nav.distance.toFixed(2), rot: +app.village.big.rotation.y.toFixed(2), f: app.nav.focus.toArray().map(v => +v.toFixed(2)) }; });
const items = () => p.evaluate(() => window.review.state.items.length);
await p.goto(url); await p.locator('[data-action="enter"]').waitFor({ state: 'visible', timeout: 60000 });
const e = await p.locator('[data-action="enter"]').boundingBox(); await tap(e.x + e.width / 2, e.y + e.height / 2);
await p.waitForFunction(() => document.body.classList.contains('inside') && !window.review.app.nav.flying, null, { timeout: 30000 });
await p.waitForTimeout(800);
const c0 = await cam(); console.log('close-up', JSON.stringify(c0));
check('step chip visible after dive', await p.locator('[data-action="step"]').isVisible());
// Tap points on the tree, the user way: tap at screen spots around the trunk line.
const pts = await p.evaluate(() => { const { app, ui } = window.review; const s = app.village.surfaces.get('square-fir');
  const sc = (x, y, z) => ui.pointOnScreen(s.anchor.localToWorld(s.anchor.position.clone().set(x, y, z)));
  const out = []; for (const [f, a] of [[.3, -.3], [.5, .3], [.25, .5], [.65, -.1], [.4, -.5], [.55, .1], [.35, .15], [.6, .4], [.2, -.1], [.45, -.2]]) { const y = s.base + (s.tip - s.base) * f, r = s.radiusAt(y, a) * .8; const q = sc(r * Math.sin(a), y, r * Math.cos(a)); out.push([q.x, q.y]); } return out; });
let hung = 0;
for (const [i, pt] of pts.entries()) { const n0 = await items(); await tap(...pt); await p.waitForTimeout(i < 3 ? 700 : 350); if (await items() > n0) hung++; if (i === 0) await p.screenshot({ path: `${out}/1-first-hang.png` }); }
check('taps on the tree hang ornaments', hung >= 8, `${hung}/${pts.length} taps hung`);
const kinds = await p.evaluate(() => new Set(window.review.state.items.map(o => o.kind)).size);
check('auto-variety gives several kinds', kinds >= 4, `${kinds} kinds`);
await p.waitForTimeout(1200);
// R7: lights step — one swipe across the tree wraps and switches on the fairy lights.
const lightsStep = await p.locator('[data-action="skip-lights"]').isVisible().catch(() => false);
check('R7 lights step appears after the taps', lightsStep);
await p.screenshot({ path: `${out}/1b-lights-hint.png` });
const lane = await p.evaluate(() => { const { app, ui } = window.review; const s = app.village.surfaces.get('square-fir');
  const y = s.base + (s.tip - s.base) * .35, r = s.radiusAt(y, 0) * .7; const a = ui.pointOnScreen(s.anchor.localToWorld(s.anchor.position.clone().set(-r, y, r * .3))), c = ui.pointOnScreen(s.anchor.localToWorld(s.anchor.position.clone().set(r, y, r * .3))); return [a.x, a.y, c.x, c.y]; });
const strokes0 = await p.evaluate(() => window.review.state.strokes.length);
await gesture([[lane[0], lane[1]]], [[lane[2], lane[3] - 40]], 14); await p.waitForTimeout(2600);
check('swipe across the tree wraps the lights', await p.evaluate(() => window.review.state.strokes.length) > strokes0, `lane ${lane.map(Math.round)}`);
await p.screenshot({ path: `${out}/1c-lights-on.png` });
const starVisible = await p.locator('[data-action="floating-star"]').isVisible().catch(() => false);
check('star floats in after 8 items', starVisible);
await p.screenshot({ path: `${out}/2-star.png` });
if (starVisible) { const s = await p.locator('[data-action="floating-star"]').boundingBox(); await tap(s.x + s.width / 2, s.y + s.height / 2); await p.waitForTimeout(2500); }
check('finale pill appears after the star', await p.locator('[data-action="finale"]').filter({ visible: true }).count() > 0);
// Swipe horizontally on empty sky beside the tree = turntable.
const r0 = (await cam()).rot; await gesture([[30, 300]], [[250, 300]], 18); await p.waitForTimeout(1500);
const c1 = await cam(); check('horizontal swipe turns the tree', Math.abs(c1.rot - r0) > .5, `rot ${r0} -> ${c1.rot}, cam moved ${Math.hypot(c1.x - c0.x, c1.z - c0.z).toFixed(2)}`);
await p.screenshot({ path: `${out}/3-turned.png` });
// Vertical drag still tilts the camera.
await gesture([[40, 250]], [[40, 600]], 18); await p.waitForTimeout(1500); const c2 = await cam();
check('vertical drag tilts the camera', Math.abs(c2.y - c1.y) > .3, `y ${c1.y} -> ${c2.y}`);
// Pinch in close-up.
await gesture([[170, 400], [220, 420]], [[90, 330], [300, 500]], 18); await p.waitForTimeout(1500); const c3 = await cam();
check('pinch zooms in on the tree', c3.d < c2.d * .85, `${c2.d} -> ${c3.d}`);
// Home -> overview, then one-finger drag orbits and two-finger drag pans.
const h = await p.locator('[data-action="home"]').filter({ visible: true }).first().boundingBox(); await tap(h.x + h.width / 2, h.y + h.height / 2);
await p.waitForTimeout(2500); const c4 = await cam(); check('home flies out to the overview', c4.d > c0.d * 1.5, `d ${c4.d}`);
await gesture([[90, 250]], [[300, 250]], 20); await p.waitForTimeout(1500); const c5 = await cam();
check('overview: one-finger drag orbits', Math.hypot(c5.x - c4.x, c5.z - c4.z) > 1, JSON.stringify(c5));
await gesture([[150, 400], [240, 400]], [[150, 250], [240, 250]], 16); await p.waitForTimeout(1500); const c6 = await cam();
check('overview: two-finger drag pans', Math.hypot(c6.f[0] - c5.f[0], c6.f[2] - c5.f[2]) > .3, `${c5.f} -> ${c6.f}`);
await p.screenshot({ path: `${out}/4-overview.png` });
const fps = await p.evaluate(() => new Promise(r => { let n = 0; const t0 = performance.now(); (function f() { n++; if (performance.now() - t0 < 2000) requestAnimationFrame(f); else r(Math.round(n / 2)); })(); }));
check('fps on hardware GL', fps >= 45, `${fps} fps`);
check('no console or page errors', errors.length === 0, errors.slice(0, 3).join(' | '));
console.log(`\n${res.filter(Boolean).length}/${res.length} passed`); await b.close();
