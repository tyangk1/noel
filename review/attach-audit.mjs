// Measures whether tree ornaments actually sit on branches: for every rendered ornament instance,
// compare its distance from the trunk with the needle silhouette radius at that height and angle.
// Usage: node review/attach-audit.mjs <outDir> [url]
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';
const out = process.argv[2] || 'review/live'; mkdirSync(out, { recursive: true });
const url = (process.argv[3] || 'https://noel.yan.io.vn/') + '?debug';
const b = await chromium.launch({ headless: false, args: ['--use-angle=d3d11', '--ignore-gpu-blocklist'] });
const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true })).newPage();
await p.goto(url); await p.locator('[data-action="enter"]').waitFor({ state: 'visible', timeout: 60000 });
await p.locator('[data-action="enter"]').click({ force: true }); await p.waitForTimeout(7000);
await p.mouse.click(195, 140); await p.waitForTimeout(500);
if (!(await p.locator('[data-action="auto-sprinkle"]').isVisible())) await p.locator('[data-action="ornaments"]').click({ force: true });
// Mix of kinds: baubles, candy canes, birds, bells.
for (const k of ['bauble', 'cane', 'bird', 'bell', 'drop']) {
  await p.locator(`[data-action="${k}"]`).click({ force: true }); await p.waitForTimeout(200);
  await p.locator('[data-action="auto-sprinkle"]').click({ force: true }); await p.waitForTimeout(700);
}
const report = await p.evaluate(() => {
  const { app, state } = window.review; const T = app.scene.constructor; // THREE namespace not exposed; use matrices only
  const s = app.village.surfaces.get('square-fir'), anchor = s.anchor;
  const inv = anchor.matrixWorld.clone().invert();
  const height = s.tip * anchor.getWorldScale(anchor.position.clone()).y;
  const dia = height / 22;
  const ids = new Set(state.items.filter(o => o.parent === 'square-fir').map(o => o.id));
  const per = new Map();
  app.scene.traverse(o => {
    if (!o.isInstancedMesh || !o.userData.ids) return;
    const m = o.matrix.clone();
    for (let i = 0; i < o.count; i++) {
      const id = o.userData.ids[i]; if (!ids.has(id)) continue;
      o.getMatrixAt(i, m); m.premultiply(o.parent.matrixWorld);
      const pos = anchor.position.clone().setFromMatrixPosition(m).applyMatrix4(inv);
      const a = Math.atan2(pos.x, pos.z), r = Math.hypot(pos.x, pos.z), shell = s.radiusAt(pos.y, a);
      const gap = r - shell; // >0 outside the needle silhouette, <0 inside
      const prev = per.get(id); if (!prev || Math.abs(gap) < Math.abs(prev.gap)) per.set(id, { gap, y: pos.y });
    }
  });
  const gaps = [...per.values()].map(v => v.gap * anchor.getWorldScale(anchor.position.clone()).x / dia);
  gaps.sort((x, y) => x - y);
  const q = f => +gaps[Math.min(gaps.length - 1, Math.floor(f * gaps.length))].toFixed(2);
  return { items: ids.size, measured: gaps.length, minGap: q(0), p10: q(.1), median: q(.5), p90: q(.9), maxGap: q(.999),
    floatingOver1Dia: gaps.filter(g => g > 1).length, buriedUnderMinus1Dia: gaps.filter(g => g < -1).length };
});
console.log('gap from needle silhouette, in bauble diameters (0 = on the branch tips):');
console.log(JSON.stringify(report, null, 1));
// Close-ups from three angles.
await p.evaluate(() => { window.review.app.focusOn('square-fir'); });
await p.waitForTimeout(2500);
for (const [i, dx] of [[1, 0], [2, 140], [3, -140]]) {
  if (dx) { await p.mouse.move(195, 300); await p.mouse.down(); await p.mouse.move(195 + dx, 300, { steps: 12 }); await p.mouse.up(); await p.waitForTimeout(1800); }
  await p.mouse.move(195, 380); for (let k = 0; k < 4; k++) { await p.mouse.wheel(0, -250); await p.waitForTimeout(150); }
  await p.waitForTimeout(1500);
  await p.screenshot({ path: `${out}/attach-${i}.png` });
}
await b.close();
