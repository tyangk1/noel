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
    res.end(await readFile(new URL(path,path.startsWith('src/')?new URL('../',dist):dist)));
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
      await p.screenshot({path:fileURLToPath(new URL('r7-'+name+'.png',import.meta.url))});
    }finally{await p.evaluate(()=>window.holdFrame=false);}
  }
  // Exercise the fallback branch with iPad detection and Chromium's real media element.
  await p.addInitScript(()=>{
    Object.defineProperties(navigator,{platform:{value:'MacIntel'},maxTouchPoints:{value:5},audioSession:{value:undefined}});
    window.Audio=new Proxy(Audio,{construct(target,args){
      const audio=Reflect.construct(target,args);if(args[0]?.startsWith('data:audio/wav'))window.silentLoop=audio;return audio;
    }});
  });
  await p.goto(origin+'/?debug');await p.waitForSelector('body.ready');
  const audio=await p.evaluate(async()=>{
    const {carols}=await import('/src/carols.js'),{arrangement,mixer}=await import('/src/arrangement.js');
    const results=[];
    for(const song of carols){
      const ctx=new OfflineAudioContext(2,4*44100,44100),{bus}=mixer(ctx);
      const gain=ctx.createGain();gain.gain.value=.20;gain.connect(bus);
      const create=ctx.createOscillator.bind(ctx);let listen=false;const notes=[];
      ctx.createOscillator=()=>{
        const node=create(),start=node.start.bind(node);
        node.start=(...args)=>{if(listen){notes.push(Math.round(69+12*Math.log2(node.frequency.value/440)));listen=false;}start(...args);};
        return node;
      };
      const render=arrangement(ctx,gain),seconds=60/song.tempo;
      for(const event of song.events){
        if(event.start*seconds>=4&&notes.length>=8)break;
        listen=event.voice==='melody';render(event,event.start*seconds,seconds);
      }
      const out=await ctx.startRendering();let sum=0,peak=0;
      for(let c=0;c<2;c++)for(const n of out.getChannelData(c)){peak=Math.max(peak,Math.abs(n));sum+=n*n;}
      results.push({id:song.id,notes:notes.slice(0,8),rms:Math.sqrt(sum/(2*out.length)),peak});
    }
    return results;
  });
  const openings=[[55,64,62,60,55,55,55,55],[60,65,65,67,65,64,62,62],[62,60,59,57,55,57,59,55],[60,65,65,65,67,69,69,69],[67,69,67,64,67,69,67,64]];
  audio.forEach((a,i)=>{assert.deepEqual(a.notes,openings[i]);assert.ok(a.rms>.001&&a.peak<=1,a.id+' RMS '+a.rms+' peak '+a.peak);});
  console.log('Five offline renders passed. RMS '+audio.map(a=>a.rms.toFixed(4)).join(', '));
  await tap('enter');
  await wait(()=>window.silentLoop?.loop&&!silentLoop.paused);
  assert.ok(await p.locator('[data-action=silent-hint]').isVisible());await tap('silent-hint');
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
  await p.evaluate(()=>{
    const music=review.app.music,original=music.note,prototype=AudioParam.prototype;
    const set=prototype.setValueAtTime;
    music.note=(...args)=>{
      if(args[1]!=='bauble')return original(...args);
      let hz;
      prototype.setValueAtTime=function(value,...times){if(this.defaultValue===440)hz??=value;return set.call(this,value,...times);};
      try{const result=original(...args);window.tapPitch={...result,hz};return result;}
      finally{prototype.setValueAtTime=set;}
    };
  });
  for(const point of points.slice(0,3))await p.touchscreen.tap(...point);
  await wait(()=>review.state.strokes.some(s=>s.kind==='beads'));
  const pitch=await p.evaluate(()=>window.tapPitch);
  const sounded=Math.round(69+12*Math.log2(pitch.hz/440));
  assert.equal(sounded,pitch.midi);assert.ok(pitch.tones.some(n=>(n-sounded)%12===0));
  await shot('1-tap3-garland',8);
  await tap('undo');await wait(()=>review.state.strokes.length===0);
  await p.touchscreen.tap(...points[2]);await wait(()=>review.state.strokes.length===1);
  for(const point of points.slice(3))await p.touchscreen.tap(...point);
  await p.locator('[data-action=skip-lights]').waitFor();
  assert.deepEqual(await p.evaluate(()=>review.state.strokes.map(s=>s.kind)),['beads','tinsel']);
  assert.equal(await p.evaluate(()=>review.state.items.filter(o=>!o.companion).length),8);
  assert.ok(await p.evaluate(()=>review.state.items.length>=20));
  await shot('2-after-8-taps',8);await shot('3-lights-hint',3);
  const cdp=await p.context().newCDPSession(p);
  async function swipe(path){
    for(const [i,[x,y]] of path.entries())await cdp.send('Input.dispatchTouchEvent',{type:i?'touchMove':'touchStart',touchPoints:[{x,y}]});
    await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  }
  const row=await p.evaluate(()=>{
    for(let y=530;y<650;y+=8){
      let start;
      for(let x=20;x<370;x+=5){
        if(review.app.editor.hit(x,y)?.surface.id==='square-fir'){
          start??=x;if(x-start>=150)return [start,y];
        }else start=undefined;
      }
    }throw Error('No swipe lane');
  });
  await swipe([[row[0],row[1]],[row[0]+45,row[1]]]);
  assert.equal(await p.evaluate(()=>review.state.strokes.length),2);
  await swipe(Array.from({length:11},(_,i)=>[row[0]+i*15,row[1]-i]));
  await p.locator('[data-action=floating-star]').waitFor();await shot('4-lights-on');
  await tap('undo');await p.locator('[data-action=skip-lights]').waitFor();
  await tap('skip-lights');await p.locator('[data-action=floating-star]').waitFor();
  await tap('floating-star');await wait(()=>review.app.performance.eligible());await shot('5-star-on-top',4);

  // Rotate the tree with a real drag. Hold the last point to let inertia settle.
  const angle=await p.evaluate(()=>review.app.village.big.rotation.y);
  const distance=Math.round((Math.PI/2+.40-.15)/.009);
  await swipe([0,30,70,115,155,distance,distance+0.1].map(dx=>[18+dx,247]));
  await wait(()=>review.app.village.big.rotation.y>1.45);
  assert.ok(Math.abs((await p.evaluate(()=>review.app.village.big.rotation.y))-angle-distance*.009)<.32);
  await shot('10-star-edge-on');
  await tap('music');await shot('9-music-menu');await tap('song-deck');await tap('volume');await tap('close-panel');
  await tap('finale');await wait(()=>review.app.performance.active&&review.app.performance.sky?.banner.scale.x===1);
  await shot('6-finale');await p.locator('[data-mode=explore]').waitFor();
  await tap('share-friends');await p.getByLabel('Gửi tới (tên)').fill('Ánh Mai');
  await p.evaluate(()=>Object.defineProperty(navigator,'share',{value:async({url})=>window.sent=url,configurable:true}));
  await tap('send-link');const url=await p.evaluate(()=>window.sent);
  assert.equal(new URLSearchParams(new URL(url).hash.slice(1)).get('to'),'Ánh Mai');
  assert.equal(new URLSearchParams(new URL(url).hash.slice(1)).get('song'),'deck');
  await tap('play');assert.ok(await p.evaluate(()=>review.app.music.inChorus));
  await p.reload();await p.waitForSelector('body.ready');await tap('enter');
  await wait(()=>document.body.classList.contains('inside'));
  assert.equal(await p.locator('[data-action=step]').isVisible(),false);
  assert.equal(await p.evaluate(()=>review.app.music.selected.id),'deck');
  await tap('more');await tap('carol');await tap('music-off');
  assert.equal(await p.evaluate(()=>review.app.music.playing),false);
  await tap('close-panel');await tap('more');await tap('sound');
  assert.equal(await p.evaluate(()=>review.app.music.muted&&silentLoop.paused),true);
  await p.context().close();

  p=await mobile();const share=new URL(url);share.search='?debug';
  await p.goto(share.href);await p.waitForSelector('body.ready');
  const personal=await p.evaluate(()=>{localStorage.setItem('noel-village-2','personal-village');return localStorage.getItem('noel-village-2');});
  await tap('enter');await wait(()=>review.app.performance.rebuilding);
  await p.waitForTimeout(4000);assert.ok(await p.evaluate(()=>review.app.performance.rebuilding));
  await shot('7-viewer-rebuild-mid');
  await wait(()=>review.app.performance.completed);
  assert.equal(await p.locator('.dedication').innerText(),'Gửi Ánh Mai 🎄');
  assert.equal(await p.locator('[data-action=own]').isVisible(),true);
  await shot('8-viewer-finale-name');
  assert.equal(await p.evaluate(()=>localStorage.getItem('noel-village-2')),personal);
  await p.reload();await p.waitForSelector('body.ready');await tap('enter');
  await wait(()=>review.app.performance.rebuilding);await tap('skip-finale');
  await wait(()=>review.app.performance.active);await tap('skip-finale');
  await wait(()=>review.app.performance.completed);
  assert.equal(await p.evaluate(()=>localStorage.getItem('noel-village-2')),personal);
  // This fixture was encoded by R3, before stroke ids and companion flags existed.
  const fixture=(await readFile(new URL('flow-r4a.mjs',import.meta.url),'utf8')).match(/const legacy='([^']+)'/)[1];
  assert.ok(await p.evaluate(code=>{
    const legacy=noel.deserialize(code),restored=noel.deserialize(noel.serialize(legacy));
    return legacy.v===6&&legacy.items.length===20&&legacy.items[4].note===64&&JSON.stringify(restored)===JSON.stringify(legacy);
  },fixture));
  assert.deepEqual(errors,[]);console.log('Touch flow, music, restore and named viewer passed. Ten screenshots.');
}finally{await browser?.close();server.close();}
