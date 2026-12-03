import * as T from 'three';
import {lettering} from './celebration.js';
import {shareCode} from './state.js';
import {icon} from './icons.js';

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
export function sharing(app,button,parent){
  let story=true,shotUrl=null;
  const sheet=document.createElement('div');sheet.id='photo-sheet';sheet.hidden=true;parent.after(sheet);
  const square=button(sheet,'square',()=>format(false)),portrait=button(sheet,'story',()=>format(true)),shutter=button(sheet,'shutter',capture,'camera');
  function format(value){story=value;square.setAttribute('aria-pressed',!story);portrait.setAttribute('aria-pressed',story);}
  format(true);
  const overlay=document.createElement('div');overlay.id='photo-overlay';overlay.hidden=true;document.querySelector('main').append(overlay);
  const img=new Image();img.alt='Merry Christmas!';overlay.append(img);
  const close=()=>{overlay.hidden=true;img.removeAttribute('src');if(shotUrl)URL.revokeObjectURL(shotUrl);shotUrl=null;};
  button(overlay,'close-photo',close,'close');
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
  function fallback(file){close();shotUrl=URL.createObjectURL(file);img.src=shotUrl;overlay.hidden=false;}
  async function capture(){
    sheet.hidden=true;app.music.reaction('shutter');
    const flash=document.createElement('div');flash.className='shutter-flash';document.body.append(flash);
    flash.animate([{opacity:.9},{opacity:0}],{duration:290}).onfinish=()=>flash.remove();
    // Encode synchronously to retain the shutter tap's transient activation on Safari.
    const raw=atob(photo().toDataURL('image/png').split(',')[1]),bytes=Uint8Array.from(raw,ch=>ch.charCodeAt(0));
    const file=new File([bytes],'Merry Christmas.png',{type:'image/png'});
    try{if(navigator.canShare?.({files:[file]})){await navigator.share({files:[file]});return;}}
    catch(e){if(e.name==='AbortError')return;}
    fallback(file);
  }
  const camera=button(parent,'camera',()=>{sheet.hidden=!sheet.hidden;});
  camera.setAttribute('aria-label','Photo formats');
  const share=button(parent,'share',async()=>{
    const url=location.origin+location.pathname+'#t='+shareCode();
    try{if(navigator.share){await navigator.share({url});return;}}catch(e){if(e.name==='AbortError')return;}
    let copied=false;try{await navigator.clipboard.writeText(url);copied=true;}catch{
      const input=document.createElement('textarea');input.value=url;input.style.cssText='position:fixed;opacity:0';document.body.append(input);input.select();copied=document.execCommand('copy');input.remove();}
    if(copied){share.innerHTML=icon('confirm');share.animate([{transform:'scale(.85)'},{transform:'scale(1.09)'},{transform:'scale(1)'}],350);setTimeout(()=>share.innerHTML=icon('share'),1500);}
  });
  return {dismiss(){sheet.hidden=true;close();}};
}
