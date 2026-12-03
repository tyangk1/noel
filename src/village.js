import * as T from 'three';
import {group,mesh,box,cyl,cord,ring,matte,lathe,wood,gold,texture,rng,tau,batch} from './craft.js';
import {bead,beam,bird,cream,snow,pineGreen,bark,brass,dark,ember,berry,fir,firSurface,lamp,toy} from './toys.js';
import {createTree} from './tree.js';
import {createRoom} from './room.js';
import {createSanta} from './santa.js';
import {createCat} from './cat.js';
import {lettering} from './celebration.js';
import {createGift} from './ornaments.js';

import {sizes,heroDiameter,plinthRadius,treeTip,propScale} from './scale.js';

const hitMat=new T.MeshBasicMaterial({side:T.DoubleSide});
const ball=new T.SphereGeometry(1,24,16);
const unit=new T.BoxGeometry(1,1,1);

export function village(scene){
  const world=group(scene), fixed=group(world), surfaces=new Map(), houses=[], random=rng(415);
  function surface(id,type,parent,geo,pos,scale,extra={}){
    const o=mesh(parent,geo,hitMat,...pos);o.scale.set(...scale);o.visible=false;o.castShadow=o.receiveShadow=false;
    const s={id,type,object:o,anchor:parent,...extra};o.userData.surface=s;surfaces.set(id,s);return s;
  }
  function treeSurface(id,root,modelHeight=1){
    const shell=root.userData.shell;
    if(shell)return surface(id,'tree',root,shell.geometry,[0,0,0],[1,1,1],{
      tip:treeTip,base:shell.base,radius:shell.maxRadius,radiusAt:shell.radiusAt,needleTip:shell.needleTip,
    });
    const pine=firSurface(),h=modelHeight;
    return surface(id,'tree',root,pine.geometry,[0,0,0],[h,h,h],{
      tip:h*pine.tip,base:h*.13,radius:.30*h,radiusAt:(y,a)=>h*pine.radiusAt(y/h,Math.PI/2-a),
      needleTip:(p,d,ratio,drop)=>pine.needleTip(p.multiplyScalar(1/h),d/h,ratio,drop/h).multiplyScalar(h),
    });
  }
  const halos=group(world),glowMap=texture(96,96,c=>{
    const g=c.createRadialGradient(48,48,0,48,48,48);
    g.addColorStop(0,'rgba(255,226,165,.90)');g.addColorStop(.2,'rgba(255,199,119,.48)');g.addColorStop(.55,'rgba(255,179,85,.16)');g.addColorStop(1,'rgba(255,165,63,0)');
    c.fillStyle=g;c.fillRect(0,0,96,96);
  });
  const lightPool=new T.MeshBasicMaterial({map:glowMap,transparent:true,opacity:.68,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1});
  const haze=new T.SpriteMaterial({map:glowMap,color:0xffcb77,transparent:true,opacity:.44,depthWrite:false,blending:T.AdditiveBlending});
  function glow(x,y,z,r){const sprite=new T.Sprite(haze);sprite.position.set(x,y,z);sprite.scale.set(r,r,1);halos.add(sprite);}
  function pool(x,z,w,d){const o=mesh(halos,new T.PlaneGeometry(w,d),lightPool,x,.106,z);o.rotation.x=-Math.PI/2;o.castShadow=o.receiveShadow=false;}  const snowMap=texture(768,768,(c,w,h)=>{
    c.fillStyle='#e9f1f8';c.fillRect(0,0,w,h);
    for(let i=0;i<32000;i++){c.fillStyle=i%3?'rgba(83,118,156,.07)':'rgba(255,255,255,.74)';c.fillRect(random()*w,random()*h,1+random()*3,1);}
  },true);
  const groundMat=matte(0xffffff,{map:snowMap,bumpMap:snowMap,bumpScale:.045});
  cyl(fixed,matte(0xabc4ca),0,-.42,0,13.85,13.42,.78,112);cyl(fixed,groundMat,0,-.105,0,13.77,13.86,.30,112);
  surface('island','ground',world,new T.CylinderGeometry(13.8,13.8,.11,96),[0,-.01,0],[1,1,1]);
  const base=group(world),walnut=wood(0xbd896b);lathe(base,walnut,[[0,-3.12],[13.45,-3.12],[14.12,-2.99],[14.40,-2.75],[14.36,-2.53],[13.82,-2.32],[13.63,-2.1],[13.61,-1.55],[13.83,-1.36],[14.32,-1.18],[14.46,-.99],[14.31,-.82],[13.73,-.71],[0,-.71]]);
  for(const [y,r,w] of [[-2.80,14.39,.066],[-2.41,14.02,.045],[-1.58,13.67,.054],[-1.24,14.21,.040],[-.90,14.39,.068]])ring(base,brass,0,y,0,r,w).rotation.x=Math.PI/2;
  for(let i=0;i<96;i++){const a=i*tau/96;const o=bead(base,i%4?brass:cream,13.69*Math.sin(a),-1.84,13.69*Math.cos(a),.055,i%4?.045:.135,.038);o.rotation.y=a;}
  batch(base);
  function ribbon(parent,points,width,mat,y){
    const curve=new T.CatmullRomCurve3(points.map(([x,z])=>new T.Vector3(x,y,z))), vs=[],idx=[];
    for(let i=0;i<=64;i++){
      const f=i/64,p=curve.getPoint(f),t=curve.getTangent(f),w=typeof width==='function'?width(f):width;
      for(const s of [-1,1])vs.push(p.x+s*t.z*w/2,y,p.z-s*t.x*w/2);
      if(i){const a=2*i;idx.push(a-2,a,a-1,a,a+1,a-1);}
    }
    const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(vs,3));geo.setIndex(idx);geo.computeVertexNormals();
    mat.side=T.DoubleSide;const obj=mesh(parent,geo,mat);obj.castShadow=false;return curve;
  }
  const trail=matte(0xc4ced2),step=matte(0xd5d9d8),foot=matte(0xabbcc9);
  const path=(p,w)=>{
    const c=ribbon(fixed,p,t=>w*(.92+.065*Math.sin(t*18))*(.19+.81*Math.min(1,t*18,(1-t)*18)),trail,.058);for(let i=1;i<c.getLength()*2;i++){const f=i/(c.getLength()*2),v=c.getPointAt(f),t=c.getTangentAt(f);
      const o=bead(fixed,i%5?step:foot,v.x+t.z*(i%2?.17:-.17),.066,v.z-t.x*(i%2?.17:-.17),.12,.011,.22);o.rotation.y=Math.atan2(t.x,t.z);}
  };
  path([[-6.1,-2.55],[-5.8,-1.6],[-5,.2],[-4.25,1.55],[-2.8,3.65],[0,4.55],[2.1,4.9],[3.25,5.55]],1.1);
  path([[-10,1],[-8.7,1.5],[-6.7,1.25],[-5,.2]],.84);
  path([[5.7,-4.1],[5.2,-2.5],[4.6,-.8],[4.6,1.4]],.92);
  path([[3.68,8.5],[4.5,8.9],[6.5,8.15],[8.1,7.05]],.88);
  path([[-2.8,11.8],[-1.5,10.25],[1.4,9.45],[3.68,8.5]],.93);
  const ice=matte(0x72beca,{metalness:.28,roughness:.20}), frost=matte(0xcbe9ec,{roughness:.42});
  const creek=[[-12.47,5.8],[-9,6.3],[-6,5.6],[-2.9,6.7],[.3,7.6],[4,7],[7,5.4]];
  ribbon(fixed,creek,t=>1.15+.33*Math.sin(t*10),frost,.075);ribbon(fixed,creek,t=>.9+.33*Math.sin(t*10),ice,.082);
  const pond=group(fixed,7.50,.07,4.7);pond.rotation.y=-.35;
  bead(pond,frost,0,0,0,3.92,.17,2.74);bead(pond,ice,0,.083,0,3.70,.13,2.58);
  for(let i=0;i<12;i++){const a=i*2.39,x=Math.sin(a)*(1+i%3*.53),z=Math.cos(a)*(1+i%2*.38);
    cord(pond,frost,[[x-.36,.208,z],[x,.214,z+.045],[x+.45,.205,z-.015]],.012,5,4);}
  const pondHit=surface('pond','pond',world,ball,[7.5,.14,4.7],[3.85,.15,2.7]);pondHit.object.rotation.y=-.35;
  const hills=[[-9.0,-8.1,2.6,1.6,2.5],[7,-7.4,3.4,1.32,3.5],[1,-8.4,4.5,2.4,3.7],[-11.3,-2.9,1.45,.83,2.2]];
  hills.forEach(([x,z,a,h,b],i)=>{bead(fixed,snow,x,0,z,a,h,b);surface('drift'+i,'ground',world,ball,[x,0,z],[a,h,b]);});
  for(let i=0;i<25;i++){const a=random()*tau,r=9+random()*3.8;bead(fixed,snow,Math.sin(a)*r,.035,Math.cos(a)*r,.4+random()*.8,.12+random()*.22,.45+random()*.65);}
  const plaza=group(fixed,0,.06,0);
  cyl(plaza,matte(0xb4aca7),0,.085,0,2.68,2.77,.17,64);cyl(plaza,snow,0,.19,0,2.64,2.68,.075,64);
  ring(plaza,brass,0,.233,0,2.32,.035).rotation.x=Math.PI/2;
  plaza.scale.set(plinthRadius/2.68,1,plinthRadius/2.68);
  const big=createTree(world);big.position.y=.29;
  const spread=heroDiameter/(2*big.userData.shell.maxRadius);
  big.scale.set(spread,sizes.hero/treeTip,spread);
  treeSurface('square-fir',big);
  surface('square','ground',world,new T.CylinderGeometry(plinthRadius,plinthRadius,.18,64),[0,.20,0],[1,1,1]);
  // Group the small firs by distance so the outer ring uses a simpler silhouette.
  const forest=[],forestLOD=new T.LOD();world.add(forestLOD);
  for(let i=0;i<24;i++){
    const a=1.48+i*3.40/23,r=11.2+random()*1.45,h=T.MathUtils.lerp(sizes.pineMin,sizes.pineMax,random());
    const pine=group(world,Math.sin(a)*r,.09,Math.cos(a)*r);pine.rotation.y=random()*tau;
    // Keep a low notch in the distant treeline directly behind the star.
    const horizon=Math.min(1,.08+Math.abs(pine.position.x)/4);
    pine.scale.setScalar(T.MathUtils.lerp(sizes.pineMin,h,horizon)/firSurface().tip);pine.updateMatrix();forest.push(pine);treeSurface('fir'+i,pine);
  }
  for(const far of [false,true]){
    const model=fir(null,1,far),level=group();batch(model);model.updateMatrixWorld(true);
    model.traverse(o=>{if(!o.isMesh)return;const grove=new T.InstancedMesh(o.geometry,o.material,forest.length);
      forest.forEach((p,i)=>grove.setMatrixAt(i,p.matrix.clone().multiply(o.matrixWorld)));grove.castShadow=grove.receiveShadow=true;level.add(grove);});
    forestLOD.addLevel(level,far?36:0,.06);
  }  function fence(id,points){
    const g=group(world);g.scale.y=sizes.fence/1.038;points.forEach(([x,y,z],i)=>{
      box(g,bark,x,y+.48,z,.16,.96,.17,.025);bead(g,snow,x,y+.975,z,.126,.063,.126);
      if(i){const [px,py,pz]=points[i-1];for(const h of [.30,.68])beam(g,bark,[px,py+h,pz],[x,y+h,z],.104,.13);
        beam(g,snow,[px,py+.749,pz],[x,y+.749,z],.043,.134);
        const span=surface(id+i,'rail',g,unit,[(px+x)/2,(py+y)/2+.56,(pz+z)/2],[Math.hypot(x-px,z-pz),.40,.18]);
        span.object.rotation.y=-Math.atan2(z-pz,x-px);}
    });batch(g);
  }
  fence('east-rail',[[7.5,0,-1.4],[9,0,-.7],[10.4,0,.2],[11.4,0,1.4]]);
  fence('bank-rail',[[-9.3,0,4.6],[-7.9,0,4.1],[-6.4,0,4.05]]);
  // A low garland fence marks the entrance to the bridge path on the near bank.
  for(const [side,points] of [
    ['west',[[-6.6,0,10.45],[-5.2,0,11.08],[-3.84,0,11.36]]],
    ['east',[[-1.78,0,11.55],[-.32,0,11.62],[1.2,0,11.56]]],
  ]){
    fence('gate-'+side,points);
    for(let i=1;i<points.length;i++){
      const [x,,z]=points[i-1],[xx,,zz]=points[i];
      cord(fixed,pineGreen,[[x,.91,z],[(x+xx)/2,.62,(z+zz)/2+.06],[xx,.91,zz]],.062,14);
      for(let j=1;j<6;j++){
        const f=j/6;
        bead(fixed,j%2?ember:berry,x+(xx-x)*f,.91-.31*Math.sin(f*Math.PI),z+(zz-z)*f+.07,.046);
      }
    }
  }
  const bridge=group(fixed,3.45,0,7.02);bridge.rotation.y=.15;
  for(let i=0;i<14;i++){const z=(i-6.5)*.22,y=.11+.36*Math.cos(z/1.6*Math.PI/2);box(bridge,i%2?bark:walnut,0,y,z,1.67,.115,.209,.022);}

  for(const x of [-.79,.79]){
    for(const z of [-1.43,0,1.43]){const h=z===0?.44:.13;box(bridge,dark,x,h+.37,z,.12,.82,.12,.02);bead(bridge,brass,x,h+.81,z,.09);}
    for(const h of [.7,.45])cord(bridge,brass,[[x,h,-1.43],[x,h+.34,0],[x,h,1.43]],.044,18);
    surface('bridge-rail'+x,'rail',bridge,unit,[x,.87,0],[.15,.44,2.95]);
  }
  surface('bridge','ground',bridge,unit,[0,.35,0],[1.65,.18,3]);
  const posts=new Map();
  function street(x,z,id){const first=halos.children.length;glow(x,.1+2.26*propScale.lamp,z,1.65);pool(x,z,2.9,2.8);const l=lamp(world);l.position.set(x,.1,z);l.scale.setScalar(propScale.lamp);batch(l);posts.set(id,{l,lights:halos.children.slice(first),lit:true});surface(id,'lamp',l,unit,[0,1.26,0],[.32,2.55,.32]);}
  [[2.1,8.65],[4.75,5.65],[-7.9,1.35],[4.7,-2],[9.6,1.6]].forEach(([x,z],i)=>street(x,z,'post'+i));
  function chalet(id,x,z,angle,w,d,h,body,roofTint,style){
    const root=group(world,x,.11,z);root.rotation.y=angle;
    const shell=group(root),front=group(root),roof=group(root), interior=group(root);
    const windows=ember.clone();windows.name='window-'+id;
    const wall=matte(body), roofMat=matte(roofTint),doorMat=matte(style==='shop'?0x205d60:0x944652);
    const e=h*.67,rise=h*.295,edge=d/2+.04,trim=cream,frame=matte(0x79504b);
    const addSurface=(suffix,type,p,geom,pos,scale,extra)=>surface(id+suffix,type,p,geom,pos,scale,{house:id,...extra});
    for(const sign of [-1,1]){box(shell,wall,sign*(w/2-.07),e/2,0,.14,e,d);
      addSurface('side'+sign,'wall',shell,unit,[sign*(w/2-.07),e/2,0],[.14,e,d],{paint:wall});
      box(shell,trim,sign*w/2,.14,0,.16,.24,d+.1,.025);}
    box(shell,wall,0,e/2,-d/2,w,e,.16);addSurface('back','wall',shell,unit,[0,e/2,-d/2],[w,e,.16],{paint:wall});
    box(front,wall,0,e/2,d/2,w,e,.16);addSurface('front','wall',front,unit,[0,e/2,d/2],[w,e,.17],{paint:wall});
    for(let j=1;j<9;j++){const y=e*j/9;box(front,wall,0,y,edge+.06,w,.035,.048);}
    for(const side of [-1,1]){
      box(front,trim,side*(w/2-.10),e/2,edge+.06,.15,e,.14,.018);
      for(const zz of [-d*.26,d*.22]){
        box(shell,frame,side*(w/2+.026),e*.55,zz,.14,e*.43,d*.29,.025);
        box(shell,windows,side*(w/2+.102),e*.55,zz,.04,e*.34,d*.24);
        box(shell,trim,side*(w/2+.14),e*.55,zz,.05,.07,d*.24);box(shell,trim,side*(w/2+.14),e*.55,zz,.05,e*.34,.065);
        box(shell,snow,side*(w/2+.11),e*.325,zz,.30,.083,d*.32,.035);
      }
    }
    const gable=new T.Shape();gable.moveTo(-w/2,e);gable.lineTo(w/2,e);gable.lineTo(0,e+rise);gable.closePath();
    for(const sign of [-1,1]){mesh(roof,new T.ExtrudeGeometry(gable,{depth:.11,bevelEnabled:false}),wall,0,0,sign*d/2);
      for(const s of [-1,1])beam(roof,trim,[0,e+rise,sign*(d/2+.14)],[s*w/2,e,sign*(d/2+.14)],.14,.13);}
    const pitch=Math.atan2(rise,w/2),len=Math.hypot(rise,w/2)+.42;
    for(const s of [-1,1]){
      const panel=group(roof,s*w*.251,e+rise*.51,0);panel.rotation.z=-s*pitch;
      box(panel,roofMat,0,0,0,len,.23,d+.8,.07);
      box(panel,snow,0,.145,0,len*.99,.125,d+.63,.06);
      for(let i=0;i<9;i++)bead(panel,snow,s*(len*.49-.036),.119,(i-4)*(d+.34)/9,.13,.08+random()*.09,.22);
      box(panel,roofMat,s*len*.492,.005,0,.10,.13,d+.82,.034);
      addSurface('roof'+s,'roof',panel,unit,[0,.18,0],[len,.12,d+.75],{paint:roofMat});
    }
    const chim=group(roof,w*.27,e+rise*.72,-d*.22);
    box(chim,frame,0,.37,0,w*.16,.93,w*.16,.045);box(chim,berry,0,.84,0,w*.19,.15,w*.19,.035);box(chim,snow,0,.95,0,w*.20,.105,w*.20,.04);
    const doorX=style==='shop'?-w*.28:0,doorH=e*.68,doorW=w*.22;
    box(front,frame,doorX,doorH*.50,edge+.12,doorW+.15,doorH+.16,.16,.05);
    const hinge=group(front,doorX-doorW/2,0,edge+.21);
    box(hinge,doorMat,doorW/2,doorH*.49,0,doorW,doorH,.09,.065);
    box(hinge,windows,doorW/2,doorH*.72,.055,doorW*.61,doorH*.28,.038,.04);
    bead(hinge,brass,doorW*.81,doorH*.39,.07,.051);
    addSurface('door','wall',hinge,unit,[doorW/2,doorH*.5,.04],[doorW,doorH,.1],{paint:doorMat});
    for(const wx of style==='shop'?[w*.17]:[-w*.308,w*.308]){
      const ww=w*(style==='shop'?.49:.235),wy=e*.49,wh=e*.40;
      box(front,frame,wx,wy,edge+.12,ww+.17,wh+.17,.15,.045);
      box(front,windows,wx,wy,edge+.205,ww,wh,.044,.03);
      for(const a of [-.167,.167])box(front,trim,wx+ww*a,wy,edge+.24,.055,wh,.046);
      box(front,trim,wx,wy,edge+.24,ww,.065,.046);
      box(front,snow,wx,wy-wh*.55,edge+.19,ww+.27,.12,.38,.05);
      if(style==='shop')for(let i=0;i<7;i++){const aw=box(front,i%2?cream:berry,wx+(i-3)*(ww+.37)/7,wy+wh*.67,edge+.36,(ww+.37)/7+.005,.13,.70,.023);aw.rotation.x=.23;}
      else for(const s of [-1,1])box(front,roofMat,wx+s*(ww*.54+.1),wy,edge+.17,.16,wh,.075,.021);
    }
    const attic=group(roof,0,e+rise*.35,edge+.14);
    cyl(attic,frame,0,0,0,w*.109,w*.109,.13,32).rotation.x=Math.PI/2;
    cyl(attic,windows,0,0,.083,w*.081,w*.081,.06,32).rotation.x=Math.PI/2;
    box(attic,trim,0,0,.13,.057,w*.16,.04);box(attic,trim,0,0,.13,w*.16,.057,.04);
    box(shell,bark,0,.05,edge+.28,w*.85,.12,.66,.04);
    for(let i=0;i<13;i++){const xx=w*(i/12-.5);bead(front,windows,xx,e-.11-.17*Math.sin(i*Math.PI/12),edge+.23,.043,.071,.04);}
    cord(front,pineGreen,[[-w*.49,e-.09,edge+.23],[0,e-.28,edge+.23],[w*.49,e-.09,edge+.23]],.043,22);
    if(style==='shop'){const sign=group(front,w*.43,e*.79,edge+.52);box(sign,brass,0,.27,-.18,.06,.06,.65);
      cyl(sign,pineGreen,0,0,0,.36,.36,.09,32).rotation.x=Math.PI/2;
      for(const a of [-.12,.12]){const loop=ring(sign,brass,a,.025,.066,.138,.046);loop.rotation.z=a*3;}
      beam(sign,brass,[-.20,-.11,.067],[.14,.10,.067],.067);}
    hinge.removeFromParent();for(const g of [hinge,shell,roof,front])batch(g);front.add(hinge);
        interior.visible=false;
    const doorGlow=root.localToWorld(new T.Vector3(0,.05,edge+.65));
    pool(doorGlow.x,doorGlow.z,w*1.1,2.2);
    const house={id,root,front,roof,interior,h,chim,windows,hinge};houses.push(house);return house;
  }
  const cottage=chalet('cottage',-6.7,-4.55,.24,4.55,3.36,sizes.cottage/.67,0xb65f59,0x416865,'home');
  chalet('bakery',6.25,-5.95,-.28,3.95,3.1,sizes.shop/.67,0xdd9a67,0x934b56,'shop');
  chalet('chalet',-10.45,-1.25,.42,3.1,2.55,sizes.chalet/.67,0x70a5a3,0x9c5854,'home');
  const roomRoot=group(cottage.interior,0,.13,0);const roomScale=sizes.ceiling/5.14;roomRoot.scale.setScalar(roomScale);
  const roomFill=new T.PointLight(0xffdcaf,15,7);
  roomFill.position.set(.42,3.1,2.3);cottage.interior.add(roomFill);
  const room=createRoom(roomRoot);room.layout(true);room.chair.scale.setScalar(1.24);const santa=createSanta(room.chair),cat=createCat(room.chair);
  const santaScale=sizes.santa/1.56,catScale=sizes.cat/.45;
  santa.root.scale.setScalar(1);santa.root.position.set(-.167,.60,.057);santa.root.rotation.y=.12;cat.root.position.set(.324,.642,.345);cat.root.rotation.y=.27;cat.root.scale.setScalar(1.14);
  const small=createTree(roomRoot,true);small.position.set(-.65,.02,-.17);small.scale.setScalar(sizes.indoor/(roomScale*treeTip));
  treeSurface('indoor-fir',small);
  surface('cottage-floor','ground',roomRoot,unit,[0,.015,0],[6.4,.09,4.2]);
  surface('mantel','wall',room.hearth,unit,[0,1.24,.41],[1.84,.16,.15]);
  surface('wallpaper','wall',roomRoot,unit,[0,2.45,-1.90],[6.4,4.9,.14]);
  const gift=createGift(1.14);world.add(gift);gift.scale.setScalar(sizes.giftLarge/1.14);gift.position.set(.95,.30,3.78);gift.visible=false;
  surface('final-gift','gift',gift,unit,[0,.52,0],[1.35,1.25,1.35]);
  const treasure=new T.Sprite(new T.SpriteMaterial({map:glowMap,color:0xffda70,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));
  treasure.position.set(0,1,.12);treasure.scale.setScalar(1.78);gift.add(treasure);treasure.visible=false;
  const wish=new T.Sprite(new T.SpriteMaterial({map:texture(1024,220,(c,w,h)=>lettering(c,w/2,h*.43,w*.94)),transparent:true,depthWrite:false,toneMapped:false}));
  wish.position.set(0,1.62,.18);wish.scale.set(2.75,.60,1);wish.visible=false;gift.add(wish);
  // Animals share the same felt-like oval bodies, bead eyes and stitched details as the room.
  const bunny=group(world,-4.9,.15,3.25);
  bead(bunny,cream,0,.30,0,.28,.29,.32);bead(bunny,cream,0,.60,.17,.25,.23,.23);
  for(const s of [-1,1]){bead(bunny,cream,s*.106,.86,.13,.081,.235,.074).rotation.z=-s*.14;bead(bunny,blushMat,s*.11,.88,.19,.040,.142,.024).rotation.z=-s*.14;
    bead(bunny,dark,s*.093,.63,.37,.026);bead(bunny,cream,s*.16,.092,.12,.12,.081,.17);}
  bead(bunny,blushMat,0,.56,.401,.043,.027,.023);bead(bunny,snow,0,.26,-.31,.12);bunny.scale.setScalar(sizes.bunny/1.09);batch(bunny);
  const penguin=group(world);bead(penguin,dark,0,.41,0,.30,.36,.25);bead(penguin,dark,0,.77,.018,.27,.25,.23);
  bead(penguin,cream,0,.43,.144,.226,.30,.124);
  for(const s of [-1,1]){bead(penguin,cream,s*.082,.77,.207,.092,.082,.042);bead(penguin,dark,s*.085,.79,.245,.028);bead(penguin,brass,s*.13,.092,.09,.112,.064,.168);
    bead(penguin,dark,s*.287,.45,0,.081,.205,.088).rotation.z=s*.31;}
  bead(penguin,brass,0,.70,.266,.082,.046,.068);cyl(penguin,berry,0,.625,.01,.245,.26,.086,24);penguin.scale.setScalar(sizes.penguin/1.02);batch(penguin);
  const robin=group(world,-7.9,1.02,4.1);bird(robin);robin.scale.setScalar(sizes.robin/.43);batch(robin);
  const downhill=toy('sled',0);world.add(downhill);downhill.scale.setScalar(propScale.sled);downhill.position.set(1.45,2.22,-7.35);downhill.rotation.set(.28,.21,0);batch(downhill);
  // Birch seats, berry thickets and a swept skating loop give the near bank a use.
  const bench=toy('bench',5);fixed.add(bench);bench.scale.setScalar(propScale.bench);bench.position.set(7.2,.10,8.14);bench.rotation.y=-.51;
  const sled=toy('sled',0);fixed.add(sled);sled.scale.setScalar(propScale.sled);sled.position.set(-5.6,.10,8.8);sled.rotation.y=-.60;
  for(const [x,z] of [[-6.9,8.2],[8.6,6.2],[-7.8,-1.4],[8.6,-3.7],[.2,9.9]]){
    for(let i=0;i<9;i++){const a=i*2.4,r=.22+.31*random(),px=x+r*Math.cos(a),pz=z+r*Math.sin(a),h=.35+random()*.4;
      beam(fixed,bark,[x,.08,z],[px,h,pz],.033);bead(fixed,pineGreen,px,h-.1,pz,.12,.067,.11);
      for(let j=0;j<3;j++)bead(fixed,berry,px+.055*j,h+.03*Math.sin(j*2),pz+.034*j,.049);}
    bead(fixed,snow,x,.09,z,.50,.15,.43);
  }
  for(const side of [-1,1]){
    const route=[];for(let i=0;i<=28;i++){const z=-8.5+i*.125,x=1.45+side*.25+.18*Math.sin(i*.14);
      const h=2.4*Math.sqrt(Math.max(.001,1-((x-1)/4.5)**2-((z+8.4)/3.7)**2));route.push([x,h+.018,z]);}
    cord(fixed,trail,route,.036,34,5);
  }
  for(let i=0;i<28;i++){const a=i*tau/28,r=2.51;const tile=box(plaza,i%4?step:brass,r*Math.sin(a),.236,r*Math.cos(a),.41,.032,.17,.012);tile.rotation.y=a;}
  for(let i=0;i<3;i++){const curve=[];for(let j=0;j<34;j++){const a=j*.145+i*.79,x=(1.08+i*.32)*Math.cos(a),z=(.74+i*.17)*Math.sin(a);
    const y=.083+.13*Math.sqrt(Math.max(0,1-(x/3.70)**2-(z/2.58)**2));curve.push([x,y+.010,z]);}cord(pond,frost,curve,.014,36,4);}  surface('bunny','animal',bunny,ball,[0,.50,.06],[.31,.56,.38]);
  surface('penguin','animal',penguin,ball,[0,.52,0],[.36,.51,.28]);
  surface('robin','animal',robin,ball,[0,.20,0],[.30,.21,.17]);
  surface('seat','prop',room.chair,unit,[0,.47,0],[1.4,.92,.93]);
  surface('santa','animal',santa.root,ball,[0,.58,.04],[.46,.78,.42]);
  surface('cat','animal',cat.root,ball,[0,.19,.04],[.28,.22,.22]);
  surface('hearth','wall',room.hearth,unit,[0,.66,0],[1.68,1.32,.59]);
  surface('park-bench','prop',bench,unit,[0,.44,0],[1.51,.10,.56]);
  surface('red-sled','prop',sled,unit,[0,.32,0],[.69,.095,1.17]);  batch(fixed);
  const smokeMat=new T.MeshBasicMaterial({color:0xffeee3,transparent:true,opacity:.38,depthWrite:false});
  for(const h of houses){h.puffs=group(h.root);h.puffs.position.copy(h.chim.position);h.puffs.position.y+=1.1;
    for(let i=0;i<7;i++)bead(h.puffs,smokeMat,0,0,0,.1);h.puffs.visible=false;h.age=10;}
  const actors={bunny,penguin,robin},recent=new Map();
  const festive={on:false,walk:0},walkFrom=new T.Vector3(),walkTo=new T.Vector3(-1.38,.50,3.73);
  const chairSanta=santa.root.position.clone(),chairCat=cat.root.position.clone();
  let open=false,lift=0,giftAge=-1;
  let peekAge=-1,catVisit=null,clock=0;
  const catStart=new T.Vector3(-2.9,.3,2.8);
  function windows(h,amount){h.root.traverse(o=>{if(o.material?.name==='window-'+h.id){o.material.emissiveIntensity=amount;o.material.color.setHex(amount<.3?0x92644a:0xffdc9b);}});}
  function post(id,on){const p=posts.get(id);if(!p)return;p.lit=on;
    p.lights.forEach(o=>o.visible=on);p.l.traverse(o=>{if(o.material?.name==='lantern-glass'){o.material.emissiveIntensity=on?1.8:0;o.material.color.setHex(on?0xffdf9d:0x3c474c);}});}
  function houseLight(h){windows(h,3.3);h.age=0;}
  function restoreActors(){
    peekAge=-1;catVisit=null;
    festive.on=false;cottage.hinge.rotation.y=0;room.chair.add(santa.root,cat.root);santa.root.position.copy(chairSanta);cat.root.position.copy(chairCat);
    santa.root.rotation.set(0,.12,0);cat.root.rotation.set(0,.27,0);santa.root.scale.setScalar(1);cat.root.scale.setScalar(1.14);santa.sleep();
  }
  function parade(t){
    if(!festive.on){festive.on=true;festive.walk=0;world.add(santa.root,cat.root);walkFrom.copy(cottage.root.localToWorld(new T.Vector3(0,.12,2.04)));}
    santa.wake(t);
  }
  function react(id,t){
    if(id==='final-gift'&&gift.visible){giftAge=0;wish.visible=treasure.visible=true;return true;}
    if(posts.has(id)){post(id,!posts.get(id).lit);return true;}
    const h=houses.find(h=>h.id===id);if(h){houseLight(h);return true;}
    if(!['santa','cat','hearth','bunny','robin','penguin','pond'].includes(id))return false;
    if(id==='pond')id='penguin';recent.set(id,t);
    if(id==='santa')santa.stir(t);if(id==='cat')cat.stir(t);
    return true;
  }
  return {world,surfaces,surface,treeSurface,cottage,big,small,santa,cat,chair:room.chair,bridge,downhill,base,roomRoot,giftObject:gift,react,
    peek(){
      if(festive.on)return;peekAge=0;world.add(santa.root);santa.root.scale.setScalar(santaScale);
      santa.root.position.set(-.68,.37,2.85);santa.root.rotation.y=.47;santa.wake(clock);
    },
    visitCat(target,bat){
      if(festive.on)return;catVisit={age:0,target,bat,struck:false};world.add(cat.root);cat.root.scale.setScalar(catScale);
    },
    begin(){restoreActors();gift.visible=wish.visible=treasure.visible=false;giftAge=-1;gift.userData.lid.rotation.x=0;houses.forEach(h=>windows(h,.18));for(const id of posts.keys())post(id,false);},
    cascade(i){if(houses[i])houseLight(houses[i]);[...posts.keys()].filter((_,n)=>n%houses.length===i).forEach(k=>post(k,true));},
    settle(){festive.walk=5;},get giftOpen(){return giftAge>=0;},

    cottagePoint:roomRoot.localToWorld(new T.Vector3(.0,1.66,0)),cottageAngle:cottage.root.rotation.y,
    night(on){halos.visible=on;},open(value){open=value;},wake(t){parade(t);},gift(){gift.visible=true;},snow(on){room.snow.visible=on;},
    update(t,dt){
      clock=t;
      if(peekAge>=0||catVisit){
        if(open)restoreActors();
        else{
          if(peekAge>=0){
            peekAge+=dt;santa.root.position.y=.37-.65*Math.max(0,1-peekAge*2);santa.update(t);
          }
          if(catVisit){
            const v=catVisit,p=v.target();v.age+=dt;
            if(p&&v.age<3.2){
              const k=Math.min(1,v.age/.85,Math.max(0,(3.2-v.age)/1.2));
              cat.root.position.lerpVectors(catStart,p,k);
              const leap=Math.sin(Math.PI*Math.min(1,Math.max(0,(v.age-.65)/.74)));
              cat.root.position.y=.30+.12*Math.abs(Math.sin(v.age*12))+leap*Math.max(.3,p.y-.52);
              cat.root.rotation.set(-leap*.5,Math.atan2(p.x-catStart.x,p.z-catStart.z),.09*Math.sin(v.age*11));
              cat.update(t);
              if(v.age>=1&&!v.struck){v.struck=true;v.bat();}
            }else{
              room.chair.add(cat.root);cat.root.position.copy(chairCat);cat.root.rotation.set(0,.27,0);cat.root.scale.setScalar(1.14);catVisit=null;
            }
          }
        }
      }
      lift=T.MathUtils.damp(lift,+open,3.7,dt);
      cottage.roof.position.set(0,3.8*lift,-4.8*lift);cottage.roof.rotation.x=-.34*lift;cottage.roof.scale.setScalar(1-lift*.98);
      cottage.front.position.set(0,-lift*3.8,lift*.45);cottage.front.scale.y=1-lift*.50;
      cottage.roof.visible=cottage.front.visible=lift<.985;cottage.interior.visible=lift>.04;
      if(cottage.interior.visible){room.update(t);room.flames.scale.y+=Math.max(0,1-(t-(recent.get('hearth')??-9)))*1.3;}
      if(cottage.interior.visible||festive.on){santa.update(t);cat.update(t);}
      bunny.position.y=.075+.09*Math.max(0,Math.sin(t*2.7))**3;bunny.rotation.y=.2+.16*Math.sin(t*.78);
      penguin.position.set(7.3+1.2*Math.sin(t*.38),.29,4.85+.48*Math.cos(t*.38));penguin.rotation.y=1.2*Math.cos(t*.38);
      robin.rotation.z=.07*Math.sin(t*2.2);
      for(const [id,a] of Object.entries(actors)){
        const age=t-(recent.get(id)??-4),bounce=Math.max(0,1-age/1.15);
        if(id==='penguin'){a.rotation.y+=6.28*Math.min(1,age/1.15);a.position.x+=bounce*Math.sin(age*3);}
        if(id==='bunny')a.position.y+=bounce*Math.abs(Math.sin(age*9))*.84;
        if(id==='robin'){a.position.y=1.02+bounce*Math.abs(Math.sin(age*4))*.95;a.rotation.z+=bounce*Math.sin(age*35)*.35;}
      }
      if(festive.on){
        festive.walk+=dt;cottage.hinge.rotation.y=-1.4*Math.sin(Math.PI*Math.min(1,festive.walk/2.8))**.6;const f=Math.min(1,festive.walk/3.3);
        santa.root.position.lerpVectors(walkFrom,walkTo,f);santa.root.position.y+=.16*Math.abs(Math.sin(t*6));
        santa.root.scale.setScalar(santaScale);santa.root.rotation.set(0,.48+.32*Math.sin(t*3),.13*Math.sin(t*6));
        cat.root.position.copy(santa.root.position);cat.root.position.x-=.81;cat.root.position.y+=.09+.16*Math.abs(Math.sin(t*5));
        cat.root.scale.setScalar(catScale);cat.root.rotation.set(0,1.6+Math.sin(t*4),.19*Math.sin(t*5));
        bunny.position.x=-4.9+f*2.1;bunny.position.z=3.25+.32*f;bunny.position.y+=.22*f;
        robin.position.x=-7.9+4.4*f;robin.position.z=4.1-.7*f;
        penguin.position.lerp(new T.Vector3(2.75,.29,3.08),f*.96);
      }else{bunny.position.x=-4.9;bunny.position.z=3.25;robin.position.x=-7.9;robin.position.z=4.1;}
      for(const h of houses){h.age+=dt;if(festive.on&&h.age>3.8)h.age=0;
        h.puffs.visible=h.age<3.8&&(h!==cottage||lift<.4);
        if(h.puffs.visible)h.puffs.children.forEach((p,i)=>{const f=Math.min(1,Math.max(0,(h.age-i*.17)/2.5));p.position.set(f*f*.8,f*2.2,.09*Math.sin(i+f*5));p.scale.setScalar(Math.sin(f*Math.PI)*(.19+f*.31));});}
      if(giftAge>=0){giftAge+=dt;const f=Math.min(1,giftAge/.60);gift.userData.lid.rotation.x=-1.96*f-.22*Math.sin(f*Math.PI);wish.position.y=2.05+.18*f+.035*Math.sin(t*3);treasure.scale.setScalar(1.55+.25*Math.sin(t*5));}

    }};
}
const blushMat=matte(0xe9a496);
