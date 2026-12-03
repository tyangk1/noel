import * as T from 'three';
import { V, tau, rng, group, wood, matte, gold, mesh, cyl, lathe, ring, contact } from './craft.js';

import {treeTip as tip} from './scale.js';

const levels = 11;
// Sample the outermost needles in cylindrical cells, then bridge the small gaps
// between whorls. The same profile drives raycasting and restored attachments.
function needleShell(vertices) {
  const rows=34,sectors=48,base=.65,grid=new Float32Array((rows+1)*sectors);
  const tips=new Array(grid.length);
  const index=(row,sector)=>row*sectors+(sector+sectors)%sectors;
  // Each needle has four vertices. Only the fourth is its free endpoint.
  for(let i=9;i<vertices.length;i+=12){
    const x=vertices[i],y=vertices[i+1],z=vertices[i+2];
    const row=Math.round((y-base)/(tip-base)*rows);
    if(row<0||row>=rows)continue;
    const bin=index(row,Math.round(Math.atan2(x,z)*sectors/tau));
    const r=Math.hypot(x,z);
    if(r>grid[bin]){grid[bin]=r;tips[bin]=V(x,y,z);}
  }
  const points=[],indices=[],radii=[];
  for(let row=0;row<=rows;row++)for(let j=0;j<sectors;j++){
    let radius=0;
    for(let dy=-1;dy<=1;dy++)for(let da=-1;da<=1;da++){
      const r=grid[index(T.MathUtils.clamp(row+dy,0,rows),j+da)];
      radius=Math.max(radius,r*(1-.055*Math.abs(da)-.065*Math.abs(dy)));
    }
    radius=row===rows?.005:Math.max(.012,radius*.965);
    radii.push(radius);
    const a=tau*j/sectors;
    points.push(radius*Math.sin(a),base+(tip-base)*row/rows,radius*Math.cos(a));
    if(row<rows){const k=index(row,j),l=index(row,j+1);indices.push(k,l,k+sectors,l,l+sectors,k+sectors);}
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(points,3));geometry.setIndex(indices);geometry.computeVertexNormals();
  function radiusAt(y,a){
    const row=T.MathUtils.clamp((y-base)/(tip-base)*rows,0,rows),j=(a/tau%1+1)%1*sectors;
    const lo=Math.floor(row),hi=Math.min(lo+1,rows),col=Math.floor(j);
    const at=r=>T.MathUtils.lerp(radii[index(r,col)],radii[index(r,col+1)],j-col);
    return T.MathUtils.lerp(at(lo),at(hi),row-lo);
  }
  const needleTip=tipSelector(tips.filter(Boolean),radiusAt);
  return {geometry,base,radiusAt,needleTip,maxRadius:Math.max(...radii)};
}
// Store the shell depth once. The query uses the current ornament diameter
// and the tree's vertical / radial scales, including the slim tree style.
export function tipSelector(points,radiusAt){
  const tips=points.map(p=>{const angle=Math.atan2(p.x,p.z),radius=Math.hypot(p.x,p.z);
    return {p,angle,radius,depth:radiusAt(p.y,angle)-radius};});
  const highest=Math.max(...tips.map(t=>t.p.y));
  return (aim,diameter,verticalScale,drop)=>{
    const minY=Math.min(aim.y,highest),targetY=Math.min(highest,aim.y+drop);
    let best=null,score=Infinity;
    for(const {p,depth,angle,radius} of tips){
      if(depth>diameter*.6||p.y<minY)continue;
      const distance=(p.x-aim.x)**2+(p.z-aim.z)**2+((p.y-targetY)*verticalScale)**2;
      if(distance>=score)continue;
      if(drop>0&&radiusAt(p.y-drop,angle)-radius>diameter*.5)continue;
      best=p;score=distance;
    }
    // A hit on the very last shoot can be higher than every exposed endpoint.
    if(!best)for(const tip of tips){
      if(tip.depth<=diameter*.6&&(!best||tip.p.y>best.y))best=tip.p;
    }
    return aim.copy(best);
  };
}
const active = { root: null, sockets: [] };
export function getAttachPoints() {
  return active.sockets.map(p => active.root.localToWorld(p.clone()));
}
export function getStarSocket() {
  const p=V(0,tip,0);
  return active.root ? active.root.localToWorld(p) : p;
}

