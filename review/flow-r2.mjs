import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
const dir=fileURLToPath(new URL('./',import.meta.url));
const browser=await chromium.launch({channel:'chromium',args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-gpu-watchdog','--disable-logging']});
const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:1});
page.setDefaultTimeout(90000);
const errors=[];page.on('pageerror',e=>{errors.push(e.message);console.error(e.message);});
page.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.error(m.text().slice(0,300));}});
async function shot(name){
  assert.deepEqual(errors,[]);
  await page.waitForFunction(()=>!review.app.nav.flying);
  const png=await page.screenshot({path:dir+'r2-'+name+'.png',timeout:90000});
  const colours=await page.evaluate(async data=>{
    const img=new Image();img.src='data:image/png;base64,'+data;await img.decode();
    const canvas=document.createElement('canvas');canvas.width=96;canvas.height=120;
    const ctx=canvas.getContext('2d');ctx.drawImage(img,14,225,362,400,0,0,96,120);
    const pixels=ctx.getImageData(0,0,96,120).data,seen=new Set();
    for(let i=0;i<pixels.length;i+=4)seen.add((pixels[i]>>4)*256+(pixels[i+1]>>4)*16+(pixels[i+2]>>4));
    return seen.size;
  },png.toString('base64'));
  assert.ok(colours>75,'Missing scene in '+name);
  console.log(name);
}
const waitFrames=n=>page.evaluate(n=>new Promise(resolve=>{function frame(){if(--n<=0)resolve();else requestAnimationFrame(frame);}requestAnimationFrame(frame);}),n);
const press=action=>page.locator('[data-action="'+action+'"]').filter({visible:true}).tap({force:true});
const count=()=>page.evaluate(()=>review.state.items.length);
const project=p=>page.evaluate(p=>{const v=review.app.nav.focus.clone().fromArray(p);return review.ui.pointOnScreen(v);},p);
async function tapAt(p){const {x,y}=await project(p);await page.touchscreen.tap(x,y);await page.waitForTimeout(330);}
const focus=async id=>{await page.evaluate(id=>noel.focusOn(id),id);await page.waitForFunction(()=>!review.app.nav.flying);};
const fold=()=>page.evaluate(()=>review.ui.setCategory(null));
try{
  await page.goto(process.env.REVIEW_URL||'http://127.0.0.1:4317/?debug');await page.waitForSelector('body.ready');
  await page.evaluate(()=>document.querySelector('#world').addEventListener('webglcontextlost',()=>console.error('Village WebGL context lost')));
  await shot('1-globe');await page.keyboard.press('Enter');await waitFrames(3);await shot('2-overview');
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
  await shot('3-tree-close');assert.ok(tree.items>=10&&tree.strokes&&tree.top,JSON.stringify(tree));
  await page.evaluate(()=>{const a=review.app;a.nav.focusOn(a.nav.focus.clone().set(-1,.82,3.5),19,{pitch:.43,yaw:.13});});await waitFrames(16);
  await press('props');
  for(const [kind,p] of [['snowman',[-1.5,.08,4]],['gifts',[.02,.08,3.8]],['lamp',[1.45,.08,4.4]],['snowmanS',[-.72,.08,4.9]]]){
    await press(kind);await tapAt(p);
  }
  await fold();await shot('4-props');assert.ok(await count()>=tree.items+4,'Missing prop');
  await focus('cottage');await waitFrames(10);await shot('5-cottage');
  const id=await page.evaluate(()=>review.state.items.find(o=>o.kind==='bauble').id);
  await focus(id);const pt=await page.evaluate(id=>{
    const {editor}=review.app,p=review.ui.pointOnScreen(editor.worldPoint(id));
    for(let r=0;r<80;r+=4)for(let a=0;a<6.28;a+=.6){const x=p.x+r*Math.cos(a),y=p.y+r*Math.sin(a);if(editor.pick(x,y)===id)return {x,y};}
    throw Error('Bauble could not be picked');
  },id);
  await page.touchscreen.tap(pt.x,pt.y);await page.waitForSelector('#menu button');await shot('6-menu');
  const before=await count();await press('duplicate');assert.equal(await count(),before+1);await press('undo');assert.equal(await count(),before);await press('redo');assert.equal(await count(),before+1);
  await press('home');await waitFrames(16);await press('day-night');await waitFrames(2);await shot('7-day');
  const saved=await page.evaluate(()=>noel.serialize());await page.reload();await page.waitForSelector('body.ready');
  assert.equal(await page.evaluate(()=>noel.serialize()),saved);assert.deepEqual(errors,[]);
  console.log('Seven views, editing history and autosave verified. Console clean.');
}finally{await browser.close();}
