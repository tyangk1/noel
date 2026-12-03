import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
const dir=fileURLToPath(new URL('./',import.meta.url));
const url=process.env.REVIEW_URL||'http://127.0.0.1:4317/?debug';
const swiftshader=['--use-angle=swiftshader','--enable-unsafe-swiftshader'];
const launch=()=>process.argv.includes('--r4a')
  ?chromium.launch({args:swiftshader})
  :chromium.launch({channel:'chromium',args:[...swiftshader,'--disable-gpu-watchdog','--disable-logging']});
let browser=await launch();
const mobile={viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:1,permissions:['clipboard-read','clipboard-write']};
const context=await browser.newContext(mobile);
// Desktop Chromium can invoke the Windows share sheet. Select the two web fallbacks explicitly.
await context.addInitScript(()=>{Object.defineProperties(navigator,{share:{configurable:true,value:undefined},canShare:{configurable:true,value:()=>false}});});
let page=await context.newPage();
const errors=[];
function monitor(p){p.setDefaultTimeout(120000);p.on('pageerror',e=>{errors.push(e.message);console.error(e.message);});p.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.error(m.text().slice(0,240));}});}
monitor(page);
async function shot(name){assert.deepEqual(errors,[]);await page.screenshot({path:dir+'r3-'+name+'.png',timeout:120000});console.log(name);}
const waitFrames=n=>page.evaluate(n=>new Promise(resolve=>{function frame(){if(--n<=0)resolve();else requestAnimationFrame(frame);}requestAnimationFrame(frame);}),n);
const press=action=>page.locator('[data-action="'+action+'"]').filter({visible:true}).tap({force:true});
const count=()=>page.evaluate(()=>review.state.items.length);
const project=p=>page.evaluate(p=>{const v=review.app.nav.focus.clone().fromArray(p);return review.ui.pointOnScreen(v);},p);
async function tapAt(p){const {x,y}=await project(p);await page.touchscreen.tap(x,y);await page.waitForTimeout(330);}
const focus=async id=>{await page.evaluate(id=>noel.focusOn(id),id);await page.waitForFunction(()=>!review.app.nav.flying);};
const fold=()=>page.evaluate(()=>review.ui.setCategory(null));
try{
  if(process.argv.includes('--r4a')){
    const {reviewScale}=await import('./flow-r4a.mjs');
    async function freshPage(options=mobile){
      await page.evaluate(()=>{
        const r=review.app.renderer;r.setAnimationLoop(null);r.getContext().finish();
      });
      assert.deepEqual(errors,[]);
      await browser.close();browser=await launch();page=await browser.newPage(options);monitor(page);return page;
    }
    await reviewScale({page,url,dir,press,focus,fold,waitFrames,errors,freshPage});
  }else{
  if(!process.argv.includes('--desktop')){
  await page.goto(url);await page.waitForSelector('body.ready');await press('enter');await page.waitForSelector('.inside');
  await focus('square-fir');
  await press('ornaments');
  const coords=await page.evaluate(()=>{
    const {app,ui}=review,s=app.village.surfaces.get('square-fir'),out=[];
    for(const [h,a] of [[1.14,-.83],[1.20,.16],[1.26,.95],[1.66,-.54],[1.76,.62],[2.0,-.95],[2.18,.05],[2.45,.72],[2.72,-.45],[3.09,.30]]){
      const r=1.14*(3.72-h)/3.12;
      const v=app.nav.focus.clone().set(r*Math.sin(a),h,r*Math.cos(a));out.push(ui.pointOnScreen(s.anchor.localToWorld(v)));
    }return out;
  });
  // Exercise the captured tray drag first. Use the same raycast/placement entry point for the remaining sample branches.
  const source=await page.locator('[data-action="bauble"]').boundingBox();
  await page.mouse.move(source.x+source.width/2,source.y+source.height/2);await page.mouse.down();
  await page.mouse.move(coords[0].x,coords[0].y,{steps:5});await page.mouse.up();
  assert.equal(await count(),1);
  await page.evaluate(points=>{
    const editor=review.app.editor;
    const kinds=['onion','cookie','glitter','bird','cane','drop','flake','matte','bell'];
    points.slice(1).forEach((p,i)=>{if(!editor.place(kinds[i],[10,0,7,1,3,5][i%6],editor.hit(p.x,p.y)))throw Error('Branch placement failed');});
  },coords);  await press('lights');
  const cdp=await page.context().newCDPSession(page);
  const touch=(type,points)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:points.map(p=>({x:p.x,y:p.y,id:1}))});
  const points=await page.evaluate(()=>{const {ui,app}=review,root=app.village.big;
    return Array.from({length:17},(_,i)=>{const a=-1+i*.13,h=1.47+.21*(i/16)-.15*Math.sin(i*Math.PI/16),r=1.14*(3.72-h)/3.12;
      return ui.pointOnScreen(root.localToWorld(app.nav.focus.clone().set(r*Math.sin(a),h,r*Math.cos(a))));});});
  await touch('touchStart',[points[0]]);for(const p of points.slice(1))await touch('touchMove',[p]);await touch('touchEnd',[]);
  await press('toppers');const topPoint=await page.evaluate(()=>{const {editor}=review.app;for(let y=310;y<580;y+=4)for(let x=165;x<226;x+=6){if(document.elementFromPoint(x,y)?.id==='world'&&editor.hit(x,y)?.surface.id==='square-fir'&&editor.pick(x,y)==null)return {x,y};}throw Error('No clear fir branch');});await page.touchscreen.tap(topPoint.x,topPoint.y);await page.waitForFunction(()=>review.state.items.some(o=>o.kind==='goldStar'),null,{timeout:12000});await fold();
  const tree=await page.evaluate(()=>({items:noel.getPlacedTreeItems('square-fir').length,strokes:review.state.strokes.length,top:review.state.items.some(o=>o.kind==='goldStar')}));

  assert.ok(tree.items>=10&&tree.strokes&&tree.top);
  await shot('1-tree-small-ornaments');await press('play');await page.waitForFunction(()=>review.app.performance.playing);
  await focus('cottage');
  const santa=await page.evaluate(()=>{const s=review.app.village.surfaces.get('santa');return review.ui.pointOnScreen(s.anchor.localToWorld(review.app.nav.focus.clone().set(0,.95,.13)));});
  assert.equal(await page.evaluate(p=>review.app.editor.hit(p.x,p.y)?.surface.id,santa),'santa');
  await page.touchscreen.tap(santa.x,santa.y);await page.waitForTimeout(400);await shot('2-cottage-open');
  await press('home');await page.waitForFunction(()=>!review.app.nav.flying);await press('day-night');await waitFrames(2);await shot('3-day');
  await press('finale');await page.waitForFunction(()=>review.app.performance.age>2.1);await shot('4-finale-lights');
  await page.waitForFunction(()=>review.app.performance.age>20.12);await shot('5-sky-text');await page.waitForFunction(()=>review.app.performance.completed);
  const gift=await page.evaluate(()=>{const {app,ui}=review;return ui.pointOnScreen(app.village.giftObject.localToWorld(app.nav.focus.clone().set(0,.62,.25)));});
  await page.touchscreen.tap(gift.x,gift.y);await page.waitForFunction(()=>review.app.village.giftOpen);await page.waitForFunction(()=>!review.app.nav.flying);await shot('6-gift-open');
  await page.evaluate(()=>review.app.nav.pullBack(.01));await waitFrames(3);await press('camera');await press('square');await press('story');await press('shutter');
  await page.waitForSelector('#photo-overlay:not([hidden]) img[src]');
  const bytes=await page.locator('#photo-overlay img').evaluate(async img=>{await img.decode();if(img.naturalWidth!==1080||img.naturalHeight!==1920)throw Error('Wrong story dimensions');const blob=await (await fetch(img.src)).blob();return await new Promise(r=>{const reader=new FileReader();reader.onload=()=>r(reader.result.split(',')[1]);reader.readAsDataURL(blob);});});
  await writeFile(dir+'r3-7-story-photo.png',Buffer.from(bytes,'base64'));await press('close-photo');
  await press('share');const link=await page.evaluate(()=>navigator.clipboard.readText());assert.ok(link.startsWith(new URL(url).origin+'/#t='));
  // Give this recipient a deliberately different local village before opening the author's link.
  const personal=await page.evaluate(()=>{const code=noel.serialize({...review.state,night:false,items:[],strokes:[]});localStorage.setItem('noel-village-2',code);return code;});
  const viewer=await context.newPage();monitor(viewer);page=viewer;await page.goto(link);await page.waitForSelector('body.viewer');
  await page.waitForSelector('body.performing');await page.waitForSelector('[data-action="own"]:visible',{timeout:240000});await shot('8-viewer');
  assert.equal(await page.evaluate(()=>document.querySelectorAll('button').length>0&&[...document.querySelectorAll('button')].filter(b=>b.getClientRects().length).length),1);
  await press('own');await page.waitForSelector('body.ready:not(.viewer)');assert.equal(await page.evaluate(()=>localStorage.getItem('noel-village-2')),personal);
  const stress=new URL(url);stress.hash=await (await context.pages()[0]).evaluate(()=>{const v=noel.deserialize(noel.serialize()),seed=v.items[0];v.strokes=[];v.items=Array.from({length:150},(_,i)=>({...seed,id:i+1}));return 't='+noel.serialize(v);});
  await page.goto(stress.href);await page.waitForSelector('body.performing');await page.waitForFunction(()=>review.app.performance.age>8);await press('skip-finale');await page.waitForSelector('[data-action="own"]:visible');
  assert.equal(await page.evaluate(()=>review.state.items.length),150);assert.deepEqual(errors,[]);console.log('Viewer, personal save, photo, 150-item score and console verified.');
  }
  // Release the software GPU and its shader cache after the multivillage stress case.
  await browser.close();browser=await launch();
  const desktop=await browser.newPage({viewport:{width:1365,height:768}});monitor(desktop);page=desktop;
  await page.addInitScript(()=>Object.defineProperties(navigator,{
    canShare:{value:({files})=>files?.length===1},share:{value:async payload=>{
      if(payload.files){const bitmap=await createImageBitmap(payload.files[0]);window.fileSize=[bitmap.width,bitmap.height];bitmap.close();}
      else window.sharedURL=payload.url;
    }}
  }));
  await page.goto(url);await page.waitForSelector('body.ready');await page.keyboard.press('Enter');
  await focus('square-fir');const top=await project([0,7.9,0]);assert.ok(top.y>0&&top.y<384);
  const click=a=>page.locator('[data-action="'+a+'"]:visible').click();
  await click('carol');await page.evaluate(()=>{const {app}=review,root=app.village.big;
    for(const h of [1.2,1.4,1.6,1.8,2,2.2,2.4,2.6,2.8]){const pt=review.ui.pointOnScreen(root.localToWorld(app.nav.focus.clone().set(0,h,1.14*(3.72-h)/3.12)));assertPlaced(app.editor.place('cane',1,app.editor.hit(pt.x,pt.y)));}
    function assertPlaced(ok){if(!ok)throw Error('Carol placement failed');}
  });
  assert.deepEqual(await page.evaluate(()=>review.state.items.map(item=>item.note)),[64,64,64,64,64,64,64,67,60]);
  await click('share');assert.ok(await page.evaluate(()=>window.sharedURL.includes('#t=')));
  await click('camera');await click('square');await click('shutter');await page.waitForFunction(()=>window.fileSize);
  assert.deepEqual(await page.evaluate(()=>window.fileSize),[1080,1080]);assert.deepEqual(errors,[]);
  console.log('Desktop framing, carol placement and native share payloads verified.');
  }
}finally{await browser.close();}

