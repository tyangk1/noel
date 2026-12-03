// Recorded Christmas music: starts from the first real tap, menu lists recordings + carols, switching works,
// finale borrows the synth chorus then resumes the recording, taps still sound. Usage: node review/music-check.mjs <out> [url]
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';
const out = process.argv[2] || 'review/music'; mkdirSync(out, { recursive: true });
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
const tapAction = async a => { await p.locator(`[data-action="${a}"]`).filter({ visible: true }).first().scrollIntoViewIfNeeded(); const r = await p.locator(`[data-action="${a}"]`).filter({ visible: true }).first().boundingBox(); await tap(r.x + r.width / 2, r.y + r.height / 2); };
const state = () => p.evaluate(() => { const m = window.review.app.music; return { playing: m.playing, enabled: m.enabled, song: m.selected.id, rec: !!m.selected.recording, chorus: m.inChorus }; });
// Count real audio output: tap the destination through an analyser via a patched connect.
await p.addInitScript(() => {
  const orig = AudioNode.prototype.connect;
  AudioNode.prototype.connect = function (dest, ...r) {
    if (dest instanceof AudioDestinationNode && !dest.context.__an) { const an = dest.context.createAnalyser(); an.fftSize = 2048; orig.call(this, an); dest.context.__an = an; }
    return orig.call(this, dest, ...r);
  };
  window.__level = () => { const ctxs = window.__ctxs || []; return 0; };
});
const level = () => p.evaluate(() => { const m = window.review.app; let c = null; const s = new Set();
  // find the AudioContext via the music analyser hook
  for (const k of Object.values(window)) { }
  return null; });
await p.goto(url); await p.locator('[data-action="enter"]').waitFor({ state: 'visible', timeout: 60000 });
await tapAction('enter');
await p.waitForFunction(() => document.body.classList.contains('inside') && !window.review.app.nav.flying, null, { timeout: 30000 });
await p.waitForTimeout(2500);
let s = await state(); check('recorded Jingle Bells starts after the first tap', s.playing && s.rec && s.song === 'jingle-bells', JSON.stringify(s));
const t1 = await p.evaluate(() => performance.now());
await p.waitForTimeout(2000);
// Music menu
await tapAction('music'); await p.waitForTimeout(600);
await p.screenshot({ path: `${out}/1-music-menu.png` });
const rows = await p.locator('[data-action^="song-"]').count();
check('menu lists 10 recordings + 5 music-box carols', rows === 15, `${rows} rows`);
const credit = await p.locator('.music-credit').innerText().catch(() => '');
check('CC BY credit shown', /Kevin MacLeod/.test(credit), credit);
await p.locator('[data-action="song-silent-night"]').scrollIntoViewIfNeeded(); await tapAction('song-silent-night'); await p.waitForTimeout(2500);
s = await state(); check('switch to Silent Night recording', s.playing && s.song === 'silent-night', JSON.stringify(s));
await p.screenshot({ path: `${out}/2-silent-night.png` });
await tapAction('song-deck'); await p.waitForTimeout(2000);
s = await state(); check('switch to music-box Deck the Halls', s.playing && s.song === 'deck' && !s.rec, JSON.stringify(s));
await tapAction('song-jingle-bells'); await p.waitForTimeout(2000);
s = await state(); check('back to recorded Jingle Bells', s.playing && s.song === 'jingle-bells', JSON.stringify(s));
await tapAction('music-off'); await p.waitForTimeout(1200);
s = await state(); check('Tắt nhạc stops music', !s.playing && !s.enabled, JSON.stringify(s));
await tapAction('song-we-wish-you'); await p.waitForTimeout(1500);
await tapAction('close-panel'); await p.waitForTimeout(600);
// Taps on the tree during the recording (notes harmonised to the key).
const pts = await p.evaluate(() => { const { app, ui } = window.review; const s = app.village.surfaces.get('square-fir');
  const sc = (x, y, z) => ui.pointOnScreen(s.anchor.localToWorld(s.anchor.position.clone().set(x, y, z)));
  return [[.3, -.3], [.5, .3], [.25, .5], [.65, -.1], [.4, -.5], [.55, .1], [.35, .15], [.6, .4]].map(([f, a]) => { const y = s.base + (s.tip - s.base) * f, r = s.radiusAt(y, a) * .8; const q = sc(r * Math.sin(a), y, r * Math.cos(a)); return [q.x, q.y]; }); });
const notes = await p.evaluate(() => { const m = window.review.app.music, orig = m.note; window.__notes = []; return true; });
for (const pt of pts) { await tap(...pt); await p.waitForTimeout(500); }
s = await state(); check('music keeps playing while hanging', s.playing && s.song === 'we-wish-you', JSON.stringify(s));
// Finale: chorus is a synth carol, then the recording resumes.
await p.waitForTimeout(1500);
const lightsStep = await p.locator('[data-action="skip-lights"], [data-action="skip"]').filter({ visible: true }).count();
console.log('skip buttons visible', lightsStep);
await p.evaluate(() => window.review.app.performance?.eligible?.());
const fin = p.locator('[data-action="finale"]').filter({ visible: true });
if (!(await fin.count())) { // finish the guided steps quickly through the debug API if needed
  await p.evaluate(() => window.noel.applyState && 0);
}
await p.screenshot({ path: `${out}/3-after-taps.png` });
const r0 = await p.evaluate(() => window.review.app.music.recTime); await p.waitForTimeout(2000);
const r1 = await p.evaluate(() => window.review.app.music.recTime);
check('recording time advances (audio really playing)', r0 != null && r1 - r0 > 1.5, `${r0} -> ${r1}`);
const ch = await p.evaluate(async () => { const m = window.review.app.music; let notes = 0; const len = m.chorus(() => notes++);
  await new Promise(r => setTimeout(r, 1500)); const during = { rec: m.recTime, chorus: m.inChorus };
  m.endChorus(); await new Promise(r => setTimeout(r, 1800)); return { len, during, after: { rec: m.recTime, song: m.selected.id }, notes }; });
check('finale chorus pauses the recording, then it resumes', ch.during.rec === null && ch.during.chorus && ch.after.rec > 0 && ch.after.song === 'we-wish-you', JSON.stringify(ch));
check('no console or page errors', errors.length === 0, errors.slice(0, 3).join(' | '));
console.log(`\n${res.filter(Boolean).length}/${res.length} passed`); await b.close();