export function createTree(parent, indoor=false) {
  const root=group(parent), random=rng(2512);
  if(!indoor){active.root=root; active.sockets=[];}
  contact(root,0,.038,0,2.45,1.7,.5);
  const pot=wood(0x855348);
  lathe(root,pot,[[0,.045],[.31,.045],[.35,.085],[.38,.41],[.39,.44],[.39,.48],[.33,.48],[.32,.43]]);
  for (const [r,y] of [[.347,.11],[.382,.395],[.383,.459]]) ring(root,gold,0,y,0,r,.011).rotation.x=Math.PI/2;
  cyl(root,wood(0x97674f),0,1.98,0,.015,.095,3.42);

  const verts=[], colors=[], indices=[];
  const deep = new T.Color(), pale = new T.Color(), along=V(0,0,0), side=V(0,0,0);
  const greens=[0x12402d,0x204e32,0x2c5b3c,0x316347,0x467454,0x3e6744];
  function needle(a,b,width,shade,sun=1) {
    along.subVectors(b,a);
    side.set(along.z,0,-along.x).normalize().multiplyScalar(width);
    const k=verts.length/3, bend=a.clone().lerp(b,.48);
    verts.push(a.x,a.y,a.z,bend.x+side.x,bend.y+width*.24,bend.z+side.z,
      bend.x-side.x,bend.y+width*.24,bend.z-side.z,b.x,b.y,b.z);
    deep.setHex(shade).multiplyScalar(.47*sun); pale.setHex(shade).multiplyScalar(1.18*sun);
    for (const col of [deep,pale,pale,pale]) colors.push(col.r,col.g,col.b);
    indices.push(k,k+1,k+2,k+2,k+1,k+3);
  }
  // Each bough carries overlapping fern-like sprays with individually tapered needles.
  for (let i=0;i<levels;i++) {
    const h=.95+i*.248, radius=1.03*Math.pow((tip-h)/(tip-.95),.83);
    const count= Math.round(15-i*.72);
    const phase=i*2.399+random()*.25;
    for(let j=0;j<count;j++) {
      const angle=phase+tau*(j+(random()-.5)*.26)/count;
      const radial=V(Math.sin(angle),0,Math.cos(angle)), cross=V(radial.z,0,-radial.x);
      const length=radius*(.85+.24*random()), drop=.14+radius*.18;
      const stagger=(random()-.5)*.167, lift=(random()-.5)*.17;
      const at=t=>radial.clone().multiplyScalar(length*t).setY(h+stagger-drop*Math.sin(t*Math.PI*.68)+(.075+lift)*t*t);
      if(!indoor && j%2===0 && i%2===0) active.sockets.push(at(.98));
      const baseColor=greens[Math.floor(random()*greens.length)];
      for(let k=0;k<10;k++) {
        const t=.08+.09*k, base=at(t);
        for(const sign of [-1,1]) {
          const reach=(.09+.17*radius)*(1.12-.60*t)*(.8+.36*random());
          const end=base.clone().addScaledVector(cross,sign*reach).addScaledVector(radial,reach*1.02);
          end.y+=reach*(.17+random()*.54);
          needle(base,end,.021+.026*radius,baseColor,.54+.48*t);
          for(let m=0;m<6;m+=indoor?2:1) {
            const f=m/6, joint=base.clone().lerp(end,f);
            for(const s of [-1,1]) {
              const len=(.055+.08*radius)*(1-.42*f)*(.8+.35*random());
              const point=joint.clone().addScaledVector(radial,len*(.73+s*.49))
                .addScaledVector(cross,sign*len*(.67-s*.51));
              point.y+=len*(.38+random()*.48);
              needle(joint,point,.010+.009*radius,greens[(i+j+k+m)%greens.length],.55+.5*t);
            }
          }
        }
      }
    }
  }
  // Short upright shoots fill the space between the drooping mature whorls.
  for(let i=0;i<(indoor?340:850);i++){
    const f=random(),y=.88+2.65*f,a=tau*random(),r=(1-f)*(.15+.43*random())+.01;
    const base=V(r*Math.cos(a),y,r*Math.sin(a)),s=(1-.68*f)*(.13+.17*random());
    for(let k=0;k<8;k++){const turn=a+(k-3.5)*.28,len=s*(.77+.22*random());
      needle(base,V(base.x+len*Math.cos(turn),y+len*(.47+random()*.55),base.z+len*Math.sin(turn)),.012+.006*(1-f),greens[k%6],.63);}
  }
  for(let i=0;i<78;i++) {
    const a=i*2.399,t=i/78, y=3.39+.31*t,s=.137*(1-t)+.009;
    needle(V(0,y,0),V(Math.sin(a)*s,y+s*.86,Math.cos(a)*s),.015,greens[i%greens.length]);
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(verts,3));
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3)); g.setIndex(indices); g.computeVertexNormals();
  const foliage=mesh(root,g,matte(0xffffff,{vertexColors:true,side:T.DoubleSide,roughness:.81}));
  root.userData.foliage=foliage;
  const attribute=g.getAttribute('color'),original=attribute.array.slice();
  const tint=new T.Color(),light=new T.Color();
  let previous=0;
  root.userData.styleNeedles=style=>{
    if(style===previous)return;
    previous=style;
    if(!style)attribute.array.set(original);
    else{
      const base=[0,0x366251,0xc06e91,0x985422][style],tipColor=[0,0xf1fbff,0xffd2de,0xffdf83][style];
      const shade=new T.Color(base),highlight=new T.Color(tipColor);
      for(let i=0;i<attribute.count;i++){
        const tone=Math.min(1,original[i*3+1]*5),end=i%4===3;
        const glint=style===3&&end&&Math.floor(i/4)%13===0;
        light.copy(highlight).multiplyScalar(glint?2.8:1);
        tint.copy(shade).lerp(light,end?.8+tone*.2:tone*(style===1?.30:.68)).multiplyScalar(i%4===0?.46:1);
        attribute.setXYZ(i,tint.r,tint.g,tint.b);
      }
    }
    attribute.needsUpdate=true;
    if(foliage.material.isMeshStandardMaterial){foliage.material.metalness=style===3?.45:0;foliage.material.roughness=style===3?.33:.81;}
  };
  root.userData.shell=needleShell(verts);
  return root;
}
