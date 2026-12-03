import * as T from 'three';
import {createGift} from './ornaments.js';
import {secrets,advent} from './catalog.js';
import {secretSize,discoveryDistance} from './scale.js';
import {viewing} from './state.js';

function flags(key){
  let bits=0;
  try{bits=Number(localStorage.getItem(key))||0;}catch{}
  return {
    has:i=>!!(bits&(1<<i)),
    add(i){bits|=1<<i;try{localStorage.setItem(key,bits);}catch{}}
  };
}
export const found=flags('noel-secret-gifts'),doors=flags('noel-advent-2026');
const localDate=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Ho_Chi_Minh',year:'numeric',month:'2-digit',day:'2-digit'});
export function season(date=new Date()){
  const parts=Object.fromEntries(localDate.formatToParts(date).map(p=>[p.type,Number(p.value)]));
  if(parts.year>2026)return 26;
  if(parts.year<2026||parts.month<12)return 0;
  return Math.min(26,parts.day);
}
export function available(kind,day=season()){
  const i=secrets.indexOf(kind);if(i>=0)return found.has(i);
  const d=advent.indexOf(kind)+1;
  return !d||d<day||(d===day&&doors.has(d-1));
}

export function treasures(app,onFound){
  const {village:v,camera,globe}=app;
  const spots=[
    [v.cottage.chim,[.20,-.28,-.56]],
    [v.bridge,[.73,.078,.18]],
    [v.downhill,[.57,-.07,-.50]],
    [v.world,[9.52,.238,6.51]],
    [v.chair,[.28,.038,.42],.49]
  ];
  const point=new T.Vector3(),box=new T.BoxGeometry(1,1,1);
  const gifts=spots.map(([parent,xyz,scale=1],i)=>{
    const size=secretSize*scale/parent.getWorldScale(point).x;
    const g=createGift(size);app.finish?.(g);g.traverse(o=>{o.castShadow=false;});parent.add(g);g.position.set(...xyz);g.visible=false;
    const shine=new T.Sprite(new T.SpriteMaterial({map:globe.starMap,color:0xffdda0,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));
    g.add(shine);shine.position.y=size*.95;shine.scale.setScalar(size*1.9);
    const surface=v.surface('secret-'+i,'secret',g,box,[0,size*.49,0],[size*1.45,size*1.4,size*1.45]);
    return {g,shine,surface,size,age:found.has(i)?2:-1};
  });
  function update(dt,t){
    if(highlightAge>=0){
      highlightAge+=dt;
      beacon.visible=highlightAge>1&&highlightAge<3.7;
      if(beacon.visible){beacon.material.opacity=Math.sin((highlightAge-1)*Math.PI/2.7)**2;beacon.scale.setScalar(1.5+.45*Math.sin(t*7));}
      if(highlightAge>=3.7)highlightAge=-1;
    }
    for(const [i,gift] of gifts.entries()){
      const {g,shine,size}=gift;
      g.visible=!viewing&&app.nav.mode==='world'&&camera.position.distanceTo(g.getWorldPosition(point))<discoveryDistance;
      if(!g.visible)continue;
      if(gift.age>=0){gift.age=Math.min(2,gift.age+dt);g.userData.lid.rotation.x=-1.72*(1-Math.exp(-gift.age*6));shine.visible=gift.age<1;}
      shine.material.opacity=.57+.30*Math.sin(t*2.9+i);
      shine.scale.setScalar(size*(1.5+.32*Math.sin(t*2.9+i)));
    }
  }
  function open(id){
    const i=Number(id.slice(7)),gift=gifts[i];
    if(!gift?.g.visible||found.has(i))return;
    found.add(i);gift.age=0;
    app.performance.burst(gift.shine.getWorldPosition(point));
    [76,83,88].forEach((n,j)=>app.music.note(n,'bell',j*.105,.67));
    onFound(secrets[i]);
  }
  const beacon=new T.Sprite(new T.SpriteMaterial({map:globe.starMap,color:0xffdb8a,transparent:true,depthTest:false,depthWrite:false}));
  v.world.add(beacon);beacon.visible=false;let highlightAge=-1;
  return {update,open,highlight(){
    const index=secrets.findIndex((_,i)=>!found.has(i));
    gifts[Math.max(0,index)].g.getWorldPosition(beacon.position);beacon.position.y+=.55;highlightAge=0;
  }};
}
