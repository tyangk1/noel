// Real touch gestures through Chrome DevTools touch events (pointerType "touch", multi-finger):
// one-finger orbit, two-finger pinch zoom in/out, two-finger pan, double-tap fly-to, home button,
// plus desktop mouse drag + wheel. Camera state is read through ?debug only to measure the result.
// Usage: node review/gesture-test.mjs <outDir> [url]
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';
const out = process.argv[2] || 'review/live'; mkdirSync(out, { recursive: true });
const url = (process.argv[3] || 'https://noel.yan.io.vn/') + '?debug';
const b = await chromium.launch({ headless: false, args: ['--use-angle=d3d11', '--ignore-gpu-blocklist'] });
const results = []; const errors = [];
const check = (n, ok, d = '') => { results.push(ok); console.log((ok ? 'PASS ' : 'FAIL ') + n + (d ? '  ' + d : '')); };

async function phone() {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const p = await ctx.newPage();
  p.on('pageerror', e => errors.push(e.message)); p.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  const cdp = await ctx.newCDPSession(p);
  await p.goto(url); await p.locator('[data-action="enter"]').waitFor({ state: 'visible', timeout: 60000 });
  return { p, cdp };
}
const touch = (cdp, type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y], id) => ({ x, y, id, radiusX: 8, radiusY: 8, force: 1 })) });
async function gesture(cdp, from, to, steps = 16) {
  await touch(cdp, 'touchStart', from);
  for (let i = 1; i <= steps; i++) {
    await touch(cdp, 'touchMove', from.map(([x, y], k) => [x + (to[k][0] - x) * i / steps, y + (to[k][1] - y) * i / steps]));
    await new Promise(r => setTimeout(r, 16));
  }
  await touch(cdp, 'touchEnd', []);
}
const cam = p => p.evaluate(() => { const { app } = window.review; const c = app.camera.position; return { x: +c.x.toFixed(2), y: +c.y.toFixed(2), z: +c.z.toFixed(2), d: +app.nav.distance.toFixed(2), mode: app.nav.mode }; });
const settle = p => p.waitForTimeout(1600);

const { p, cdp } = await phone();
// Enter with a real tap.
const enter = await p.locator('[data-action="enter"]').boundingBox();
await touch(cdp, 'touchStart', [[enter.x + enter.width / 2, enter.y + enter.height / 2]]); await touch(cdp, 'touchEnd', []);
await p.waitForTimeout(7000);
await touch(cdp, 'touchStart', [[195, 150]]); await touch(cdp, 'touchEnd', []); await p.waitForTimeout(600); // dismiss guide
// Close any open tray so drags start on the world.
const c0 = await cam(p); console.log('start', JSON.stringify(c0));
await p.screenshot({ path: `${out}/g-0-start.png` });

// 1. One-finger orbit (horizontal drag on empty sky).
await gesture(cdp, [[90, 250]], [[300, 250]], 20); await settle(p);
const c1 = await cam(p);
check('one-finger drag orbits the camera', Math.hypot(c1.x - c0.x, c1.z - c0.z) > 1, JSON.stringify(c1));
await p.screenshot({ path: `${out}/g-1-orbit.png` });

// 2. Pinch out = zoom in.
await gesture(cdp, [[170, 400], [220, 420]], [[90, 330], [300, 500]], 20); await settle(p);
const c2 = await cam(p);
check('pinch out zooms in', c2.d < c1.d * 0.8, `distance ${c1.d} -> ${c2.d}`);
await p.screenshot({ path: `${out}/g-2-pinch-in.png` });

// 3. Pinch hard many times = hit the minimum distance, nothing clipped.
for (let i = 0; i < 4; i++) { await gesture(cdp, [[180, 400], [210, 410]], [[40, 250], [350, 560]], 14); await p.waitForTimeout(400); }
await settle(p); const c3 = await cam(p);
check('zoom-in stops at a minimum distance', c3.d > 0.25, `distance ${c3.d}`);
await p.screenshot({ path: `${out}/g-3-zoom-max.png` });

// 4. Pinch in = zoom out.
for (let i = 0; i < 3; i++) { await gesture(cdp, [[40, 250], [350, 560]], [[180, 400], [210, 410]], 14); await p.waitForTimeout(300); }
await settle(p); const c4 = await cam(p);
check('pinch in zooms out', c4.d > c3.d * 1.5, `distance ${c3.d} -> ${c4.d}`);

