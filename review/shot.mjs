import { chromium } from 'playwright';
const out = process.argv[2];
const b = await chromium.launch({ args: ['--use-angle=swiftshader','--enable-unsafe-swiftshader'] });
const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
const errs = []; p.on('console', m => { if (m.type()==='error'||m.type()==='warning') errs.push(m.type()+': '+m.text()); }); p.on('pageerror', e => errs.push('pageerror: '+e.message));
await p.goto('http://localhost:4317/'); await p.waitForTimeout(6000);
await p.screenshot({ path: out+'/c-0.png' });
for (const k of ['1','2','3','4']) { await p.keyboard.press(k); }
await p.waitForTimeout(5000);
await p.screenshot({ path: out+'/c-1.png' });
console.log(errs.slice(0,10).join('\n') || 'no console errors');
await b.close();
