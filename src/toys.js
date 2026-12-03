import * as T from 'three';
import {tipSelector} from './tree.js';
import {group,mesh,box,cyl,lathe,ring,cord,matte,gold,wood,tau,batch} from './craft.js';
import {createBauble,createCandyCane,createGingerbread,createStar} from './ornaments.js';
import {cap,bow} from './accessories.js';
import {advent,secrets,palette} from './catalog.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

export const cream=matte(0xffebca), snow=matte(0xf6f7ff,{roughness:.79}), pineGreen=matte(0x285f57);
export const bark=wood(0xe1ae87), dark=matte(0x263946), brass=matte(0xc99550,{metalness:.57,roughness:.34});
export const berry=matte(0xb6424d), blush=matte(0xf2ae9c), ember=matte(0xffdc9b,{emissive:0xffb658,emissiveIntensity:1.45});
const orb=new T.SphereGeometry(1,16,12);
export function bead(p,m,x,y,z,a,b=a,c=a){const o=mesh(p,orb,m,x,y,z);o.scale.set(a,b,c);return o;}
export function beam(p,m,a,b,width,depth=width){
  const v=new T.Vector3(...a),w=new T.Vector3(...b),mid=v.clone().lerp(w,.5);
  const obj=box(p,m,...mid.toArray(),width,v.distanceTo(w),depth);
  obj.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),w.sub(v).normalize());return obj;
}
const skirtR=[.02,.65,1,.84,.02],skirtY=[1,.34,0,-.016,-.035];
function skirtPoint(k,cap,j,a){
  const lobe=.5+.5*Math.cos(8*a+k*1.7);
  const r=(.30-k*.055)*(cap?.88:1)*skirtR[j]*(.89+.11*lobe);
  const y=.17+k*.17+(cap?.05:0)+(.37-k*.018)*skirtY[j]-(j===2||j===3?lobe*.039:0);
  return [r,y];
}
let pineShell;
export function firSurface(){
  if(pineShell)return pineShell;
  const model=fir(null),skins=model.children.slice(1).map(o=>o.geometry);
  const geometry=mergeGeometries(skins);
  model.children.forEach(o=>o.geometry.dispose());
  function radiusAt(y,a){
    let radius=0;
    for(let k=0;k<4;k++)for(const cap of [false,true]){
      let [r0,y0]=skirtPoint(k,cap,0,a);
      for(let j=1;j<5;j++){
        const [r1,y1]=skirtPoint(k,cap,j,a);
        if((y0-y)*(y1-y)<=0&&y1!==y0)radius=Math.max(radius,T.MathUtils.lerp(r0,r1,(y-y0)/(y1-y0)));
        r0=r1;y0=y1;
      }
    }
    return radius;
  }
  const tips=[];
  for(let k=0;k<4;k++)for(const cap of [false,true])for(let i=0;i<48;i++){
    const a=i*tau/48;
    for(const j of [0,2]){const [r,y]=skirtPoint(k,cap,j,a);tips.push(new T.Vector3(r*Math.cos(a),y,r*Math.sin(a)));}
  }
  pineShell={geometry,radiusAt,needleTip:tipSelector(tips,(y,a)=>radiusAt(y,Math.PI/2-a)),tip:skirtPoint(3,true,0,0)[1]};
  return pineShell;
}
export function fir(p,h=1,far=false){
  const root=group(p);cyl(root,bark,0,h*.18,0,h*.062,h*.081,h*.36,12);
  // Scalloped skirts have sagging tips and a second, shorter blanket of snow.
  for(let k=0;k<4;k++)for(const cap of [false,true]){
    const pts=[],idx=[],n=far?16:48;
    for(let j=0;j<5;j++)for(let i=0;i<=n;i++){
      const a=tau*i/n,[r,y]=skirtPoint(k,cap,j,a);
      pts.push(h*r*Math.cos(a),h*y,h*r*Math.sin(a));
      if(j&&i){const b=j*(n+1)+i;idx.push(b-n-2,b-1,b,b-n-2,b,b-n-1);}
    }
    const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pts,3));geo.setIndex(idx);geo.computeVertexNormals();
    // Profiles wind from their apex down to the rim.
    const ix=geo.index.array;for(let j=0;j<ix.length;j+=3)[ix[j],ix[j+2]]=[ix[j+2],ix[j]];
    geo.computeVertexNormals();mesh(root,geo,cap?snow:pineGreen);
  }
  return root;
}
export function lantern(p,x,y,z,s=1){
  const g=group(p,x,y,z);g.scale.setScalar(s);
  cyl(g,dark,0,.08,0,.27,.21,.16,6);
  const glass=ember.clone();glass.name='lantern-glass';
  cyl(g,glass,0,.40,0,.255,.19,.52,6);
  for(let i=0;i<6;i++){const a=i*tau/6;beam(g,brass,[.19*Math.sin(a),.13,.19*Math.cos(a)],[.26*Math.sin(a),.69,.26*Math.cos(a)],.03);}
  cyl(g,dark,0,.70,0,.31,.275,.08,6);cyl(g,dark,0,.84,0,.058,.33,.25,6);bead(g,brass,0,1.0,0,.064);return g;
}
export function lamp(p){
  const g=group(p);
  lathe(g,dark,[[.22,0],[.23,.09],[.17,.15],[.14,.25],[.09,.33],[.065,1.85],[.12,1.91],[.12,1.98]]);
  for(const y of [.13,.33,1.65,1.89])cyl(g,brass,0,y,0,y<.2?.19:.10,y<.2?.19:.10,.047,16);
  lantern(g,0,1.94,0,.80);return g;
}
function giftBox(g,m,x,y,z,s){
  box(g,m,x,y+s*.39,z,s,s*.78,s,.034);
  box(g,m,x,y+s*.79,z,s*1.055,s*.13,s*1.055,.025);
  for(const rot of [0,Math.PI/2])box(g,brass,x,y+s*.43,z,s*.16,s*.87,s*1.061,.005).rotation.y=rot;
  for(const sign of [-1,1]){const loop=ring(g,brass,x+sign*s*.12,y+s*.94,z,s*.127,s*.028);loop.scale.y=.64;loop.rotation.z=sign*.45;}
}
function snowman(p,m,bits){
  bead(p,snow,0,.38,0,.49,.42,.44);bead(p,snow,0,.94,.015,.345,.32,.32);
  for(const x of [-.114,.114])bead(p,dark,x,1.01,.306,.032);
  for(const x of [-.17,.17])bead(p,blush,x,.94,.27,.062,.038,.02);
  if(bits&16)bead(p,dark,0,.96,.34,.051);
  else {const nose=cyl(p,matte(0xe28741),0,.96,.37,.006,.055,.18,12);nose.rotation.x=Math.PI/2;}
  for(const y of [.36,.56])bead(p,dark,0,y,.437,.037);
  const scarfMat=[m,pineGreen,cream][bits>>2&3];
  cyl(p,scarfMat,0,.704,0,.31,.34,.113,32);box(p,scarfMat,.18,.55,.29,.13,.32,.07,.029).rotation.z=.18;
  const brim=dark.clone(),crown=m.clone();brim.name=crown.name='snow-cap';
  if((bits&3)===2){const hat=cap(p);hat.position.y=1.16;hat.scale.setScalar(.86);}
  else if(bits&1){bead(p,crown,0,1.245,0,.30,.227,.273);cyl(p,brim,0,1.211,0,.305,.307,.075);bead(p,cream,0,1.46,0,.065);}
  else {cyl(p,brim,0,1.216,0,.36,.36,.052,32);cyl(p,crown,0,1.35,0,.223,.246,.25,28);}
  if(!(bits&32))for(const sign of [-1,1]){beam(p,bark,[sign*.40,.5,.015],[sign*.70,.81,.09],.046);beam(p,bark,[sign*.58,.69,.06],[sign*.61,.84,.02],.033);}
}
export function bird(p,m=berry){
  bead(p,m,0,.16,0,.21,.17,.15);bead(p,m,.12,.29,0,.13);bead(p,cream,.153,.224,.068,.084,.078,.073);
  bead(p,bark,-.038,.19,.124,.132,.076,.043);bead(p,dark,.193,.316,.089,.019);
  const bill=cyl(p,brass,.257,.279,0,.003,.048,.12,8);bill.rotation.z=-Math.PI/2;
  bead(p,m,-.204,.197,0,.14,.044,.054).rotation.z=-.31;
  for(const x of [-.05,.06])beam(p,brass,[x,.02,.012],[x,.085,0],.018);
}
function flake(p,m){
  for(let i=0;i<6;i++){const arm=group(p);arm.rotation.z=i*tau/6;beam(arm,m,[0,0,0],[0,.23,0],.025);
    for(const s of [-1,1])beam(arm,m,[0,.12,0],[s*.064,.184,0],.022);}
}
function sled(p,m){
  for(const x of [-.31,.31]){
    cord(p,brass,[[x,.09,-.65],[x,.06,.36],[x,.09,.59],[x,.27,.74],[x,.34,.69]],.041,18);
    for(const z of [-.38,.35])beam(p,bark,[x,.09,z],[x,.29,z],.06);
  }
  for(let i=-1;i<=1;i++)box(p,m,i*.222,.32,0,.204,.094,1.15,.035);
  cord(p,cream,[[-.31,.28,.69],[0,.09,1],[.31,.28,.69]],.018,16);
}
// Collectible models share one local ornament envelope. The editor supplies
// the world-space scale from the host tree, including for a shared village.
function collectible(kind,m,colour){
  const g=group(),part=group(g);
  const pearl=matte(0xe8edfa,{metalness:.42,roughness:.19});
  const glass=new T.MeshPhysicalMaterial({color:0xb4e4f7,metalness:.28,roughness:.12,clearcoat:1,iridescence:.62});
  function miniature(name,s,y,override){
    const obj=toy(name,colour);obj.scale.multiplyScalar(s);obj.position.y=y;
    if(override)obj.traverse(o=>{if(o.isMesh)override(o);});part.add(obj);return obj;
  }
  function star(material,r,depth){
    const shape=new T.Shape();
    for(let i=0;i<10;i++){const a=Math.PI/2+i*Math.PI/5,d=i%2?r*.47:r;shape[i?'lineTo':'moveTo'](Math.cos(a)*d,Math.sin(a)*d);}
    shape.closePath();return mesh(part,new T.ExtrudeGeometry(shape,{depth,bevelSize:.009,bevelThickness:.009,bevelSegments:2}),material);
  }
  switch(kind){
    case 'crystalDeer':miniature('deer',.285,-.21,o=>{if(o.material===bark)o.material=gold;else if(o.material!==dark)o.material=glass;}).rotation.y=.49;break;
    case 'glassSanta':{
      bead(part,berry,0,-.089,0,.145,.129,.115);bead(part,blush,0,.045,0,.122);
      bead(part,pearl,0,-.009,.054,.124,.083,.080);bead(part,blush,0,.044,.117,.035);
      for(const s of [-1,1]){bead(part,dark,s*.043,.069,.101,.013);bead(part,dark,s*.075,-.19,.045,.055,.035,.06);}
      const hat=cap(part);hat.scale.setScalar(.38);hat.position.y=.11;break;}
    case 'snowGlobe':{
      lathe(part,brass,[[.115,-.21],[.16,-.19],[.149,-.12],[.13,-.105]]);
      const dome=glass.clone();dome.transparent=true;dome.opacity=.25;dome.depthWrite=false;
      bead(part,dome,0,.029,0,.181);bead(part,snow,0,-.101,0,.115,.042,.115);
      fir(part,.23).position.y=-.099;
      for(let i=0;i<11;i++)bead(part,pearl,.125*Math.sin(i*2.4),-.074+i*.019,.088*Math.cos(i*2.4),.011);break;}
    case 'goldCone':miniature('cone',.91,0,o=>{o.material=o.material===bark?gold:brass;});break;
    case 'aurora':{
      glass.color.set(0x9adad8);glass.iridescence=1;glass.iridescenceThicknessRange=[130,590];
      bead(part,glass,0,0,0,.19,.196,.19);
      for(const [i,c] of [0xb4aceb,0x9ae5ce,0xffc7da].entries()){
        const arc=ring(part,matte(c,{metalness:.55,roughness:.18}),0,0,0,.188,.009);
        arc.rotation.set(.95+i*.16,.4,i*.24);
      }break;}
    case 'ribbon':case 'velvetBow':{const b=group(part);b.scale.setScalar(.95);bow(b,kind==='ribbon'?m:pineGreen);break;}
    case 'soldier':case 'plumSoldier':{
      const coat=kind==='soldier'?m:matte(0x804967);
      cyl(part,coat,0,0,0,.094,.088,.165);bead(part,blush,0,.105,0,.078);
      cyl(part,dark,0,.191,0,.079,.084,.085);box(part,gold,0,.193,.078,.05,.031,.009);
      for(const s of [-1,1]){cyl(part,dark,s*.043,-.13,0,.033,.031,.12);bead(part,dark,s*.042,.117,.073,.012);bead(part,coat,s*.11,.001,0,.034,.079,.037);}
      for(const y of [-.034,0,.034])bead(part,gold,0,y,.09,.013);break;}
    case 'cocoa':case 'candleCup':{
      lathe(part,m,[[.09,-.14],[.124,-.12],[.138,.10],[.125,.11]]);
      ring(part,brass,.135,-.008,0,.073,.02);cyl(part,kind==='cocoa'?bark:cream,0,.094,0,.12,.12,.014);
      if(kind==='cocoa')for(let i=0;i<3;i++)bead(part,cream,.047*Math.sin(i*2.1),.117,.045*Math.cos(i*2.1),.037,.029,.035);
      else bead(part,ember,0,.16,0,.032,.068,.031);break;}
    case 'mitten':case 'stripedMitten':{
      bead(part,m,0,.018,0,.12,.151,.069);bead(part,m,-.105,-.006,0,.064,.085,.051).rotation.z=.47;
      box(part,cream,.01,-.13,0,.202,.075,.122,.023);
      if(kind==='stripedMitten')for(const y of [-.04,.01,.06])bead(part,pearl,0,y,.005,.117,.017,.067);break;}
    case 'starCookie':case 'icedStar':case 'wishStar':{
      star(kind==='wishStar'?gold:bark,.199,.044);const icing=star(kind==='icedStar'?pearl:kind==='wishStar'?ember:m,.153,.012);icing.position.z=.052;
      bead(part,cream,0,0,.071,.028);break;}
    case 'hollySprig':case 'mistletoe':{
      for(const s of [-1,1]){const leaf=bead(part,pineGreen,s*.083,.054,0,.06,.145,.025);leaf.rotation.z=-s*.69;
        beam(part,brass,[0,-.04,.022],[s*.146,.133,.024],.009);}
      for(let i=0;i<3;i++)bead(part,kind==='mistletoe'?pearl:berry,.055*Math.sin(i*2.1),-.057+.045*Math.cos(i*2.1),.04,.056);break;}
    case 'miniLantern':miniature('lantern',.38,-.19);break;
    case 'train':case 'nightTrain':{
      const paint=kind==='train'?m:pineGreen;
      box(part,paint,0,-.042,0,.35,.12,.132,.02);box(part,paint,-.076,.062,0,.146,.12,.13,.012);
      box(part,brass,-.076,.133,0,.182,.032,.165,.009);cyl(part,dark,.088,.047,0,.035,.025,.078);
      for(const s of [-1,1]){box(part,ember,-.076,.069,s*.068,.081,.064,.009);for(const x of [-.11,.11])bead(part,brass,x,-.124,s*.067,.051,.051,.025);}break;}
    case 'rocker':{
      const horse=miniature('deer',.23,-.12);horse.rotation.y=1.14;
      cord(part,brass,[[-.19,-.126,0],[-.11,-.173,0],[0,-.18,0],[.11,-.173,0],[.19,-.126,0]],.021);break;}
    case 'snowFairy':{
      lathe(part,m,[[.133,-.14],[.10,-.065],[.048,.052]]);bead(part,blush,0,.105,0,.066);
      bead(part,cream,-.015,.15,-.015,.067,.039,.059);
      for(const s of [-1,1]){bead(part,glass,s*.086,.046,-.02,.048,.12,.023).rotation.z=-s*.64;bead(part,dark,s*.024,.11,.06,.008);}
      break;}
    case 'peppermint':{
      bead(part,cream,0,0,0,.169,.169,.049);
      for(let i=0;i<8;i++){const arm=group(part);arm.rotation.z=i*tau/8;cord(arm,berry,[[0,0,.05],[.039,.071,.047],[.061,.146,.025]],.017,12);}
      break;}
    case 'blueJay':case 'winterRobin':{const b=group(part,0,-.14,0);b.scale.setScalar(.76);b.rotation.y=-.48;bird(b,kind==='blueJay'?matte(0x517da1):berry);break;}
    case 'gingerHouse':miniature('bakery',.34,-.19);break;
    case 'silverBell':case 'brassBell':miniature('bell',1,0,o=>o.material=kind==='silverBell'?pearl:gold);break;
    case 'pearlDrop':miniature('drop',.84,0,o=>{if(o.material!==gold)o.material=pearl;});break;
  }
  part.updateMatrixWorld(true);
  const bounds=new T.Box3().setFromObject(part),span=bounds.getSize(new T.Vector3());
  const scale=.40/Math.max(span.x,span.y,span.z);
  part.scale.setScalar(scale);part.position.copy(bounds.getCenter(new T.Vector3())).multiplyScalar(-scale);
  if(kind==='blueJay'||kind==='winterRobin'){
    g.userData.perch=new T.Vector3(0,-.14+.02*.76,0).multiplyScalar(scale).add(part.position);
  }else ring(g,gold,0,span.y*scale/2+.025,0,.031,.007);
  return g;
}
export function toy(kind,colour=0,bits=0){
  const g=group(),m=matte(palette[colour],{roughness:.48}), attach=obj=>g.add(obj);
  if(advent.includes(kind)||secrets.includes(kind))return collectible(kind,m,colour);
  switch(kind){
    case 'bauble':case 'onion':case 'drop':case 'glitter':case 'matte':{
      const b=createBauble(palette[colour]);attach(b);
      if(kind==='onion'||kind==='drop'){
        b.children[0].geometry=b.children[0].geometry.clone();
        const geom=b.children[0].geometry,pos=geom.attributes.position;
        for(let i=0;i<pos.count;i++){const y=pos.getY(i),r=kind==='onion'?1-.36*y:.90-.48*y;pos.setXYZ(i,pos.getX(i)*r,y*(kind==='drop'?1.4:1.14),pos.getZ(i)*r);}geom.computeVertexNormals();
      }
      if(kind==='matte'){b.children[0].material.roughness=.94;b.children[0].material.clearcoat=0;}
      if(kind==='glitter')for(let i=0;i<42;i++){const y=1-2*i/42,r=Math.sqrt(1-y*y);bead(g,brass,.202*r*Math.cos(i*2.4),y*.216,.202*r*Math.sin(i*2.4),.013);}
      break;}
    case 'cane':{const b=createCandyCane();b.children[0].material.color.set(palette[colour===0?3:colour]);attach(b);break;}
    case 'cookie':{const b=createGingerbread();b.children.filter(o=>o.material?.color.getHex()===0xb92b36).forEach(o=>o.material=m);attach(b);break;}
    case 'bird':bird(g,m);break;
    case 'cone':for(let i=0;i<27;i++){const y=i/26,r=.105*Math.sin(Math.PI*y);bead(g,i%4?bark:m,Math.cos(i*2.4)*r,y*.40-.20,Math.sin(i*2.4)*r,.073,.076,.071);}break;
    case 'flake':case 'snowStar':flake(g,kind==='snowStar'?ember:m);break;
    case 'bell':lathe(g,m,[[.022,.16],[.10,.12],[.114,.02],[.136,-.069],[.174,-.12],[.17,-.14],[.14,-.14]]);bead(g,brass,0,-.13,0,.047);break;
    case 'hat':lathe(g,m,[[.15,-.10],[.135,-.02],[.09,.088],[.019,.19]]);bead(g,cream,0,.19,0,.05);cyl(g,cream,0,-.10,0,.16,.16,.065);break;
    case 'icicle':lathe(g,m,[[.001,-.3],[.056,-.03],[.082,.13],[.034,.18]]);break;
    case 'parcel':giftBox(g,m,0,-.13,0,.32);break;
    case 'goldStar':case 'silverStar':{const s=createStar();if(kind==='silverStar')s.traverse(o=>{if(o.isMesh)o.material=matte(0xd8e8fc,{metalness:.72,roughness:.22});});attach(s);break;}
    case 'snowmanS':case 'snowmanL':case 'snowman':snowman(g,m,bits);g.scale.setScalar(kind==='snowmanS'?.66:kind==='snowmanL'?1.38:1);break;
    case 'giftLarge':case 'gifts':giftBox(g,m,-.20,0,0,.72);giftBox(g,pineGreen,.37,0,.23,.42);giftBox(g,berry,-.18,.635,0,.41);if(kind==='giftLarge')g.scale.setScalar(1.5);break;
    case 'lamp':attach(lamp());break;
    case 'bench':for(const x of [-.55,.55]){for(const z of [-.22,.2])box(g,dark,x,.22,z,.09,.44,.09);box(g,dark,x,.57,-.22,.08,.82,.08);}
      for(let i=-1;i<=1;i++)box(g,bark,0,.44,i*.18,1.5,.095,.15,.025);
      for(const y of [.73,.93])box(g,m,0,y,-.22,1.5,.15,.09,.025);break;
    case 'sled':sled(g,m);break;
    case 'deer':{
      const fur=matte(0xb8794f);bead(g,fur,0,.56,0,.31,.29,.47);bead(g,fur,0,.99,.36,.28,.30,.25);bead(g,cream,0,.90,.55,.19,.128,.14);bead(g,m,0,.95,.676,.065);
      for(const s of [-1,1]){bead(g,dark,s*.137,1.02,.561,.032);bead(g,fur,s*.25,1.15,.32,.12,.073,.06).rotation.z=s*.42;
        for(const z of [-.23,.22])cyl(g,fur,s*.166,.22,z,.076,.056,.42,12);
        beam(g,bark,[s*.14,1.22,.32],[s*.25,1.57,.28],.043);beam(g,bark,[s*.21,1.43,.29],[s*.36,1.50,.28],.043);}break;}
    case 'bakery':box(g,bark,0,.35,0,.79,.7,.66,.055);for(const s of [-1,1])box(g,snow,s*.23,.80,0,.57,.10,.81,.035).rotation.z=-s*.55;box(g,m,0,.23,.34,.27,.44,.04,.055);
      for(const x of [-.25,.25])box(g,ember,x,.38,.34,.15,.20,.04,.025);break;
    case 'arch':for(const s of [-1,1]){const cane=createCandyCane();cane.scale.set(s*5,5,5);cane.position.set(-s*.38,1.14,0);attach(cane);}break;
    case 'pine':{
      const sapling=fir(g,2.2),style=bits&3;
      if(!style){const shoots=matte(0x518369);sapling.children.forEach(o=>{if(o.material===snow)o.material=shoots;});}
      if(style){
        const needles=matte([0,0x578878,0xd78fa9,0xcb8b37][style],{metalness:style===3?.58:.05});
        const tips=matte([0,0xf1faff,0xffcfe1,0xffda74][style],{metalness:style===3?.7:.06});
        sapling.children.forEach(o=>{if(o.material===pineGreen)o.material=needles;else if(o.material===snow)o.material=tips;});
        if(style===3)for(let i=0;i<38;i++){const y=.37+i/24,a=i*2.4,r=firSurface().radiusAt(y/2.2,a)*2.2;if(r)bead(g,ember,r*Math.cos(a),y,r*Math.sin(a),.018);}
      }
      break;}
    case 'lantern':lantern(g,0,0,0);break;
    case 'wreath':ring(g,pineGreen,0,0,0,.29,.09);for(let i=0;i<12;i++)bead(g,i%3?m:brass,.30*Math.cos(i*tau/12),.30*Math.sin(i*tau/12),.083,.041);break;
    case 'stocking':bead(g,m,0,-.08,0,.13,.22,.078);bead(g,m,-.066,-.23,.01,.18,.10,.084);box(g,cream,0,.113,0,.31,.12,.17,.032);break;
    case 'candles':for(let i=0;i<3;i++){const h=.31+i*.14;cyl(g,i===1?m:cream,(i-1)*.18,h/2,0,.075,.081,h,16);bead(g,ember,(i-1)*.18,h+.05,0,.027,.068,.027);}break;
    case 'mail':box(g,bark,0,.55,0,.12,1.1,.12);box(g,m,0,1.10,0,.48,.36,.56,.13);box(g,brass,0,1.12,.287,.22,.028,.017);box(g,snow,0,1.28,0,.43,.07,.49,.03);break;
    case 'skates':for(const s of [-1,1]){bead(g,cream,s*.17,.19,.05,.12,.13,.24);box(g,m,s*.17,.31,-.05,.22,.29,.22,.06);box(g,brass,s*.17,.055,.04,.027,.08,.46,.012);}break;
    case 'paint':cyl(g,m,0,.15,0,.19,.17,.30);ring(g,brass,0,.31,0,.16,.019);break;
    case 'eraser':box(g,blush,0,.09,0,.43,.18,.24,.05);break;
    case 'powder':bead(g,snow,0,0,0,.26,.12,.20);for(const x of [-.12,.12])bead(g,snow,x,.09,0,.12);break;
    default:{
      const chain=['beads','holly','tinsel'].includes(kind);
      const path=Array.from({length:17},(_,i)=>[(i-8)*.046,.11*Math.cos(i*Math.PI/8),.045*Math.sin(i*.6)]);
      cord(g,chain?pineGreen:brass,path,kind==='tinsel'?.05:.016,24);
      path.filter((_,i)=>i%2===0).forEach(([x,y,z],i)=>bead(g,chain?(kind==='holly'&&i%3?pineGreen:m):kind==='rainbow'?[ember,berry,pineGreen][i%3]:ember,x,y-.025,z,.044,.06,.044));}
  }
  if(colour!==0){
    if(kind==='lamp'||kind==='lantern'||kind==='pine'){
      const accent=kind==='pine'?pineGreen:dark;
      g.traverse(o=>{if(o.material===accent)o.material=m;});
    }else if(kind==='goldStar'||kind==='silverStar'||kind==='snowStar'){
      const tint=matte(palette[colour],kind==='snowStar'
        ?{emissive:palette[colour],emissiveIntensity:1.4}
        :{metalness:.75,roughness:.25});
      g.traverse(o=>{if(o.isMesh)o.material=tint;});
    }else if(kind==='arch'){
      g.traverse(o=>{if(o.material?.map){o.material=o.material.clone();o.material.color.set(palette[colour]);}});
    }
  }
  return g;
}
