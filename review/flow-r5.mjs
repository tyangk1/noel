import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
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
  await ctx.route('**/*',route=>new URL(route.request().url()).origin===origin?route.continue():route.abort());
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
async function shot(name){
  await frames();assert.deepEqual(errors,[]);
  assert.equal(await page.evaluate(()=>review.app.renderer.getContext().isContextLost()),false);
  await page.screenshot({path:fileURLToPath(new URL('r5-'+name+'.png',out))});
}
try{
  await page.goto(origin+'/?debug');await page.waitForSelector('body.ready');
  await press('enter');await page.waitForSelector('#categories');
  assert.equal(await page.locator('#hint').isVisible(),true);
  assert.equal(await action('finale').isVisible(),false);
  assert.deepEqual(await page.locator('#categories button').allTextContents(),['Trang trí','Đèn','Kim tuyến','Ngôi sao','Đồ vật','Thêm']);
  assert.ok(await page.locator('#categories').evaluate(el=>el.scrollWidth===el.clientWidth&&[...el.children].every(b=>b.clientWidth>=44&&b.clientHeight>=44)));
  await shot('1-first-visit');
  await focus('square-fir');await press('ornaments');await shot('2-toolbar');
  const trayToy=await action('bauble').boundingBox();
  await page.mouse.move(trayToy.x+trayToy.width/2,trayToy.y+trayToy.height/2);
  await page.mouse.down();await page.mouse.move(195,445,{steps:5});
  await frames();
  const snap=await page.evaluate(()=>{
    const {app}=review,marker=app.scene.children.find(o=>o.visible&&o.children.some(c=>c.isSprite)&&!o.matrixAutoUpdate);
    if(!marker)throw Error('Missing drag preview at the branch');
    return marker.position.clone().setFromMatrixPosition(marker.matrixWorld).toArray();
  });
  await page.mouse.up();await frames();
  const attachment=await page.evaluate(()=>{
    const {app,state}=review,s=app.village.surfaces.get('square-fir');
    let wire;app.scene.traverse(p=>{if(p.isInstancedMesh&&p.material.name==='hanger-thread')wire=p;});
    const matrix=wire.matrix.clone();wire.getMatrixAt(0,matrix);matrix.premultiply(wire.parent.matrixWorld);
    const h=wire.geometry.parameters.height;
    const tip=app.nav.focus.clone().set(0,h/2,0).applyMatrix4(matrix);
    const cap=app.nav.focus.clone().set(0,-h/2,0).applyMatrix4(matrix);
    const local=s.anchor.worldToLocal(tip.clone()),v=local.clone();
    const needles=s.anchor.children.find(o=>o.geometry?.attributes.color).geometry.attributes.position;
    let gap=Infinity;for(let i=3;i<needles.count;i+=4)gap=Math.min(gap,v.fromBufferAttribute(needles,i).distanceTo(local));
    const d=s.tip*s.anchor.getWorldScale(v).y/22;
    return {items:state.items.length,tip:tip.toArray(),gap,length:tip.distanceTo(cap)/d};
  });
  assert.equal(attachment.items,1);assert.ok(attachment.gap<.0001);
  assert.ok(attachment.length>=.3&&attachment.length<=1.2);
  assert.ok(snap.every((n,i)=>Math.abs(n-attachment.tip[i])<.0001));
  await press('undo');
  await press('more');await shot('3-more-sheet');
  await press('discoveries');assert.match(await page.locator('#choice-panel p').textContent(),/0 \/ 5/);
  await press('close-panel');await press('more');await press('share');await action('send-link').waitFor();
  await page.evaluate(()=>Object.defineProperty(navigator,'canShare',{configurable:true,value:()=>false}));
  for(const [format,height] of [['square',1080],['story',1920]]){
    await press(format);await page.waitForFunction(()=>document.querySelector('#photo-overlay img').naturalWidth===1080);
    assert.equal(await page.locator('#photo-overlay img').evaluate(img=>img.naturalHeight),height);await press('close-photo');
  }
  await press('close-panel');
  await press('ornaments');await press('auto-sprinkle');
  assert.ok(await page.evaluate(()=>review.state.items.length>=8));
  assert.equal(await action('finale').isVisible(),false);
  await press('undo');assert.equal(await page.evaluate(()=>review.state.items.length),0);
  await press('more');await press('redo');await press('clear');await press('cancel');await press('close-panel');
  await press('toppers');
  const spot=await page.evaluate(()=>{
    const {app}=review;
    for(let y=150;y<480;y+=8)for(let x=184;x<=206;x+=8)
      if(app.editor.hit(x,y)?.surface.id==='square-fir'&&app.editor.pick(x,y)==null)return {x,y};
    throw Error('No free branch');
  });
  await page.touchscreen.tap(spot.x,spot.y);await action('finale').waitFor();
  await press('toppers');await shot('4-eligible-pill');
  await press('finale');await action('skip-finale').waitFor();await press('skip-finale');
  await page.waitForSelector('#choice-panel[data-mode=share]');await shot('5-share-sheet');
  await press('close-panel');await focus('square-fir');
  const id=await page.evaluate(()=>{
    const {app,ui,state}=review;
    const visible=state.items.filter(o=>o.kind==='bauble').map(o=>{
      const p=app.editor.worldPoint(o.id),xy=ui.pointOnScreen(p);
      return {id:o.id,xy,score:Math.hypot(xy.x-195,xy.y-425)};
    }).filter(({id,xy})=>app.editor.pick(xy.x,xy.y)===id);
    if(!visible.length)throw Error('No visible baubles');
    let best=null;
    for(const a of visible)for(const b of visible){
      if(a.id===b.id)continue;
      const p=app.editor.worldPoint(a.id),q=app.editor.worldPoint(b.id);
      const score=p.distanceTo(q)+a.score*.002;
      if(!best||score<best.score)best={id:a.id,center:p.lerp(q,.5),score};
    }
    const p=best.center;
    app.nav.focusOn(p,5.4,{yaw:Math.atan2(p.x,p.z),pitch:.14});app.nav.update(2);
    return best.id;
  });
  await shot('6-hooks-close');
  await focus(id);
  const xy=await page.evaluate(id=>review.ui.pointOnScreen(review.app.editor.worldPoint(id)),id);
  await page.touchscreen.tap(xy.x,xy.y);await action('duplicate').waitFor();await shot('7-radial');
  await page.touchscreen.tap(85,200);await page.locator('#menu').waitFor({state:'hidden'});
  await page.mouse.move(xy.x,xy.y);
  for(let i=0;i<12;i++)await page.mouse.wheel(0,-330);
  await page.evaluate(()=>review.app.nav.update(2));await shot('8-zoom-min');
  assert.ok(await page.evaluate(()=>{
    const {app}=review,{camera}=app,s=app.village.surfaces.get('square-fir');
    const local=s.anchor.worldToLocal(camera.position.clone()),scale=s.anchor.getWorldScale(local.clone());
    const gap=(Math.hypot(local.x,local.z)-s.radiusAt(local.y,Math.atan2(local.x,local.z)))*scale.x;
    return camera.position.y>0&&gap>=2.45*s.tip*scale.y/22&&review.state.items.every(o=>!app.editor.itemBounds(o.id).containsPoint(camera.position));
  }));
  const before=await page.evaluate(()=>review.state.items.map(o=>review.app.editor.worldPoint(o.id).toArray()));
  await page.reload();await page.waitForSelector('body.ready');
  const restored=await page.evaluate(()=>review.state.items.map(o=>review.app.editor.worldPoint(o.id).toArray()));
  assert.equal(restored.length,before.length);
  before.forEach((p,i)=>assert.ok(p.every((n,j)=>Math.abs(n-restored[i][j])<.001)));
  assert.deepEqual(errors,[]);console.log('Eight R5 mobile screenshots, no console errors.');
}finally{await browser.close();server.close();}
