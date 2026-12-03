import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile,writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {chromium} from 'playwright';

// Serve the production build on loopback. No CDN, downloads or running dev server required.
const dist=new URL('../dist/',import.meta.url),out=new URL('./',import.meta.url);
const mime={js:'text/javascript',html:'text/html',css:'text/css',webp:'image/webp'};
const server=createServer(async(req,res)=>{
  try{
    const path=new URL(req.url,'http://localhost').pathname.slice(1)||'index.html';
    if(!/^[\w./-]+$/.test(path)||path.includes('..'))throw Error();
    const bytes=await readFile(new URL(path,dist));
    res.writeHead(200,{'Content-Type':mime[path.split('.').at(-1)]});res.end(bytes);
  }catch{res.writeHead(404);res.end();}
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const origin='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const errors=[];
async function fresh(){
  const ctx=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1});
  const p=await ctx.newPage();p.setDefaultTimeout(90000);
  await p.clock.setFixedTime(new Date('2026-12-09T17:05:00Z'));
  p.on('pageerror',e=>{errors.push(e.message);console.error(e.message);});
  p.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.error(m.text().slice(0,200));}});
  return p;
}
let page=await fresh();
const action=k=>page.locator('[data-action="'+k+'"]');
const press=k=>action(k).filter({visible:true}).tap({force:true});
const frames=()=>page.evaluate(()=>new Promise(resolve=>{
  const app=review.app,previous=app.frame;let left=2;
  app.frame=()=>{previous?.();if(!--left){app.frame=previous;resolve();}};
}));
async function focus(id){
  await page.evaluate(id=>{review.app.focusOn(id);review.app.nav.update(2);},id);await frames();
}
async function tapHost(id){
  const p=await page.evaluate(id=>{
    const {app,ui}=review,s=app.village.surfaces.get(id),v=app.nav.focus.clone().set(0,0,0);
    const center=ui.pointOnScreen(s.type==='tree'?s.anchor.localToWorld(v.set(0,s.tip*.55,0)):s.object.localToWorld(v));
    for(const d of [0,8,-8,16,-16,24,-24,36,-36,50,-50])for(const dx of [0,8,-8,18,-18,35,-35]){
      const x=center.x+dx,y=center.y+d;
      if(x<1||y<1||x>=innerWidth||y>=innerHeight||document.elementFromPoint(x,y)?.id!=='world')continue;
      if(app.editor.hit(x,y)?.surface.id===id&&(id.startsWith('@')||app.editor.pick(x,y)==null))return {x,y};
    }
    throw Error('No exposed hit for '+id+' near '+JSON.stringify(center));
  },id);
  await page.touchscreen.tap(p.x,p.y);
}
async function shot(name){
  await frames();assert.deepEqual(errors,[]);
  assert.equal(await page.evaluate(()=>review.app.renderer.getContext().isContextLost()),false);
  await page.screenshot({path:fileURLToPath(new URL('r4b-'+name+'.png',out))});console.log(name);
}
async function pose(id){
  await focus(id);await tapHost(typeof id==='number'?'@'+id:id);
  await press(['santa','cat'].includes(id)||typeof id==='number'?'wardrobe':'tree-style');
  await page.waitForSelector('.fit-row');
}
async function squareItems(){
  return page.evaluate(()=>{
    const {app}=review,v=app.nav.focus.clone().set(0,1,0),s=app.village.surfaces.get('square');
    function put(kind,x,z){assertPlace(app.editor.place(kind,0,{surface:s,normal:v,point:v.clone().set(x,.29,z)}));return review.state.items.at(-1).id;}
    function assertPlace(ok){if(!ok)throw Error('Could not place prop');}
    return [put('snowman',1.6,3.18),put('pine',-1.68,3.05)];
  });
}
async function composite(a,b){
  const data=await page.evaluate(async images=>{
    const c=document.createElement('canvas');c.width=780;c.height=844;
    const ctx=c.getContext('2d');
    for(const [i,data] of images.entries()){const im=new Image();im.src=data;await im.decode();ctx.drawImage(im,i*390,0);}
    return c.toDataURL().split(',')[1];
  },[a,b].map(buf=>'data:image/png;base64,'+buf.toString('base64')));
  await writeFile(new URL('r4b-3-cat-snowman.png',out),Buffer.from(data,'base64'));
}
try{
  await page.goto(origin+'/?debug');await page.waitForSelector('body.ready');
  await press('enter');await press('enter');await page.waitForSelector('#guide .palm');
  await shot('6-guide');await page.touchscreen.tap(120,480);
  await page.waitForSelector('#guide',{state:'detached'});
  await press('day-night');
  await focus('square-fir');await press('ornaments');await press('auto-sprinkle');await press('ornaments');
  await pose('square-fir');
  for(const [i,name] of ['classic','frosted','pink','golden'].entries()){
    await press('tree-style-'+name);if(i===2)await press('fullness-slim');
    if(i===3)await press('fullness-full');
    await shot('1'+String.fromCharCode(97+i)+'-tree-styles');
  }
  await press('close-panel');
  await focus('cottage');await page.waitForFunction(()=>!review.app.village.cottage.front.visible);
  await pose('santa');await press('hat-elf');await press('scarf-striped');await press('sack');
  await shot('2-santa-wardrobe');await press('close-panel');
  await pose('cat');await press('bow-gold');await press('antlers');await press('scarf');
  await page.waitForFunction(()=>Math.abs(review.app.village.cat.root.children[0].rotation.z-Math.PI*2)<.001);await frames();
  const cat=await page.screenshot();await press('close-panel');
  await pose('indoor-fir');await press('tree-style-pink');await press('close-panel');
  const [snowman,pine]=await squareItems();
  await pose(snowman);await press('hat-beanie');await press('scarf-green');await press('nose-button');await frames();
  await composite(cat,await page.screenshot());await press('close-panel');
  await focus(pine);await tapHost('@'+pine);await press('tree-style');await press('tree-style-frosted');await press('fullness-slim');await press('close-panel');
  await page.evaluate(()=>{const {app}=review,s=app.village.surfaces.get('secret-3');
    app.nav.focusOn(s.anchor.getWorldPosition(app.nav.focus.clone()),3.2,{yaw:.22,pitch:.23,duration:.01});app.nav.update(1);});
  await frames();await tapHost('secret-3');await page.waitForSelector('.progress-gifts .found');
  assert.equal(await action('goldCone').count(),1);
  await shot('4-secret-found');await press('close-panel');
  await focus('square-fir');await press('auto-sprinkle');await press('ornaments');
  await press('discoveries');await press('calendar');await page.waitForSelector('.door-grid button');assert.equal(await page.locator('.door-grid button').count(),25);
  assert.equal(await action('door-10').getAttribute('aria-current'),'date');assert.equal(await action('door-11').isDisabled(),true);
  await shot('5-advent');await press('door-10');await page.waitForSelector('[data-action="snowFairy"][aria-pressed=true]');
  await press('auto-sprinkle');await press('ornaments');
  await press('discoveries');await press('guide');await page.waitForSelector('#guide');await page.touchscreen.tap(160,459);
  const expected=await page.evaluate(()=>({looks:review.state.looks,kinds:review.state.items.map(i=>i.kind)}));
  assert.ok(expected.kinds.includes('goldCone')&&expected.kinds.includes('snowFairy'));
  assert.deepEqual(expected.looks,{'square-fir':3,'indoor-fir':2,santa:41,cat:27,['@'+snowman]:21,['@'+pine]:5});
  await page.evaluate(()=>{Object.defineProperty(navigator,'share',{configurable:true,value:async data=>window.shared=data.url});});
  await press('share');const link=new URL(await page.evaluate(()=>window.shared));link.searchParams.set('debug','');
  const old=page;page=await fresh();await old.context().close();
  await page.goto(link.href);await page.waitForSelector('body.viewer.performing');
  assert.deepEqual(await page.evaluate(()=>({looks:review.state.looks,kinds:review.state.items.map(i=>i.kind)})),expected);
  assert.equal(await page.evaluate(()=>localStorage.getItem('noel-secret-gifts')),null);
  await page.evaluate(()=>review.app.nav.update(2));await shot('7-shared-roundtrip');assert.deepEqual(errors,[]);
  console.log('R4b portrait flow passed. No console or page errors.');
}finally{await browser.close();await new Promise(resolve=>server.close(resolve));}