// 5. Two-finger pan moves the focus.
const f0 = await p.evaluate(() => window.review.app.nav.focus.toArray().map(v => +v.toFixed(2)));
await gesture(cdp, [[150, 400], [240, 400]], [[150, 250], [240, 250]], 16); await settle(p);
const f1 = await p.evaluate(() => window.review.app.nav.focus.toArray().map(v => +v.toFixed(2)));
check('two-finger drag pans', Math.hypot(f1[0] - f0[0], f1[2] - f0[2]) > 0.3, `${f0} -> ${f1}`);

// 6. Orbit vertical limits: drag down/up hard, camera never under the ground.
await gesture(cdp, [[195, 200]], [[195, 700]], 20); await settle(p); const lo = await cam(p);
await gesture(cdp, [[195, 700]], [[195, 120]], 20); await settle(p); const hi = await cam(p);
check('vertical orbit stays above the ground', lo.y > 0.3 && hi.y > 0.3, `y ${lo.y} / ${hi.y}`);

// 7. Home button flies back to the overview.
const home = await p.locator('[data-action="home"]').filter({ visible: true }).first().boundingBox();
await touch(cdp, 'touchStart', [[home.x + home.width / 2, home.y + home.height / 2]]); await touch(cdp, 'touchEnd', []);
await p.waitForTimeout(2500); const c7 = await cam(p);
check('home returns to the overview distance', Math.abs(c7.d - c0.d) / c0.d < 0.15, `distance ${c7.d} vs start ${c0.d}`);

// 8. Double-tap on the cottage flies to it (focus moves).
const target = await p.evaluate(() => { const { app, ui } = window.review; const s = app.village.surfaces.get('cottage') || [...app.village.surfaces.values()].find(s => s.house === 'cottage'); const v = s.object.getWorldPosition(app.camera.position.clone()); return ui.pointOnScreen(v); });
const fBefore = await p.evaluate(() => window.review.app.nav.focus.toArray());
for (let k = 0; k < 2; k++) { await touch(cdp, 'touchStart', [[target.x, target.y]]); await touch(cdp, 'touchEnd', []); await p.waitForTimeout(120); }
await p.waitForTimeout(2500);
const fAfter = await p.evaluate(() => window.review.app.nav.focus.toArray());
check('double-tap flies the camera to the tapped object', Math.hypot(fAfter[0] - fBefore[0], fAfter[2] - fBefore[2]) > 0.5);
await p.screenshot({ path: `${out}/g-8-doubletap.png` });

// 9. Page itself never scrolls or zooms (iOS rubber band / pinch-zoom of the page).
const vp = await p.evaluate(() => ({ sx: scrollX, sy: scrollY, scale: visualViewport.scale }));
check('page does not scroll or zoom', vp.sx === 0 && vp.sy === 0 && vp.scale === 1, JSON.stringify(vp));

// 10. Desktop: mouse drag orbit + wheel zoom.
const ctx2 = await b.newContext({ viewport: { width: 1280, height: 800 } }); const d = await ctx2.newPage();
d.on('pageerror', e => errors.push(e.message));
await d.goto(url); await d.locator('[data-action="enter"]').waitFor({ state: 'visible', timeout: 60000 });
await d.locator('[data-action="enter"]').click({ force: true }); await d.waitForTimeout(7000); await d.mouse.click(640, 120); await d.waitForTimeout(500);
const k0 = await cam(d);
await d.mouse.move(300, 200); await d.mouse.down(); await d.mouse.move(800, 200, { steps: 20 }); await d.mouse.up(); await settle(d);
const k1 = await cam(d);
for (let i = 0; i < 6; i++) { await d.mouse.move(640, 400); await d.mouse.wheel(0, -300); await d.waitForTimeout(120); }
await settle(d); const k2 = await cam(d);
check('desktop mouse drag orbits', Math.hypot(k1.x - k0.x, k1.z - k0.z) > 1);
check('desktop wheel zooms in', k2.d < k1.d * 0.8, `${k1.d} -> ${k2.d}`);

check('no console or page errors', errors.length === 0, errors.slice(0, 3).join(' | '));
console.log(`\n${results.filter(Boolean).length}/${results.length} passed`);
await b.close();
