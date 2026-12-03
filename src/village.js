import * as T from 'three';
import {group,mesh,box,cyl,cord,ring,matte,lathe,wood,gold,texture,rng,tau,batch} from './craft.js';
import {bead,beam,bird,cream,snow,pineGreen,bark,brass,dark,ember,berry,fir,lamp,toy} from './toys.js';
import {createTree} from './tree.js';
import {createRoom} from './room.js';
import {createSanta} from './santa.js';
import {createCat} from './cat.js';
import {createGift} from './ornaments.js';

const hitMat=new T.MeshBasicMaterial({side:T.DoubleSide});
const ball=new T.SphereGeometry(1,24,16);
const unit=new T.BoxGeometry(1,1,1);
const cone=new T.ConeGeometry(1,1,32);
export function village(scene){
  const world=group(scene), fixed=group(world), surfaces=new Map(), houses=[], random=rng(415);
  function surface(id,type,parent,geo,pos,scale,extra={}){
    const o=mesh(parent,geo,hitMat,...pos);o.scale.set(...scale);o.visible=false;o.castShadow=o.receiveShadow=false;
    const s={id,type,object:o,anchor:parent,...extra};o.userData.surface=s;surfaces.set(id,s);return s;
  }
  function treeSurface(id,root,r,base,tip){
    return surface(id,'tree',root,cone,[0,(base+tip)/2,0],[r,tip-base,r],{tip,focus:root});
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
  path([[-11,3],[-8,3],[-5,1.6],[-3,1],[0,0],[3,-.5],[5,-2.8],[7,-4]],1.05);
  path([[-5,-2.8],[-5,0],[-3.2,3],[-2.9,6],[-2.6,9],[-3,12.7]],1.23);
  path([[7,5],[4,5.5],[1.2,4.4],[-2.9,5.3]],.85);
  const ice=matte(0x72beca,{metalness:.28,roughness:.20}), frost=matte(0xcbe9ec,{roughness:.42});
  const creek=[[-12.47,5.8],[-9,6.3],[-6,5.6],[-2.9,6.7],[.3,7.6],[4,7],[6,5.4]];
  ribbon(fixed,creek,t=>1.15+.33*Math.sin(t*10),frost,.075);ribbon(fixed,creek,t=>.9+.33*Math.sin(t*10),ice,.082);
  const pond=group(fixed,6.50,.07,3.7);pond.rotation.y=-.35;
  bead(pond,frost,0,0,0,3.92,.17,2.74);bead(pond,ice,0,.083,0,3.70,.13,2.58);
  for(let i=0;i<12;i++){const a=i*2.39,x=Math.sin(a)*(1+i%3*.53),z=Math.cos(a)*(1+i%2*.38);
    cord(pond,frost,[[x-.36,.208,z],[x,.214,z+.045],[x+.45,.205,z-.015]],.012,5,4);}
  const pondHit=surface('pond','pond',world,ball,[6.5,.14,3.7],[3.85,.15,2.7]);pondHit.object.rotation.y=-.35;
  const hills=[[-9.0,-8.1,2.6,1.6,2.5],[7,-7.4,3.4,1.32,3.5],[1,-8.4,4.5,2.4,3.7],[-11.3,-2.9,1.45,.83,2.2]];
  hills.forEach(([x,z,a,h,b],i)=>{bead(fixed,snow,x,0,z,a,h,b);surface('drift'+i,'ground',world,ball,[x,0,z],[a,h,b]);});
  for(let i=0;i<25;i++){const a=random()*tau,r=9+random()*3.8;bead(fixed,snow,Math.sin(a)*r,.035,Math.cos(a)*r,.4+random()*.8,.12+random()*.22,.45+random()*.65);}
  const plaza=group(fixed,0,.06,0);
  cyl(plaza,matte(0xb4aca7),0,.085,0,2.68,2.77,.17,64);cyl(plaza,snow,0,.19,0,2.64,2.68,.075,64);
  ring(plaza,brass,0,.233,0,2.32,.035).rotation.x=Math.PI/2;
  const big=createTree(world);big.position.y=.27;big.scale.set(2.12,1.91,2.12);
  treeSurface('square-fir',big,1.14,.60,3.72);
  surface('square','ground',world,new T.CylinderGeometry(2.66,2.66,.18,64),[0,.18,0],[1,1,1]);
  // Group the small firs by distance so the outer ring uses a simpler silhouette.
  const forest=[],forestLOD=new T.LOD();world.add(forestLOD);
  for(let i=0;i<24;i++){
    const a=1.48+i*3.40/23,r=11.2+random()*1.45,h=2.6+random()*2.55;
    const pine=group(world,Math.sin(a)*r,.09,Math.cos(a)*r);pine.rotation.y=random()*tau;
    pine.scale.setScalar(h);pine.updateMatrix();forest.push(pine);treeSurface('fir'+i,pine,.29,.13,.99);
  }
  for(const far of [false,true]){
    const model=fir(null,1,far),level=group();batch(model);model.updateMatrixWorld(true);
    model.traverse(o=>{if(!o.isMesh)return;const grove=new T.InstancedMesh(o.geometry,o.material,forest.length);
      forest.forEach((p,i)=>grove.setMatrixAt(i,p.matrix.clone().multiply(o.matrixWorld)));grove.castShadow=grove.receiveShadow=true;level.add(grove);});
    forestLOD.addLevel(level,far?36:0,.06);
  }  function fence(id,points){
    const g=group(world);points.forEach(([x,y,z],i)=>{
      box(g,bark,x,y+.48,z,.16,.96,.17,.025);bead(g,snow,x,y+.975,z,.126,.063,.126);
      if(i){const [px,py,pz]=points[i-1];for(const h of [.30,.68])beam(g,bark,[px,py+h,pz],[x,y+h,z],.104,.13);
        beam(g,snow,[px,py+.749,pz],[x,y+.749,z],.043,.134);
        const span=surface(id+i,'rail',world,unit,[(px+x)/2,(py+y)/2+.56,(pz+z)/2],[Math.hypot(x-px,z-pz),.40,.18]);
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
  const bridge=group(fixed,-2.9,0,6.55);bridge.rotation.y=-.18;
  for(let i=0;i<14;i++){const z=(i-6.5)*.22,y=.11+.36*Math.cos(z/1.6*Math.PI/2);box(bridge,i%2?bark:walnut,0,y,z,1.67,.115,.209,.022);}

  for(const x of [-.79,.79]){
    for(const z of [-1.43,0,1.43]){const h=z===0?.44:.13;box(bridge,dark,x,h+.37,z,.12,.82,.12,.02);bead(bridge,brass,x,h+.81,z,.09);}
    for(const h of [.7,.45])cord(bridge,brass,[[x,h,-1.43],[x,h+.34,0],[x,h,1.43]],.044,18);
    surface('bridge-rail'+x,'rail',bridge,unit,[x,.87,0],[.15,.44,2.95]);
  }
  surface('bridge','ground',bridge,unit,[0,.35,0],[1.65,.18,3]);
  function street(x,z,id){glow(x,2.39,z,1.65);pool(x,z,2.9,2.8);const l=lamp(world);l.position.set(x,.1,z);batch(l);surface(id,'lamp',l,unit,[0,1.26,0],[.32,2.55,.32]);}
  [[-4,7.8],[-1.8,5.45],[-3.15,-.5],[3.2,-1.4],[8.95,1.52]].forEach(([x,z],i)=>street(x,z,'post'+i));
  function chalet(id,x,z,angle,w,d,h,body,roofTint,style){
    const root=group(world,x,.11,z);root.rotation.y=angle;
    const shell=group(root),front=group(root),roof=group(root), interior=group(root);
    const wall=matte(body), roofMat=matte(roofTint),doorMat=matte(style==='shop'?0x205d60:0x944652);
    const e=h*.67,rise=h*.37,edge=d/2+.04,trim=cream,frame=matte(0x79504b);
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
        box(shell,ember,side*(w/2+.102),e*.55,zz,.04,e*.34,d*.24);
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
    box(front,doorMat,doorX,doorH*.49,edge+.21,doorW,doorH,.09,.065);
    box(front,ember,doorX,doorH*.72,edge+.265,doorW*.61,doorH*.28,.038,.04);
    bead(front,brass,doorX+doorW*.31,doorH*.39,edge+.28,.051);
    addSurface('door','wall',front,unit,[doorX,doorH*.5,edge+.25],[doorW,doorH,.1],{paint:doorMat});
    for(const wx of style==='shop'?[w*.17]:[-w*.308,w*.308]){
      const ww=w*(style==='shop'?.49:.235),wy=e*.49,wh=e*.40;
      box(front,frame,wx,wy,edge+.12,ww+.17,wh+.17,.15,.045);
      box(front,ember,wx,wy,edge+.205,ww,wh,.044,.03);
      for(const a of [-.167,.167])box(front,trim,wx+ww*a,wy,edge+.24,.055,wh,.046);
      box(front,trim,wx,wy,edge+.24,ww,.065,.046);
      box(front,snow,wx,wy-wh*.55,edge+.19,ww+.27,.12,.38,.05);
      if(style==='shop')for(let i=0;i<7;i++){const aw=box(front,i%2?cream:berry,wx+(i-3)*(ww+.37)/7,wy+wh*.67,edge+.36,(ww+.37)/7+.005,.13,.70,.023);aw.rotation.x=.23;}
      else for(const s of [-1,1])box(front,roofMat,wx+s*(ww*.54+.1),wy,edge+.17,.16,wh,.075,.021);
    }
    const attic=group(roof,0,e+rise*.35,edge+.14);
    cyl(attic,frame,0,0,0,w*.109,w*.109,.13,32).rotation.x=Math.PI/2;
    cyl(attic,ember,0,0,.083,w*.081,w*.081,.06,32).rotation.x=Math.PI/2;
    box(attic,trim,0,0,.13,.057,w*.16,.04);box(attic,trim,0,0,.13,w*.16,.057,.04);
    box(shell,bark,0,.05,edge+.28,w*.85,.12,.66,.04);
    for(let i=0;i<13;i++){const xx=w*(i/12-.5);bead(front,ember,xx,e-.11-.17*Math.sin(i*Math.PI/12),edge+.23,.043,.071,.04);}
    cord(front,pineGreen,[[-w*.49,e-.09,edge+.23],[0,e-.28,edge+.23],[w*.49,e-.09,edge+.23]],.043,22);
    if(style==='shop'){const sign=group(front,w*.43,e*.79,edge+.52);box(sign,brass,0,.27,-.18,.06,.06,.65);
      cyl(sign,pineGreen,0,0,0,.36,.36,.09,32).rotation.x=Math.PI/2;
      for(const a of [-.12,.12]){const loop=ring(sign,brass,a,.025,.066,.138,.046);loop.rotation.z=a*3;}
      beam(sign,brass,[-.20,-.11,.067],[.14,.10,.067],.067);}
    for(const g of [shell,roof,front])batch(g);
        interior.visible=false;
    const doorGlow=root.localToWorld(new T.Vector3(0,.05,edge+.65));
    pool(doorGlow.x,doorGlow.z,w*1.1,2.2);
    const house={id,root,front,roof,interior,h};houses.push(house);return house;
  }
  const cottage=chalet('cottage',-5.75,-3.35,.30,5.25,3.65,4.9,0xb65f59,0x416865,'home');
  chalet('bakery',5.25,-4.6,-.23,3.6,3.0,4.0,0xdd9a67,0x934b56,'shop');
  chalet('chalet',-9.2,1.1,.42,2.65,2.32,3.1,0x70a5a3,0x9c5854,'home');
  const roomRoot=group(cottage.interior,0,.13,0);roomRoot.scale.setScalar(.77);
  const roomFill=new T.PointLight(0xffdcaf,15,7);
  roomFill.position.set(.42,3.1,2.3);cottage.interior.add(roomFill);
  const room=createRoom(roomRoot);room.layout(true);const santa=createSanta(room.chair),cat=createCat(room.chair);
  santa.root.position.set(-.167,.60,.057);santa.root.rotation.y=.12;cat.root.position.set(.324,.642,.345);cat.root.rotation.y=.27;cat.root.scale.setScalar(1.14);
  const small=createTree(roomRoot,true);small.position.set(-.56,.02,-.15);small.scale.setScalar(.85);
  treeSurface('indoor-fir',small,1.12,.62,3.72);
  surface('cottage-floor','ground',roomRoot,unit,[0,.015,0],[6.4,.09,4.2]);
  surface('mantel','wall',room.hearth,unit,[0,1.24,.41],[1.84,.16,.15]);
  surface('wallpaper','wall',roomRoot,unit,[0,2.45,-1.90],[6.4,4.9,.14]);
  const gift=createGift(.5);roomRoot.add(gift);gift.position.set(-1,.04,.50);gift.visible=false;
  // Animals share the same felt-like oval bodies, bead eyes and stitched details as the room.
  const bunny=group(world,-4.9,.15,3.25);
  bead(bunny,cream,0,.30,0,.28,.29,.32);bead(bunny,cream,0,.60,.17,.25,.23,.23);
  for(const s of [-1,1]){bead(bunny,cream,s*.106,.86,.13,.081,.235,.074).rotation.z=-s*.14;bead(bunny,blushMat,s*.11,.88,.19,.040,.142,.024).rotation.z=-s*.14;
    bead(bunny,dark,s*.093,.63,.37,.026);bead(bunny,cream,s*.16,.092,.12,.12,.081,.17);}
  bead(bunny,blushMat,0,.56,.401,.043,.027,.023);bead(bunny,snow,0,.26,-.31,.12);batch(bunny);
  const penguin=group(world);bead(penguin,dark,0,.41,0,.30,.36,.25);bead(penguin,dark,0,.77,.018,.27,.25,.23);
  bead(penguin,cream,0,.43,.144,.226,.30,.124);
  for(const s of [-1,1]){bead(penguin,cream,s*.082,.77,.207,.092,.082,.042);bead(penguin,dark,s*.085,.79,.245,.028);bead(penguin,brass,s*.13,.092,.09,.112,.064,.168);
    bead(penguin,dark,s*.287,.45,0,.081,.205,.088).rotation.z=s*.31;}
  bead(penguin,brass,0,.70,.266,.082,.046,.068);cyl(penguin,berry,0,.625,.01,.245,.26,.086,24);batch(penguin);
  const robin=group(world,-7.9,1.02,4.1);bird(robin);robin.scale.setScalar(1.50);batch(robin);
  const downhill=toy('sled',0);world.add(downhill);downhill.position.set(1.45,2.22,-7.35);downhill.rotation.set(.28,.21,0);batch(downhill);
  // Birch seats, berry thickets and a swept skating loop give the near bank a use.
  const bench=toy('bench',5);fixed.add(bench);bench.position.set(3.5,.13,7.8);bench.rotation.y=-.51;
  const sled=toy('sled',0);fixed.add(sled);sled.position.set(-5.6,.10,8.8);sled.rotation.y=-.60;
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
  let open=false,lift=0;
  return {world,surfaces,surface,treeSurface,cottage,big,base,roomRoot,
    cottagePoint:roomRoot.localToWorld(new T.Vector3(.0,1.66,0)),cottageAngle:cottage.root.rotation.y,
    night(on){halos.visible=on;},open(value){open=value;},wake(t){santa.wake(t);},gift(){gift.visible=true;},snow(on){room.snow.visible=on;},
    update(t,dt){
      lift=T.MathUtils.damp(lift,+open,5,dt);cottage.roof.position.y=lift*5;
      cottage.roof.visible=lift<.88;cottage.front.visible=lift<.18;cottage.interior.visible=lift>.1;
      if(cottage.interior.visible){room.update(t);santa.update(t);cat.update(t);}
      bunny.position.y=.145+.28*Math.max(0,Math.sin(t*2.7))**3;bunny.rotation.y=.2+.16*Math.sin(t*.78);
      penguin.position.set(6.3+1.2*Math.sin(t*.38),.27,3.85+.48*Math.cos(t*.38));penguin.rotation.y=1.2*Math.cos(t*.38);
      robin.rotation.z=.07*Math.sin(t*2.2);
    }};
}
const blushMat=matte(0xe9a496);
