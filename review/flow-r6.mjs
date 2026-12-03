import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {chromium} from 'playwright';

const dist=new URL('../dist/',import.meta.url);
const types={js:'text/javascript',css:'text/css',html:'text/html',webp:'image/webp'};
const server=createServer(async(req,res)=>{
  try{
    const path=new URL(req.url,'http://localhost').pathname.slice(1)||'index.html';
    if(!/^[\w./-]+$/.test(path)||path.includes('..'))throw Error();
    res.setHeader('Content-Type',types[path.split('.').at(-1)]||'application/octet-stream');
    res.end(await readFile(new URL(path,dist)));
  }catch{res.writeHead(404);res.end();}
});
await new Promise(done=>server.listen(0,'127.0.0.1',done));
const origin='http://127.0.0.1:'+server.address().port;
let browser;
const errors=[];
try{
  browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  async function mobile(){
    const ctx=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1});
    await ctx.route('**/*',route=>new URL(route.request().url()).origin===origin?route.continue():route.abort());
    const p=await ctx.newPage();p.setDefaultTimeout(90000);
    p.on('pageerror',e=>{errors.push(e.message);console.error(e.message);});
    p.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
    // Hold the next painted game frame for a screenshot. Input and the combo clock stay real.
    await p.addInitScript(()=>{
      const raf=window.requestAnimationFrame.bind(window);
      window.requestAnimationFrame=fn=>raf(function frame(t){
        if(window.holdFrame)raf(frame);else fn(t);
      });
    });
    return p;
  }
  let p=await mobile();
  const wait=fn=>p.waitForFunction(fn,null,{timeout:90000});
  async function tap(action){
    const b=p.locator('[data-action="'+action+'"]').filter({visible:true});await b.waitFor();
    const r=await b.boundingBox();await p.touchscreen.tap(r.x+r.width/2,r.y+r.height/2);
  }
  async function shot(name,settleFrames=1){
    await p.evaluate(remaining=>new Promise(done=>{
      const {app}=review,previous=app.frame;
      app.frame=()=>{previous();if(--remaining>0)return;app.frame=previous;window.holdFrame=true;done();};
    }),settleFrames);
    try{
      assert.deepEqual(errors,[]);
      assert.equal(await p.evaluate(()=>review.app.renderer.getContext().isContextLost()),false);
      await p.screenshot({path:fileURLToPath(new URL('r6-'+name+'.png',import.meta.url))});
    }finally{await p.evaluate(()=>window.holdFrame=false);}
  }
  await p.goto(origin+'/?debug');await p.waitForSelector('body.ready');await tap('enter');
  await wait(()=>document.body.classList.contains('inside')&&!review.app.nav.flying);
  const points=await p.evaluate(()=>{
    const s=review.app.village.surfaces.get('square-fir');
    const screen=(x,y,z)=>review.ui.pointOnScreen(s.anchor.localToWorld(s.anchor.position.clone().set(x,y,z)));
    const base=screen(0,0,0),tip=screen(0,s.tip,0);
    const height=(base.y-tip.y)/innerHeight;
    if(height<.59||height>.77||tip.y<65||base.y>innerHeight-66)throw Error('Tree framing '+JSON.stringify({height,base,tip}));
    return [[.3,-.38],[.5,.32],[.23,.50],[.70,-.16],[.40,-.54],[.57,-.35],[.33,.12],[.64,.39]].map(([f,a])=>{
      const y=s.base+(s.tip-s.base)*f,r=s.radiusAt(y,a);
      const pos=screen(r*Math.sin(a),y,r*Math.cos(a));
      if(review.app.editor.hit(pos.x,pos.y)?.surface!==s)throw Error('Obscured branch');
      return [pos.x,pos.y];
    });
  });
  await shot('1-closeup-step1');
  const miss=await p.evaluate(()=>{
    for(let y=220;y<740;y+=8)for(const x of [8,16,26,364,374,382]){
      const host=review.app.editor.hit(x,y)?.surface;
      if(host?.type==='tree'&&host.id!=='square-fir')return [x,y];
    }
    return [32,146];
  });
  await p.touchscreen.tap(...miss);
  assert.equal(await p.locator('.tap-glint').textContent(),'✧');
  assert.equal(await p.evaluate(()=>review.state.items.length),0);
  await p.touchscreen.tap(...points[0]);await wait(()=>review.state.items.length===1);
  await shot('2-hang-burst',2);
  for(const point of points.slice(1,5))await p.touchscreen.tap(...point);
  await wait(()=>review.state.items.length===5&&[...document.querySelectorAll('.tap-glint')].some(el=>/^x[4-9]/.test(el.textContent)));
  await shot('3-combo',2);
  for(const point of points.slice(5))await p.touchscreen.tap(...point);
  await wait(()=>review.state.items.length===8&&document.querySelector('[data-action=floating-star]').hidden===false);
  assert.ok((await p.evaluate(()=>new Set(review.state.items.map(o=>o.kind)).size))>=5);
  await shot('4-star-arrives');await tap('floating-star');
  await wait(()=>review.app.performance.eligible());await shot('5-star-on-top');

  const cdp=await p.context().newCDPSession(p);
  async function touch(type,x){await cdp.send('Input.dispatchTouchEvent',{type,touchPoints:x==null?[]:[{x,y:246}]});}
  await touch('touchStart',24);
  for(const x of [54,100,150,201,251,252])await touch('touchMove',x);
  await touch('touchEnd');await wait(()=>review.app.village.big.rotation.y>1.9);
  await shot('7-turntable');
  await tap('finale');await p.locator('[data-mode=explore]').waitFor();await shot('6-after-finale-card');
  await tap('share-friends');
  await p.getByLabel('Gửi tới (tên)').fill('Ánh Mai');
  await p.evaluate(()=>Object.defineProperty(navigator,'share',{value:async({url})=>window.sent=url,configurable:true}));
  await tap('send-link');const url=await p.evaluate(()=>window.sent);
  assert.equal(new URLSearchParams(new URL(url).hash.slice(1)).get('to'),'Ánh Mai');
  assert.equal(await p.evaluate(()=>JSON.stringify(localStorage).includes('Ánh Mai')),false);
  await tap('close-panel');await tap('finale');await tap('skip-finale');await tap('explore');
  await wait(()=>!review.app.nav.flying&&Math.abs(review.app.nav.distance-review.app.nav.overview)<.1);
  await p.reload();await p.waitForSelector('body.ready');await tap('enter');
  await wait(()=>document.body.classList.contains('inside')&&!review.app.nav.flying);
  assert.equal(await p.locator('[data-action=step]').isVisible(),false);
  assert.equal(await p.evaluate(()=>review.state.items.length),9);
  await p.context().close();

  p=await mobile();const share=new URL(url);share.search='?debug';await p.goto(share.href);
  await wait(()=>window.review?.app.performance.completed);
  assert.equal(await p.locator('.dedication').innerText(),'Gửi Ánh Mai 🎄');
  await tap('close-panel');await shot('8-viewer-name');
  assert.equal(await p.evaluate(()=>localStorage.getItem('noel-village-2')),null);
  assert.deepEqual(errors,[]);console.log('R6 passed · eight touch hangs, combo, star, turntable, finale, restore, named viewer · 8 screenshots');
}finally{await browser?.close();server.close();}
