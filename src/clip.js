import * as T from 'three';
import {family} from './catalog.js';
import {getPlacedTreeItems,recipient} from './state.js';
import {pitch} from './music.js';

const duration=25;
const formats=['video/mp4;codecs=avc1.42E01E,mp4a.40.2','video/mp4','video/webm;codecs=vp9,opus','video/webm'];
const smooth=(t,a,b)=>T.MathUtils.smoothstep(t,a,b);
const unavailable='Máy này chưa hỗ trợ quay clip — hãy lưu ảnh nhé';

// Software WebGL and the video encoder can otherwise retain a GPU surface for
// each canvas copy. Read into the same two buffers throughout the shot.
function softwareFrames(renderer,ctx,width,height){
  const gl=renderer.getContext(),pixels=new Uint8Array(width*height*4);
  const frame=ctx.createImageData(width,height),stride=width*4;
  return ()=>{
    gl.readPixels(0,0,width,height,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
    for(let y=0;y<height;y++){
      const start=(height-1-y)*stride;
      frame.data.set(pixels.subarray(start,start+stride),y*stride);
    }
    ctx.putImageData(frame,0,0);
  };
}

function director(app,sky){
  const {camera,globe,editor,music,performance:show,village}=app;
  const tree=village.surfaces.get('square-fir'),tip=tree.anchor.localToWorld(new T.Vector3(0,tree.tip,0));
  const items=getPlacedTreeItems(tree.id),ornaments=items.filter(o=>family(o.kind)==='ornaments');
  const star=items.find(o=>family(o.kind)==='toppers'),focus=new T.Vector3(),ray=new T.Vector3();
  const rotation=tree.anchor.rotation.y+.15,front=Math.atan2(Math.sin(rotation),Math.cos(rotation));
  const fairy=show.feedback.clipLights(),strands=editor.clipLights(),previous=sky.progress;
  const glint=new T.Sprite(new T.SpriteMaterial({map:globe.starMap,color:0xffedbc,depthTest:false,
    transparent:true,blending:T.AdditiveBlending}));
  glint.position.copy(star?editor.worldPoint(star.id):tip);glint.renderOrder=12;app.scene.add(glint);
  let rung=0,lit=false,sparkled=false,written=false;
  function frame(t,dt,worldTime){
    const push=smooth(t,0,3),dive=smooth(t,3,5.8),orbit=smooth(t,3.7,9);
    const rise=smooth(t,9,14),tilt=smooth(t,14,16.8),back=smooth(t,17,22.2);
    const wide=16.55/Math.sin(Math.atan(Math.tan(camera.fov*Math.PI/360)*camera.aspect));
    const distance=T.MathUtils.lerp(T.MathUtils.lerp(wide*(1-.09*push),16.9,dive)-1.4*rise-4.5*tilt,wide,back);
    const orbitYaw=.12+(front-1.55)*dive+Math.PI*orbit;
    const yaw=T.MathUtils.lerp(T.MathUtils.lerp(orbitYaw,front,rise),.12,back);
    const angle=.19+.11*dive+.13*rise-.25*tilt;
    const elevation=T.MathUtils.lerp(angle,.19,back);
    focus.set(0,T.MathUtils.lerp(T.MathUtils.lerp(7.3,tip.y*.46,dive)+tip.y*(.15*rise+.37*tilt),7.3,back),0);
    ray.set(Math.cos(elevation)*Math.sin(yaw),Math.sin(elevation),Math.cos(elevation)*Math.cos(yaw));
    camera.position.copy(focus).addScaledVector(ray,distance);camera.lookAt(focus);camera.updateMatrixWorld();
    while(ornaments.length&&rung<5&&t>=4+rung*.98){
      const o=ornaments[Math.floor(rung*ornaments.length/5)];editor.flash(o.id);music.note(pitch(o,tree),o.kind,0,.38);rung++;
    }
    if(t>=9){
      const power=smooth(t,10.45,13);
      if(t>=10.45&&!lit){lit=true;music.lights();}
      fairy.set(power,lit?(t-10.45)/2:2);strands.set(power);
    }
    glint.visible=t>=14&&t<17;
    if(glint.visible){
      const peak=Math.sin(Math.PI*smooth(t,14,17));
      glint.scale.setScalar(.45+1.65*peak);glint.material.opacity=peak*.82;
      if(!sparkled){sparkled=true;show.feedback.burst(glint.position,2);music.note(88,'flake',0,.75);}
    }
    if(!written&&t>=20){music.swell();written=true;}
    sky.reveal(t<20?-1:smooth(t,20,23.5));sky.update(t,camera);
    show.feedback.update(dt,t);editor.update(worldTime,t);
    globe.update(dt,t,(1-dive)*(.99-.15*push)+back,camera,t);
  }
  return {frame,restore(){
    fairy.restore();strands.restore();sky.reveal(previous);glint.removeFromParent();glint.material.dispose();
  }};
}

export function clipSharing(app,button,photo){
  const main=document.querySelector('main');
  let active=false;
  function note(sheet){
    if(sheet.querySelector('.clip-note'))return;
    const p=document.createElement('p');p.className='clip-note';p.textContent=unavailable;sheet.append(p);
    button(sheet,'clip-photo',photo,'story','Lưu ảnh story');
  }
  async function record(sheet,name){
    if(active)return;
    if(!window.MediaRecorder||!HTMLCanvasElement.prototype.captureStream){note(sheet);return;}
    active=true;
    let viewport,shots,mix,stream,recorder,file,url,timeout,started=0,stopping=false,cleaned=false;
    const layer=document.createElement('div');layer.id='clip-layer';layer.setAttribute('role','dialog');
    layer.setAttribute('aria-modal','true');layer.setAttribute('aria-label','Quay clip');
    const canvas=document.createElement('canvas');
    const bar=document.createElement('div');bar.className='clip-bar';
    const pill=document.createElement('span');pill.textContent='● Đang quay… 0s';bar.append(pill);
    const stopButton=button(bar,'stop-clip',stop,null,'Dừng');layer.append(canvas,bar);
    const video=document.createElement('video');const chunks=[];
    let siblings=[];
    function cleanup(){
      if(cleaned)return;cleaned=true;clearTimeout(timeout);app.clipFrame=null;
      stream?.getTracks().forEach(t=>t.stop());mix?.stream.getTracks().forEach(t=>t.stop());
      mix?.finish();shots?.restore();viewport?.restore();recorder=null;stream=null;
      canvas.remove();canvas.width=canvas.height=1;
    }
    function close(){
      app.clipPreview=false;
      cleanup();video.pause();video.removeAttribute('src');video.load();
      if(url)URL.revokeObjectURL(url);url=null;file=null;chunks.length=0;
      layer.remove();document.body.classList.remove('clip-open');
      for(const el of siblings)el.inert=false;
      document.removeEventListener('visibilitychange',hidden);
      mix?.restore();active=false;sheet.querySelector('[data-action=record-clip]')?.focus();
    }
    function hidden(){if(document.hidden)stop();}
    function stop(){
      if(stopping)return;stopping=true;
      if(recorder?.state==='recording')recorder.stop();else close();
    }
    function preview(type){
      cleanup();
      app.clipPreview=true;
      file=new File(chunks,'noel-merry-christmas.'+(type.includes('mp4')?'mp4':'webm'),{type:type.split(';')[0]});
      chunks.length=0;if(!file.size){close();note(sheet);return;}
      url=URL.createObjectURL(file);layer.replaceChildren();layer.className='clip-preview';
      const card=document.createElement('section');card.className='clip-card';layer.append(card);
      video.playsInline=true;video.autoplay=true;video.loop=true;video.muted=true;video.controls=true;video.src=url;
      video.setAttribute('aria-label','Clip cây thông');card.append(video);
      video.addEventListener('click',()=>{if(video.muted){video.muted=false;video.play().catch(()=>{});}},{once:true});
      const save=document.createElement('a');save.href=url;save.download=file.name;save.textContent='Lưu / Chia sẻ clip';
      card.append(save);
      if(navigator.canShare?.({files:[file]}))save.onclick=async e=>{
        e.preventDefault();
        try{await navigator.share({files:[file]});}catch(err){if(err.name!=='AbortError')save.onclick=null;}
      };
      else if(app.music.ios){
        const open=document.createElement('a');open.href=url;open.target='_blank';open.rel='noopener';
        open.textContent='Mở clip để nhấn giữ và lưu';card.append(open);
      }
      button(card,'retake-clip',()=>{close();record(sheet,name);},null,'Quay lại');
      button(card,'close-clip',close,'close','Đóng');save.focus();
    }
    try{
      mix=app.music.clipAudio();
      siblings=[...main.children].filter(el=>!el.inert);for(const el of siblings)el.inert=true;
      main.append(layer);document.body.classList.add('clip-open');stopButton.focus();
      document.addEventListener('visibilitychange',hidden);
      const sky=await app.performance.prepareSky();
      if(cleaned)return;
      viewport=app.clipViewport();shots=director(app,sky);
      const ctx=canvas.getContext('2d',{alpha:false,willReadFrequently:!!viewport.software});
      let gradient,drawPicture;
      function size(w){
        canvas.width=w;canvas.height=w*16/9;
        viewport.size(w,canvas.height);
        drawPicture=viewport.software?softwareFrames(app.renderer,ctx,w,canvas.height)
          :()=>ctx.drawImage(app.renderer.domElement,0,0,canvas.width,canvas.height);
        gradient=ctx.createRadialGradient(w*.5,canvas.height*.5,w*.38,w*.5,canvas.height*.5,canvas.height*.62);
        gradient.addColorStop(0,'transparent');gradient.addColorStop(1,'rgba(8,15,27,.36)');
      }
      size(viewport.weak?540:720);
      const anchor=new T.Vector3(.1,-10.2,-.7);
      let first=0,frames=0,probeAt=0,probeFrames=0,windowStart=0,windowFrames=0,reduced=canvas.width===540;
      function start(){
        stream=canvas.captureStream(30);stream.addTrack(mix.stream.getAudioTracks()[0]);
        for(const mimeType of formats){
          if(!MediaRecorder.isTypeSupported(mimeType))continue;
          try{
            recorder=new MediaRecorder(stream,{mimeType,videoBitsPerSecond:5_000_000});
            recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};
            recorder.onstop=()=>preview(recorder.mimeType||mimeType);
            recorder.onerror=()=>{if(!cleaned){recorder.onstop=null;close();note(sheet);}};
            recorder.start(1000);break;
          }catch{recorder=null;}
        }
        if(!recorder)throw Error('Recorder unavailable');
        started=performance.now();mix.start();timeout=setTimeout(stop,duration*1000);
      }
      app.clipFrame=(dt,worldTime,render)=>{
        if(stopping)return;
        try{
          const now=performance.now(),t=started?Math.min(duration,(now-started)/1000):0;
          first||=now;frames++;
          // Skip the first frames (shader compile, texture upload) before judging the device's speed.
          if(frames===8){probeAt=now;probeFrames=0;}else if(frames>8)probeFrames++;
          if(!started&&canvas.width===720&&probeAt&&now-probeAt>=700&&probeFrames*1000/(now-probeAt)<24){size(540);reduced=true;}
          // Encoders need fixed picture dimensions. If the orbit is slower than the
          // initial wide shot, lower the GL workload while keeping the encoded track stable.
          if(started&&!reduced){
            windowStart||=now;windowFrames++;
            if(now-windowStart>=1500){
              if(windowFrames*1000/(now-windowStart)<24){viewport.size(540,960);reduced=true;}
              windowStart=now;windowFrames=0;
            }
          }
          shots.frame(t,dt,worldTime);render();
          const w=canvas.width,h=canvas.height;
          drawPicture();ctx.fillStyle=gradient;ctx.fillRect(0,0,w,h);
          ctx.textAlign='center';ctx.fillStyle='#f3d696';
          if(name&&t>=22.9){
            const p=anchor.clone().project(app.camera);ctx.font='italic 500 '+w*.034+'px system-ui,-apple-system,sans-serif';
            ctx.fillText('Gửi '+name+' 🎄',(1+p.x)*w/2,(1-p.y)*h/2,w*.85);
          }
          if(t>=22){
            ctx.globalAlpha=smooth(t,22,22.6);ctx.font='600 '+w*.04+'px system-ui';
            ctx.fillText('🎄 Cây thông biết hát',w/2,h*.885);ctx.font='500 '+w*.034+'px system-ui';
            ctx.fillText('noel.yan.io.vn',w/2,h*.92);ctx.globalAlpha=1;
          }
          pill.textContent='● Đang quay… '+Math.floor(t)+'s';
          if(!started&&(viewport.weak||(probeAt&&now-probeAt>=700)))start();
        }catch{if(recorder)recorder.onstop=null;close();note(sheet);}
      };
    }catch{close();note(sheet);}
  }
  return (sheet,name)=>record(sheet,recipient||name);
}
