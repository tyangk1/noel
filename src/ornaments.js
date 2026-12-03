import * as T from 'three';
import { tau, V, group, mesh, oval, box, cyl, ring, cord, matte, gold, felt, instances, batch } from './craft.js';

const icing=matte(0xffe7be), red=matte(0xb92b36,{roughness:.28});
const palette={ cranberry:0xbf203d, pine:0x17786a, champagne:0xeab35d };
function outline(p,shape,m,depth,bevel) {
  return mesh(p,new T.ExtrudeGeometry(shape,{depth,bevelEnabled:true,bevelThickness:bevel,bevelSize:bevel,bevelSegments:3,curveSegments:12}),m);
}
export function createBauble(color='cranberry') {
  const g=group(), tint=palette[color] ?? color;
  const glass=new T.MeshPhysicalMaterial({color:tint,metalness:.46,roughness:.16,clearcoat:1,clearcoatRoughness:.085,iridescence:.17});
  oval(g,glass,0,0,0,.20,.214,.20);
  cyl(g,gold,0,.205,0,.06,.074,.049,24);
  ring(g,gold,0,.259,0,.038,.009);
  ring(g,gold,0,-.021,0,.199,.004).rotation.x=Math.PI/2;
  batch(g); return g;
}
export function createCandyCane() {
  const g=group(), points=[];
  points.push(V(-.083,-.225,0),V(-.083,.045,0));
  for(let i=0;i<=12;i++){const a=Math.PI-i*Math.PI/12;points.push(V(Math.cos(a)*.089+.006,.13+Math.sin(a)*.092,0));}
  points.push(V(.095,.091,0));
  const path=new T.CatmullRomCurve3(points), geometry=new T.TubeGeometry(path,70,.037,14,false);
  const canvas=document.createElement('canvas');canvas.width=512;canvas.height=128;
  const c=canvas.getContext('2d',{willReadFrequently:true});c.fillStyle='#ffefce';c.fillRect(0,0,512,128);
  for(let i=-1;i<12;i++){
    const x=i*51.2;
    for(const [offset,width] of [[0,18],[22,4]]){
      c.fillStyle='#b9303e'; c.beginPath();c.moveTo(x+offset,0);c.lineTo(x+offset+width,0);
      c.lineTo(x+offset+width+51.2,128);c.lineTo(x+offset+51.2,128);c.fill();
    }
  }
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.wrapT=T.RepeatWrapping;
  mesh(g,geometry,matte(0xffffff,{map,roughness:.26}));
  for (const v of [points[0],points.at(-1)]) oval(g,icing,v.x,v.y,v.z,.036,.025,.036);
  g.rotation.z=-.16;return g;
}
export function createGingerbread() {
  const g=group(), s=new T.Shape();
  s.moveTo(-.067,.078);s.bezierCurveTo(-.19,.22,.18,.27,.084,.079);
  s.bezierCurveTo(.16,.11,.227,.119,.21,.044);s.quadraticCurveTo(.19,-.007,.111,.015);
  s.lineTo(.15,-.145);s.bezierCurveTo(.16,-.226,.074,-.237,.041,-.174);s.lineTo(0,-.11);
  s.lineTo(-.05,-.184);s.bezierCurveTo(-.10,-.239,-.174,-.21,-.151,-.142);s.lineTo(-.106,.012);
  s.bezierCurveTo(-.216,-.037,-.239,.086,-.174,.093);s.quadraticCurveTo(-.132,.095,-.067,.078);
  outline(g,s,matte(0xad632d),.042,.014);
  for(const x of [-.04,.04]) oval(g,icing,x,.145,.063,.012,.012,.008);
  cord(g,icing,[[-.036,.111,.061],[0,.096,.062],[.036,.111,.061]],.008,10);
  for(const y of [.026,-.031]) oval(g,red,0,y,.06,.018,.018,.011);
  for(const s of [-1,1]) cord(g,icing,[[s*.066,-.151,.061],[s*.092,-.145,.061],[s*.122,-.16,.061]],.008,8);
  batch(g);return g;
}
export function createGift(size=.33) {
  const g=group(),paper=felt(0x16655a),ribbon=gold;
  const h=size*.78;
  const thick=size*.07;
  box(g,paper,0,thick*.5,0,size,thick,size,.009);
  for(const s of [-1,1]){
    box(g,paper,0,h/2,s*(size-thick)/2,size,h,thick,.008);
    box(g,paper,s*(size-thick)/2,h/2,0,thick,h,size-thick*2,.007);
    box(g,ribbon,0,h/2,s*size*.502,size*.17,h,.004,.001);
    box(g,ribbon,s*size*.502,h/2,0,.004,h,size*.17,.001);
  }
  box(g,felt(0x71313c),0,thick,0,size-2*thick,thick,size-2*thick,.012);
  batch(g);
  const lid=group(g,0,h, -size*.5), top=group(lid,0,0,size*.5);
  box(top,paper,0,0,0,size*1.07,size*.16,size*1.07,.015);
  for(const turn of [0,Math.PI/2]){
    const b=box(top,ribbon,0,.002,0,size*.17,size*.17,size*1.08,.002);b.rotation.y=turn;
  }
  for(const sign of [-1,1]){
    const loop=ring(top,ribbon,sign*size*.16,size*.18,0,size*.14,size*.031);
    loop.scale.set(1.25,.73,1);loop.rotation.z=sign*.50;
  }
  oval(top,ribbon,0,size*.13,0,size*.074,size*.07,size*.064);
  batch(lid); g.userData.lid=lid;return g;
}
export function createFairyLights(){
  const g=group(), wire=matte(0x6f6435,{metalness:.62}),nodes=[];
  for(let i=0;i<45;i++){
    const t=i/44,a=t*tau*1.65;
    nodes.push([Math.sin(a)*.177,(t-.5)*.29+Math.cos(a)*.046,Math.cos(a)*.075]);
  }
  cord(g,wire,nodes,.008,64,6);
  const glow=matte(0xffd190,{emissive:0xffb357,emissiveIntensity:2.5});
  instances(g,new T.SphereGeometry(1,12,8),glow,nodes.filter((_,i)=>i%5===0).map(([x,y,z])=>({pos:[x,y-.015,z],scale:[.023,.033,.023]})));
  return g;
}
export function createStar(){
  const g=group(), s=new T.Shape();
  for(let i=0;i<10;i++){const a=Math.PI/2+i*Math.PI/5,r=i%2?.094:.203;
    s[i?'lineTo':'moveTo'](Math.cos(a)*r,Math.sin(a)*r);}
  s.closePath();
  const metal=new T.MeshPhysicalMaterial({color:0xf6c559,metalness:.83,roughness:.23,clearcoat:.5,emissive:0xc77b20,emissiveIntensity:.19});
  const star=outline(g,s,metal,.078,.015);star.position.z=-.039;
  // A folded gold face catches a different softbox reflection on each point.
  const pos=[];
  for(const face of [-1,1])for(let i=0;i<10;i++){pos.push(0,0,face*.135);for(const j of face>0?[i,i+1]:[i+1,i]){
    const a=Math.PI/2+j*Math.PI/5,r=j%2?.094:.203;pos.push(Math.cos(a)*r,Math.sin(a)*r,face*.054);}}
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.computeVertexNormals();
  mesh(g,geo,metal);cyl(g,gold,0,-.19,0,.034,.044,.087,24);batch(g);return g;
}
