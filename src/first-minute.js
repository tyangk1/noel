import * as T from 'three';
import {hand} from './guide.js';
import {family} from './catalog.js';
import {getPlacedTreeItems,onChange,viewing,state} from './state.js';
import {topperHeight} from './scale.js';

export function firstMinute(app,{guided,project,button}){
  const {village,nav,editor,music,performance:show,camera}=app;
  const host=village.surfaces.get('square-fir'),tree=host.anchor,main=document.querySelector('main');
  const chip=button(main,'step',hint,null),ring=document.createElement('i'),label=document.createElement('span');
  chip.append(ring,label);chip.hidden=true;
  const help=document.createElement('div');help.id='step-hint';help.hidden=true;main.append(help);
  const hints=['Chạm một nhánh để treo món đầu tiên.','Vuốt ngang bên cạnh cây để xoay.','Vuốt một đường dài qua tán cây.','Chạm ngôi sao hoặc ngọn cây.','Chạm hộp quà để nghe cây hát.'];
  let stage=0,count=0,crowned=false,inside=false,helpTimer,deadline=Infinity;
  const skip=button(main,'skip-lights',()=>editor.wrap(host,1),null,'Bỏ qua');skip.hidden=true;
  const finger=document.createElement('div');finger.className='spiral-hint';finger.hidden=true;
  finger.setAttribute('aria-hidden','true');finger.innerHTML='<i>'+hand+'</i>';main.append(finger);
  const lighting=()=>guided&&inside&&stage===2&&!show.active&&!show.completed&&near();
  function hint(){
    help.textContent=hints[stage];help.hidden=false;clearTimeout(helpTimer);
    helpTimer=setTimeout(()=>help.hidden=true,3100);
  }
  function resetIdle(){deadline=performance.now()+6000;}
  document.addEventListener('pointerdown',resetIdle,true);
  document.addEventListener('pointermove',e=>{if(e.buttons)resetIdle();},true);
  document.addEventListener('keydown',resetIdle,true);
  function progress(){
    const items=getPlacedTreeItems(host.id);
    count=items.filter(o=>family(o.kind)==='ornaments'&&!o.companion).length;
    crowned=items.some(o=>family(o.kind)==='toppers');
    const wrapped=state.strokes.some(s=>s.parent===host.id&&family(s.kind)==='lights');
    stage=count>=8?(guided&&!wrapped?2:crowned?4:3):count?1:0;
    label.textContent=['1. Chạm vào cây để treo đồ','2. Treo thêm… '+count+'/8','3. Quấn đèn: vuốt vòng quanh cây ✨','4. Đặt ngôi sao trên đỉnh ⭐','5. Mở quà 🎁'][stage];
    chip.style.setProperty('--progress',(stage===4?100:Math.max(5,Math.min(count,8)*10))+'%');
    help.hidden=true;
  }
  onChange(progress);progress();
  const star=editor.template('goldStar',0).clone(true);
  const aura=new T.Sprite(new T.SpriteMaterial({map:app.globe.starMap,color:0xffd27f,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));
  star.add(aura);aura.scale.setScalar(.9);star.visible=false;app.scene.add(star);
  const socket=new T.Vector3(),goal=new T.Vector3(),right=new T.Vector3(),from=new T.Vector3();
  const scale=topperHeight(host.tip*tree.scale.y)/.452;
  const target=button(main,'floating-star',launch,null);target.hidden=true;target.setAttribute('aria-label','Đặt ngôi sao lên đỉnh');
  let flight=-1,arrival=0,velocity=0,dragging=false;
  const near=()=>nav.mode==='world'&&show.tree()===host.id&&nav.distance<nav.overview*.65;
  function launch(){
    if(!star.visible||flight>=0||stage!==3)return;
    flight=0;from.copy(star.position);target.hidden=true;music.reaction('whoosh');
  }
  function tapTop(x,y){
    if(!star.visible||stage!==3)return false;
    const p=project(socket);
    if(Math.hypot(p.x-x,p.y-y)>40)return false;launch();return true;
  }
  const badge=document.createElement('span');badge.className='tap-glint';badge.hidden=true;main.append(badge);
  let glintAge=1;
  function glint(x,y,message){
    glintAge=0;badge.hidden=false;badge.textContent=message;badge.style.opacity='1';
    badge.style.left=x+'px';badge.style.top=y+'px';
  }
  app.comboGlint=(n,p)=>{const {x,y}=project(p);glint(x,y,'x'+n);};
  function update(dt,t){
    if(!badge.hidden){
      glintAge+=dt;badge.hidden=glintAge>=1;
      badge.style.opacity=Math.min(1,(1-glintAge)*3);
      badge.style.transform='translate(12px,'+(-10-20*glintAge)+'px)';
    }
    const active=inside&&!viewing&&!show.active&&!show.completed;
    chip.hidden=!(guided&&active);
    if(chip.hidden)help.hidden=true;
    if(active&&!chip.hidden&&performance.now()>deadline){
      deadline=Infinity;show.feedback.shimmer();chip.animate([{filter:'brightness(1)'},{filter:'brightness(1.55)'},{filter:'brightness(1)'}],850);
    }
    if(!dragging&&Math.abs(velocity)>.01){
      tree.rotation.y+=velocity*dt;velocity*=Math.exp(-dt*5.5);
    }
    const lightsHint=lighting();
    skip.hidden=finger.hidden=!lightsHint;
    const offer=inside&&!viewing&&!show.active&&stage===3&&(!guided||show.feedback.lightsReady)&&(near()||flight>=0);
    star.visible=offer;
    if(!offer){target.hidden=true;flight=-1;arrival=0;return;}
    socket.set(0,host.tip,0);tree.localToWorld(socket);
    goal.copy(socket);goal.y+=.20*scale;
    star.scale.setScalar(scale);star.rotation.y=.15;
    if(flight>=0){
      flight+=dt;const k=Math.min(1,flight/.63);
      star.position.lerpVectors(from,goal,k*k*(3-2*k));star.position.y+=Math.sin(k*Math.PI)*.8;
      star.rotation.y+=Math.sin(k*Math.PI)*1.7;
      if(k===1){
        editor.place('goldStar',0,{surface:host,point:socket,normal:new T.Vector3(0,1,0)});
        star.visible=false;flight=-1;
      }
    }else{
      arrival=Math.min(1,arrival+dt/.65);
      right.setFromMatrixColumn(camera.matrixWorld,0);
      star.position.copy(socket).addScaledVector(right,1.65+(1-arrival)**2*1.4);
      star.position.y+=-1.7+.16*Math.sin(t*2.6);star.rotation.y+=.32*Math.sin(t*2);
      aura.material.opacity=.65+.18*Math.sin(t*3);
      const p=project(star.position);target.hidden=false;target.style.left=p.x+'px';target.style.top=p.y+'px';
    }
  }
  return {enter(){inside=true;resetIdle();},near,tapTop,glint,update,lighting,get readyForGift(){return !guided||stage===4||show.completed;},get count(){return count;},get clustering(){return guided&&stage<2&&!show.completed;},
    startTurn(){dragging=true;velocity=0;music.reaction('creak');},
    turn(dx,elapsed){const angle=dx*.009;tree.rotation.y+=angle;velocity=T.MathUtils.clamp(angle/Math.max(.016,elapsed),-4,4);},
    stopTurn(){dragging=false;},stopMotion(){velocity=0;dragging=false;}};
}
