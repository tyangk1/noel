import * as T from 'three';
import { tau, rng, V, group, mesh, oval, box, cord, lathe, ring, matte, felt, gold, instances, batch } from './craft.js';

import {cap,antlers,scarf,sack,fitting} from './accessories.js';

function hat(parent,red) {
  const path=new T.CatmullRomCurve3([[0,.215,-.014],[-.018,.34,-.018],[-.085,.48,-.015],[-.21,.55,-.005],[-.335,.515,.015],[-.397,.398,.045]].map(p=>V(...p)));
  const v=[],uv=[],idx=[],rings=24,n=40;
  for(let i=0;i<=rings;i++){
    const t=i/rings,p=path.getPoint(t),dir=path.getTangent(t),left=V(dir.y,-dir.x,0).normalize();
    const depth=new T.Vector3().crossVectors(left,dir).normalize(),r=.354*(1-t)**1.05+.008;
    for(let j=0;j<=n;j++){
      const a=tau*j/n,rr=r*(1+.022*Math.cos(5*a+t*3));
      const q=p.clone().addScaledVector(left,rr*Math.cos(a)).addScaledVector(depth,.87*rr*Math.sin(a));
      v.push(q.x,q.y,q.z);uv.push(j/n,t);
      if(i<rings&&j<n){const k=i*(n+1)+j;idx.push(k,k+n+1,k+1,k+1,k+n+1,k+n+2);}
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(v,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geo.setIndex(idx);geo.computeVertexNormals();mesh(parent,geo,red);
}
export function createSanta(parent) {
  const root=group(parent), body=group(root), head=group(body,0,.78,.005);
  const red=felt(0x9b1a30), darkRed=felt(0x771b2d), white=felt(0xf3dfc3), ivory=felt(0xfff1d3);
  const skin=new T.MeshPhysicalMaterial({color:0xf4ba93,roughness:.57,sheen:.20,sheenColor:0xffd6ba});
  const pink=matte(0xe79b83), nose=matte(0xedac8d), black=matte(0x33272b,{roughness:.41}), lashes=matte(0x562f31);
  const fixed=group(body);
  const waveArm=group(body,.286,.47,.09);
  lathe(fixed,red,[[.03,.015],[.23,.012],[.315,.07],[.355,.18],[.354,.29],[.33,.41],[.261,.54],[.19,.60],[.08,.62]]);
  oval(fixed,white,0,.080,0,.344,.075,.338);
  for(const s of [-1,1]){
    oval(fixed,darkRed,s*.16,.039,.228,.144,.15,.195);
    const shoe=oval(fixed,black,s*.191,-.065,.347,.142,.121,.194);shoe.rotation.z=s*.14;
    oval(fixed,black,s*.191,-.14,.357,.14,.038,.185);
    const arm=s>0?waveArm:fixed,dx=s>0?.286:0,dy=s>0?.47:0,dz=s>0?.09:0;
    const sleeve=oval(arm,red,s*.286-dx,.363-dy,.09-dz,.125,.221,.145);sleeve.rotation.z=s*.34;
    oval(arm,white,s*.328-dx,.241-dy,.17-dz,.115,.077,.116);
    oval(arm,darkRed,s*.322-dx,.195-dy,.232-dz,.11,.119,.112);
    oval(arm,darkRed,s*.252-dx,.21-dy,.287-dz,.047,.066,.055);
  }
  lathe(fixed,black,[[.351,.242],[.36,.252],[.352,.315],[.345,.328]]);
  box(fixed,gold,0,.285,.355,.135,.096,.028,.018);
  box(fixed,black,0,.285,.373,.084,.052,.012,.008);
  box(fixed,gold,.016,.285,.381,.061,.012,.009,.003);
  for(const y of [.403,.494]) oval(fixed,gold,0,y,.31-(y-.4)*.6,.023,.023,.018);
  const stitch=felt(0xdca586);
  for(let i=-6;i<=6;i++){
    const a=i*.18, x=.349*Math.sin(a),z=.349*Math.cos(a);
    cord(fixed,stitch,[[x-.009,.147,z],[x,.158,z+.004],[x+.009,.147,z]],.004,5,5);
  }
  batch(fixed);batch(waveArm);

  oval(head,skin,0,.015,0,.357,.324,.305);
  for(const s of [-1,1]){
    oval(head,skin,s*.34,-.01,0,.071,.085,.073);
    oval(head,pink,s*.346,-.017,.047,.042,.051,.03);
    const cheek=oval(head,pink,s*.213,-.041,.235,.082,.041,.023);cheek.rotation.y=s*.55;
  }
  const eyes=group(head);
  for(const s of [-1,1]){
    cord(eyes,lashes,[[s*.071,.045,.294],[s*.11,.025,.287],[s*.15,.022,.276],[s*.186,.038,.257]],.010,18);
    const brow=oval(head,ivory,s*.136,.108,.26,.075,.024,.034);brow.rotation.z=s*.12;
  }
  eyes.removeFromParent();
  const awake=group();
  for(const s of [-1,1]){
    oval(awake,black,s*.126,.037,.285,.022,.031,.013);
    oval(awake,ivory,s*.126-.005,.048,.298,.006,.007,.004);
  }
  oval(head,white,0,-.180,.105,.313,.235,.231);
  const fuzz=[],random=rng(74);
  for(let i=0;i<17;i++){
    const a=tau*i/17,r=.069+.016*random();
    fuzz.push({pos:[.244*Math.cos(a),-.203+.144*Math.sin(a),.207],scale:[r,r*1.15,r]});
  }
  instances(head,new T.SphereGeometry(1,12,8),white,fuzz);fuzz.length=0;
  const classic=group(),glasses=group();
  for(let i=0;i<31;i++){
    const a=tau*i/31;
    fuzz.push({pos:[.337*Math.cos(a),.219+.013*Math.cos(a),.27*Math.sin(a)],scale:[.054,.077+.008*random(),.063]});
  }
  for(let i=0;i<26;i++){
    const a=i*2.399,y=1-2*(i+.5)/26,rr=Math.sqrt(1-y*y);
    fuzz.push({pos:[-.4+.061*rr*Math.cos(a),.389+.066*y,.044+.064*rr*Math.sin(a)],scale:[.042,.043,.044]});
  }
  instances(classic,new T.SphereGeometry(1,12,8),white,fuzz);
  hat(classic,red);
  for(const s of [-1,1]){
    const mustache=oval(head,ivory,s*.087,-.108,.309,.118,.051,.057);mustache.rotation.z=s*.24;
  }
  oval(head,nose,0,-.061,.31,.092,.068,.073);
  for(const s of [-1,1]){
    const rim=ring(glasses,gold,s*.133,-.007,.293,.071,.0055);
    rim.scale.y=.73;rim.rotation.y=s*.35;
    cord(glasses,gold,[[s*.195,-.005,.27],[s*.252,.006,.203],[s*.323,.01,.074]],.0045,12,6);
  }
  cord(glasses,gold,[[-.067,-.005,.317],[0,.013,.331],[.067,-.005,.317]],.005,12,6);
  head.scale.setScalar(1.075);
  batch(head);batch(glasses);head.add(eyes,awake,classic,glasses);awake.visible=false;
  const sleep=group(root,-.32,1.33,.08), symbols=[];
  const dream=matte(0xffdfa1,{metalness:.22,emissive:0xe3a24c,emissiveIntensity:.23});
  for(let i=0;i<2;i++){
    const z=group(sleep,-i*.12,i*.17,0),r=.082+i*.021;
    for (const y of [-r*.49,r*.49]) box(z,dream,0,y,0,r,.017,.018,.006);
    box(z,dream,0,0,0,.017,r*1.37,.018,.006).rotation.z=-.73;
    z.rotation.z=.09+i*.11;batch(z);symbols.push(z);
  }
  let wakingAt=null,stirAt=-5;
  const fit=fitting();
  function dress(bits,finish){
    const hatChoice=bits&3;
    classic.visible=hatChoice===0;glasses.visible=!(bits&16);
    fit('hat',hatChoice,()=>{
      if(hatChoice!==1&&hatChoice!==2)return;
      const g=hatChoice===1?cap(head,true):antlers(head);g.position.y=.21;return g;
    },finish);
    fit('scarf',bits>>2&3,()=>{const g=scarf(body,bits>>2&3);g.position.set(0,.485,.04);return g;},finish);
    fit('sack',bits&32,()=>bits&32?sack(body):null,finish);
  }
  return {root,dress,stir(t){stirAt=t;},sleep(){wakingAt=null;sleep.visible=eyes.visible=true;awake.visible=false;body.position.y=0;},wake(t){wakingAt=t;sleep.visible=false;eyes.visible=false;awake.visible=true;},update(t){
    const breath=Math.sin(t*1.52);
    waveArm.rotation.z=wakingAt===null?0:2+.36*Math.sin((t-wakingAt)*8);
    if(wakingAt===null){
      body.scale.y=1+.012*breath;const wiggle=Math.max(0,1-(t-stirAt)/1.25);body.rotation.set(-.105,.02,.105+.19*wiggle*Math.sin((t-stirAt)*20));sleep.scale.setScalar(1+wiggle*.8);
      head.rotation.set(.095+.025*breath,.048,.14+.017*Math.sin(t*.8));
      symbols.forEach((z,i)=>{z.position.y=i*.17+.039*Math.sin(t*1.4-i*.7);});
    } else {
      const dt=t-wakingAt;body.position.y=(dt<.72?.37*Math.sin(Math.PI*dt/.72):0)+.025*Math.abs(Math.sin(dt*3));
      body.rotation.z=.084*Math.sin(dt*3);head.rotation.set(-.03,.11*Math.sin(dt*3),-.05);
    }
  }};
}
