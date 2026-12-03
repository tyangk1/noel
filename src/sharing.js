import * as T from 'three';
import {lettering} from './celebration.js';
import {clipSharing} from './clip.js';
import {viewing,shareCode,cleanRecipient} from './state.js';

function frame(c,w,h){
  const inset=w*.038,edge=w*.052;
  c.save();c.lineWidth=w*.0012;c.strokeStyle='#e2be7c';c.strokeRect(inset,inset,w-2*inset,h-2*inset);
  for(const [x,y,sx,sy] of [[edge,edge,1,1],[w-edge,edge,-1,1],[edge,h-edge,1,-1],[w-edge,h-edge,-1,-1]]){
    c.save();c.translate(x,y);c.scale(sx*w/1080,sy*w/1080);c.strokeStyle='#efd39c';c.fillStyle='#e5bf7c';
    c.beginPath();c.moveTo(0,103);c.lineTo(0,16);c.lineTo(16,0);c.lineTo(103,0);c.stroke();
    for(let i=0;i<5;i++){for(let j=0;j<2;j++){c.save();if(j)c.transform(0,1,1,0,0,0);
      c.translate(8+i*8,10+i*1.5);c.rotate(-.55);c.beginPath();c.ellipse(0,0,4.4,1.6,0,0,Math.PI*2);c.fill();c.restore();}}
    c.restore();
  }c.restore();
}
export function sharing(app,button){
  let story=true,shotUrl=null;
  const overlay=document.createElement('div');overlay.id='photo-overlay';overlay.hidden=true;document.querySelector('main').append(overlay);
  const img=new Image();img.alt='Merry Christmas!';overlay.append(img);
  const close=()=>{overlay.hidden=true;img.removeAttribute('src');if(shotUrl)URL.revokeObjectURL(shotUrl);shotUrl=null;};
  button(overlay,'close-photo',close,'close','Đóng');
  const download=document.createElement('a');download.textContent='Lưu ảnh';download.download='Merry Christmas.png';overlay.append(download);
  function photo(){
    const {renderer,camera,scene}=app,w=1080,h=story?1920:1080;
    const out=document.createElement('canvas');out.width=w;out.height=h;const c=out.getContext('2d');
    const old={size:renderer.getSize(new T.Vector2()),ratio:renderer.getPixelRatio(),aspect:camera.aspect,fov:camera.fov};
    const banner=app.performance.sky?.banner,visible=banner?.visible;
    try{
      if(banner)banner.visible=false;camera.aspect=w/h;
      if(camera.aspect<old.aspect)camera.fov=2*T.MathUtils.radToDeg(Math.atan(Math.tan(T.MathUtils.degToRad(old.fov)/2)*Math.min(1,old.aspect)/camera.aspect));
      camera.updateProjectionMatrix();renderer.setPixelRatio(1);renderer.setSize(w,h,false);
      renderer.render(scene,camera);c.drawImage(renderer.domElement,0,0);
    }finally{
      if(banner)banner.visible=visible;renderer.setPixelRatio(old.ratio);renderer.setSize(old.size.x,old.size.y,false);
      camera.aspect=old.aspect;camera.fov=old.fov;camera.updateProjectionMatrix();
    }
    const shade=c.createLinearGradient(0,0,0,h*.34);shade.addColorStop(0,'rgba(11,25,39,.55)');shade.addColorStop(1,'rgba(11,25,39,0)');c.fillStyle=shade;c.fillRect(0,0,w,h*.34);
    frame(c,w,h);lettering(c,w*.5,h*(story?.18:.16),w*.77);return out;
  }
  function fallback(file){close();shotUrl=URL.createObjectURL(file);img.src=download.href=shotUrl;overlay.hidden=false;}
  async function capture(){
    app.music.reaction('shutter');
    const flash=document.createElement('div');flash.className='shutter-flash';document.body.append(flash);
    flash.animate([{opacity:.9},{opacity:0}],{duration:290}).onfinish=()=>flash.remove();
    // Encode synchronously to retain the shutter tap's transient activation on Safari.
    const raw=atob(photo().toDataURL('image/png').split(',')[1]),bytes=Uint8Array.from(raw,ch=>ch.charCodeAt(0));
    const file=new File([bytes],'Merry Christmas.png',{type:'image/png'});
    try{if(navigator.canShare?.({files:[file]})){await navigator.share({files:[file]});return;}}
    catch(e){if(e.name==='AbortError')return;}
    fallback(file);
  }
  const record=clipSharing(app,button,()=>{story=true;capture();});
  function controls(sheet,play){
    const label=document.createElement('label'),name=document.createElement('input');
    label.className='recipient';label.textContent='Gửi tới (tên)';name.maxLength=24;name.autocomplete='off';
    name.type='text';label.append(name);sheet.append(label);
    for(const [format,label] of [['square','Lưu ảnh vuông'],['story','Lưu ảnh story']])
      button(sheet,format,()=>{story=format==='story';capture();},format,label);
    const clip=button(sheet,'record-clip',()=>record(sheet,cleanRecipient(name.value)),null,'Quay clip');
    const slate=document.createElement('i');slate.textContent='🎬';slate.setAttribute('aria-hidden','true');clip.prepend(slate);
    clip.setAttribute('aria-label','🎬 Quay clip');
    clip.disabled=viewing?!app.performance.completed:!app.performance.eligible();
    const share=button(sheet,'send-link',async()=>{
      const to=cleanRecipient(name.value);
      const url=location.origin+location.pathname+'#t='+shareCode()+(app.music.enabled?'&song='+app.music.selected.id:'')+(to?'&to='+encodeURIComponent(to):'');
      try{if(navigator.share){await navigator.share({url});return;}}catch(e){if(e.name==='AbortError')return;}
      let copied=false;try{await navigator.clipboard.writeText(url);copied=true;}catch{
        const input=document.createElement('textarea');input.value=url;input.style.cssText='position:fixed;opacity:0';document.body.append(input);input.select();copied=document.execCommand('copy');input.remove();}
      if(copied){share.lastElementChild.textContent='Đã sao chép';}
      else{const input=document.createElement('input');input.readOnly=true;input.value=url;input.setAttribute('aria-label','Link chia sẻ');sheet.append(input);input.select();}
    },'share','Gửi link');
    button(sheet,'play',play,'play','Nghe lại bài hát');
  }
  return {controls,dismiss:close};
}
