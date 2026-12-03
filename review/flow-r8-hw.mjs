import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile,writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {chromium} from 'playwright';

const dist=new URL('../dist/',import.meta.url);
const types={js:'text/javascript',css:'text/css',html:'text/html',webp:'image/webp',m4a:'audio/mp4'};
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
const artifact=name=>fileURLToPath(new URL('r8hw/'+name,import.meta.url));
try{
  browser=await chromium.launch({headless:false,args:['--use-angle=d3d11','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required']});
  const context=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1});
  await context.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
  const p=await context.newPage();p.setDefaultTimeout(60000);
  p.on('pageerror',e=>errors.push(e.message));
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
  const action=id=>p.locator('[data-action="'+id+'"]').filter({visible:true});
  const tap=id=>action(id).tap({force:true});
  const shot=file=>p.screenshot({path:artifact(file)});
  const saved=()=>p.evaluate(()=>localStorage.getItem('noel-village-2'));
  await p.goto(origin+'/?debug');await p.waitForSelector('body.ready');await tap('enter');
  await p.waitForFunction(()=>document.body.classList.contains('inside')&&!review.app.nav.flying);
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

  for(const point of points)await p.touchscreen.tap(...point);
  await tap('skip-lights');await tap('floating-star');await tap('finale');
  await action('skip-finale').waitFor();await tap('skip-finale');await tap('share-friends');
  const before=await saved();assert.ok(before);
  await p.getByLabel('Gửi tới (tên)').fill('Ánh Mai');await p.getByLabel('Gửi tới (tên)').blur();
  await shot('r8-1-share-sheet.png');await tap('record-clip');
  await p.waitForFunction(()=>/Đang quay… [1-9]/.test(document.querySelector('.clip-bar')?.textContent));
  await shot('r8-2-recording.png');
  const video=p.locator('.clip-preview video');await video.waitFor();
  await video.evaluate(v=>v.readyState>=2||new Promise(done=>v.addEventListener('loadeddata',done,{once:true})));
  await shot('r8-3-preview.png');
  assert.equal(await saved(),before);
  const info=await video.evaluate(async v=>{
    const blob=await (await fetch(v.currentSrc)).blob();
    const s=v.captureStream();const tracks=s.getTracks().map(t=>t.kind);s.getTracks().forEach(t=>t.stop());
    v.pause();v.loop=false;
    if(!Number.isFinite(v.duration)){
      const seek=new Promise(done=>v.addEventListener('seeked',done,{once:true}));v.currentTime=1e8;await seek;
    }
    return {size:blob.size,type:blob.type,duration:v.duration,tracks,width:v.videoWidth,height:v.videoHeight};
  });
  const rms=await video.evaluate(async v=>{
    const context=new OfflineAudioContext(1,1,24000);
    const audio=await context.decodeAudioData(await (await fetch(v.src)).arrayBuffer());
    const samples=audio.getChannelData(0).subarray(24000,3*24000);
    return Math.sqrt(samples.reduce((sum,s)=>sum+s*s,0)/samples.length);
  });
  assert.ok(rms>.002,'Opening music RMS '+rms);
  console.log('Clip',info,'Opening audio RMS',rms.toFixed(4));
  assert.ok(info.size>0);assert.ok(info.duration>=22&&info.duration<=27);
  assert.deepEqual(info.tracks.sort(),['audio','video']);assert.ok([[720,1280],[540,960]].some(([w,h])=>w===info.width&&h===info.height));
  const data=await video.evaluate(async v=>{const blob=await (await fetch(v.src)).blob();
    return new Promise(done=>{const reader=new FileReader();reader.onload=()=>done(reader.result.split(',')[1]);reader.readAsDataURL(blob);});
  });
  await writeFile(artifact('r8-clip.'+(info.type.includes('mp4')?'mp4':'webm')),Buffer.from(data,'base64'));
  for(const t of [2,7,12,16,23]){
    const png=await video.evaluate(async(v,t)=>{
      const frame=new Promise(done=>v.addEventListener('seeked',done,{once:true}));v.currentTime=t;await frame;
      const c=document.createElement('canvas');c.width=v.videoWidth;c.height=v.videoHeight;
      c.getContext('2d').drawImage(v,0,0);return c.toDataURL().split(',')[1];
    },t);
    await writeFile(artifact('r8-frame-'+String(t).padStart(2,'0')+'.png'),Buffer.from(png,'base64'));
  }
  const firstUrl=await video.getAttribute('src');
  await tap('retake-clip');
  await p.waitForFunction(()=>/Đang quay… [1-9]/.test(document.querySelector('.clip-bar')?.textContent));
  await tap('stop-clip');await video.waitFor();
  const short=await video.evaluate(async v=>{
    if(v.readyState<1)await new Promise(done=>v.addEventListener('loadedmetadata',done,{once:true}));
    if(!Number.isFinite(v.duration)){
      const end=new Promise(done=>v.addEventListener('seeked',done,{once:true}));v.currentTime=1e8;await end;
    }
    return {duration:v.duration,url:v.src};
  });
  assert.ok(short.duration>0&&short.duration<12);assert.notEqual(short.url,firstUrl);
  assert.equal(await saved(),before);await tap('close-clip');await tap('close-panel');await tap('more');await tap('new-tree');await tap('start-tree');
  await action('step').waitFor();assert.match(await action('step').innerText(),/1\. Chạm/);
  await p.waitForFunction(()=>document.body.classList.contains('inside')&&!review.app.nav.flying);
  await p.touchscreen.tap(...points[0]);await p.waitForFunction(()=>review.state.items.length>0);
  const second=await saved();assert.notEqual(second,before);
  await tap('more');await tap('archive');await tap('restore-tree');await p.waitForSelector('body.inside');
  assert.equal(await saved(),before);
  const archive=await p.evaluate(()=>JSON.parse(localStorage.getItem('noel-village-archive')));
  assert.equal(archive[0].code,second);
  // A receiver already has a different tree on this device.
  await p.evaluate(code=>localStorage.setItem('noel-village-2',code),second);
  await p.goto(origin+'/#t='+before+'&to='+encodeURIComponent('Ánh Mai'));
  await p.waitForSelector('body.ready');await action('enter').waitFor();
  // Timestamp the actual trusted tap, independent of locator scheduling.
  await p.evaluate(()=>document.addEventListener('pointerdown',()=>window.firstTap=performance.now(),{once:true,capture:true}));
  await tap('enter');await action('own').waitFor();
  const elapsed=await p.evaluate(()=>performance.now()-window.firstTap);
  assert.ok(elapsed<=25000,'Viewer '+elapsed+' ms');assert.equal(await p.locator('.dedication').innerText(),'Gửi Ánh Mai 🎄');
  await tap('viewer-share');assert.ok(await action('record-clip').isEnabled());assert.equal(await saved(),second);
  assert.deepEqual(await p.evaluate(()=>JSON.parse(localStorage.getItem('noel-village-archive'))),archive);
  await p.evaluate(()=>Object.defineProperty(window,'MediaRecorder',{configurable:true,value:undefined}));
  await tap('record-clip');await action('clip-photo').waitFor();assert.match(await p.locator('.clip-note').innerText(),/hãy lưu ảnh nhé/);
  assert.deepEqual(errors,[]);console.log('Viewer '+(elapsed/1000).toFixed(2)+' s. Archive round trip and console passed.');
}finally{await browser?.close();server.close();}
