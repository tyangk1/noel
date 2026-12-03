import * as T from 'three';
import { tau,rng,texture,group,mesh,oval,box,cyl,lathe,ring,cord,contact,matte,gold,wood,felt,instances,batch } from './craft.js';
import { wallpaper,rugMap,nightMap,botanical } from './textiles.js';
import { createBauble,createCandyCane,createGift,createGingerbread,createFairyLights,createStar } from './ornaments.js';

const walnut=wood(0x997963), honey=wood(0xf1c599), panel=matte(0x354e46), panelEdge=matte(0x4e6354);
const brass=matte(0xc49c62,{metalness:.63,roughness:.38});
const warmBulb=matte(0xffe0a9,{emissive:0xffbf6c,emissiveIntensity:2.4});

function windowFrame(p){
  const win=group(p,0,1.49,-1.86), w=2.03,h=3.34;
  function arch(width,height,depth,mat,z,margin=0,map=false){
    const r=width/2,shape=new T.Shape();
    shape.moveTo(-r,0);shape.lineTo(r,0);shape.lineTo(r,height-r);
    shape.absarc(0,height-r,r,0,Math.PI,false);shape.closePath();
    const geom=map?new T.ShapeGeometry(shape,50):new T.ExtrudeGeometry(shape,{depth,bevelEnabled:true,bevelThickness:.018,bevelSize:.018,bevelSegments:3,curveSegments:32});
    if(map){const pos=geom.attributes.position,uv=geom.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,pos.getX(i)/width+.5,pos.getY(i)/height);}
    const obj=mesh(win,geom,mat,0,margin,z);if(map)obj.castShadow=false;
  }
  arch(w+.27,h+.25,.09,walnut,-.15,-.12);
  arch(w+.18,h+.16,.06,brass,-.044,-.08);
  arch(w+.12,h+.10,.055,walnut,.03,-.05);
  arch(w,h,0,new T.MeshBasicMaterial({map:nightMap(),color:0xe4edff}),.123,0,true);
  const z=.167;
  box(win,walnut,0,h*.50,z,.041,h,.053,.009);
  for(const y of [.91,2.23])box(win,walnut,0,y,z,w,.047,.059,.012);
  for(const s of [-1,1]) box(win,brass,s*.021,h*.51,z+.029,.006,h*.95,.008);
  box(win,walnut,0,-.071,.13,w+.39,.13,.40,.038);
  box(win,brass,0,-.055,.336,w+.33,.018,.014,.005);
  return {win,w,h};
}
function makeChair(parent){
  const root=group(parent),velvet=felt(0xca9363),shadow=felt(0xb67e51), welt=felt(0xe2b180);
  for(const s of [-1,1]) for(const z of [-.32,.29])lathe(root,walnut,[[.057,0],[.073,.022],[.055,.076],[.076,.14],[.077,.22]],s*.53,0,z);
  box(root,shadow,0,.255,0,1.28,.20,.89,.09);
  const back=box(root,velvet,0,.83,-.32,1.23,1.15,.27,.132);back.rotation.x=-.11;
  const backPad=box(root,velvet,0,.89,-.192,1.04,.85,.205,.10);backPad.rotation.x=-.11;
  for(const s of [-1,1]){
    const arm=box(root,velvet,s*.613,.545,.055,.23,.52,.89,.112);arm.rotation.z=-s*.035;
    cord(root,welt,[[s*.61,.302,.478],[s*.61,.58,.49],[s*.61,.747,.41],[s*.61,.79,.17],[s*.61,.79,-.22]],.013,27);
    for(let j=0;j<5;j++)oval(root,brass,s*.61,.352+j*.066,.498,.013,.013,.008);
  }
  box(root,velvet,0,.43,.092,1.03,.21,.70,.095);
  cord(root,welt,[[-.51,.437,.376],[-.46,.438,.442],[0,.439,.45],[.46,.438,.442],[.51,.437,.376]],.012,32);
  // Three tucked buttons leave a subtle quilting pattern behind the sleeper.
  for(let i=-1;i<=1;i++)oval(root,shadow,i*.29,1.12,-.105,.038,.034,.016);
  const plaid=texture(128,128,(c,w,h)=>{
    c.fillStyle='#2d514b';c.fillRect(0,0,w,h);
    for(const rotate of [0,Math.PI/2]){
      c.save();c.translate(64,64);c.rotate(rotate);
      for(const [x,width,col] of [[-42,26,'rgba(18,42,38,.7)'],[11,13,'rgba(104,42,48,.83)'],[-39,2,'#b99667'],[-29,2,'#b99667'],[17,2,'#be7969']]){
        c.fillStyle=col;c.fillRect(x,-64,width,128);}
      c.fillStyle='rgba(238,216,170,.13)';for(let x=-64;x<64;x+=3)c.fillRect(x,-64,1,128);
      c.restore();
    }
  },true);
  const woven=felt(0xffffff);woven.map=plaid;woven.side=T.DoubleSide;woven.sheen=.19;
  const positions=[],texcoords=[],indices=[];
  const folds=[[-.24,.803],[-.1,.805],[.14,.804],[.31,.795],[.411,.767],[.471,.704],[.503,.625],[.512,.529],[.515,.434]];
  for(let j=0;j<folds.length;j++)for(let i=0;i<=12;i++){
    const u=i/12,v=j/(folds.length-1),[z,y]=folds[j],fold=.012*Math.cos(u*Math.PI*4+.7*v);
    positions.push(.508+u*.204,y+fold*(1-v)-.017*Math.cos(tau*u)*v*v,z+fold*v);
    texcoords.push(u*.88,2.4*v);
    if(i<12&&j<folds.length-1){const k=j*13+i;indices.push(k,k+13,k+1,k+1,k+13,k+14);}
  }
  const blanket=new T.BufferGeometry();
  blanket.setAttribute('position',new T.Float32BufferAttribute(positions,3));blanket.setAttribute('uv',new T.Float32BufferAttribute(texcoords,2));blanket.setIndex(indices);blanket.computeVertexNormals();mesh(root,blanket,woven);
  for(let i=0;i<15;i++){const u=i/14,x=.509+.203*u,y=.434-.017*Math.cos(tau*u);
    cord(root,welt,[[x,y,.516],[x-.002,y-.017,.519],[x-.007,y-.034,.516]],.0037,4,5);}
  contact(root,0,.037,.03,1.64,1.16,.46);batch(root);
  return root;
}
function lamp(parent){
  const g=group(parent);
  lathe(g,walnut,[[0,.01],[.28,.01],[.31,.055],[.27,.09],[.12,.13],[.075,.18],[.065,.54],[.13,.57],[.13,.61],[.32,.63],[.37,.66],[.37,.72],[0,.72]]);
  lathe(g,brass,[[.155,.72],[.17,.746],[.157,.774],[.075,.793],[.047,.85],[.035,1.18],[.075,1.21]]);
  const shade=matte(0xe7bd88,{emissive:0xffb65e,emissiveIntensity:.28,side:T.DoubleSide});
  const pos=[],idx=[],seg=96;
  for(let j=0;j<2;j++)for(let i=0;i<=seg;i++){
    const a=i*tau/seg,rr=(j?.172:.327)*(i%2?.97:1.03);
    pos.push(Math.cos(a)*rr,j?1.625:1.235,Math.sin(a)*rr);
    if(i<seg&&!j){const n=seg+1;idx.push(i,i+n,i+1,i+1,i+n,i+n+1);}
  }
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setIndex(idx);geo.computeVertexNormals();
  mesh(g,geo,shade);
  for(const [r,y] of [[.327,1.235],[.175,1.625]])ring(g,brass,0,y,0,r,.012).rotation.x=Math.PI/2;
  oval(g,warmBulb,0,1.30,0,.066,.09,.066);
  const light=new T.PointLight(0xffb265,8,5);light.position.y=1.25;g.add(light);
  batch(g);return {root:g,light};
}
function framedPrint(parent){
  const p=group(parent,0,0,-1.89),paper=matte(0xffffff,{map:botanical(),roughness:.98});
  box(p,walnut,0,0,0,.91,1.14,.09,.034);box(p,brass,0,0,.053,.85,1.08,.032,.012);
  box(p,walnut,0,0,.072,.80,1.03,.017,.009);
  mesh(p,new T.PlaneGeometry(.740,.963),paper,0,0,.085);
  cord(p,brass,[[-.32,.48,-.025],[0,.80,-.025],[.32,.48,-.025]],.009,10);
  oval(p,brass,0,.80,-.026,.024,.024,.013);batch(p);return p;
}
function garland(parent){
  const g=group(parent), pine=felt(0x254a37),puffs=[],bulbs=[],berries=[],random=rng(919);
  function height(x){return 4.91+.12*x+.52*(1-Math.cos(x*1.27));}
  const pts=[];
  for(let i=0;i<=90;i++){const x=-8+i*16/90;pts.push([x,height(x),0]);}
  cord(g,walnut,pts,.025,130);
  for(let i=0;i<790;i++){const x=-8+16*i/789,a=i*2.399;
    puffs.push({pos:[x,height(x)+.065*Math.sin(a),.045*Math.cos(a)],scale:[.095+random()*.05,.018,.04],rot:[a*.4,Math.sin(a)*.31,.67*Math.sin(a)+.12],color:random()>.5?0xb7c69d:0xf1edc1});}
  instances(g,new T.SphereGeometry(1,8,5),pine,puffs);
  for(let i=0;i<33;i++){
    const x=-7.9+i*.49;for(let j=0;j<3;j++)berries.push({pos:[x+j*.026,height(x)+.02*Math.cos(j*3.1),.07+.019*Math.sin(j)],scale:[.029,.029,.029]});
  }
  instances(g,new T.SphereGeometry(1,10,7),matte(0x9a2839,{roughness:.35}),berries);
  for(const [x,drop,r] of [[-2.67,.48,.08],[.90,.74,.074],[1.43,1.28,.102],[1.77,.64,.057],[3.33,.48,.085]]){
    const y=height(x);cord(g,brass,[[x,y,0],[x,y-drop,-.003]],.004,2,5);
    const s=new T.Shape();
    for(let i=0;i<8;i++){const a=i*Math.PI/4,rad=i%2?r*.24:r;
      s[i?'lineTo':'moveTo'](Math.cos(a)*rad,Math.sin(a)*rad*1.45);}
    s.closePath();mesh(g,new T.ExtrudeGeometry(s,{depth:.014,bevelSize:.004,bevelThickness:.004,bevelSegments:2}),gold,x,y-drop-r,0);
  }
  for(let i=0;i<55;i++){const x=-8+16*i/54;bulbs.push({pos:[x,height(x)-.055+.04*Math.sin(i),.088],scale:[.022,.032,.022]});}
  instances(g,new T.SphereGeometry(1,10,6),warmBulb,bulbs);g.position.z=-1.69;
  return g;
}
function fireplace(parent) {
  const g=group(parent),stone=matte(0x937561),fireHole=matte(0x3b282a),cream=matte(0xc4a387);
  box(g,stone,0,.64,0,1.66,1.28,.51,.049);
  box(g,fireHole,0,.47,.268,1.09,.83,.023,.09);
  for(const s of [-1,1]){
    box(g,cream,s*.647,.60,.29,.16,.99,.14,.025);
    for(const y of [.18,1.05])box(g,stone,s*.647,y,.30,.23,.072,.19,.013);
  }
  box(g,walnut,0,1.28,.05,1.86,.14,.73,.035);
  box(g,brass,0,1.22,.39,1.79,.025,.02);
  box(g,stone,0,.086,.29,1.82,.17,.68,.03);
  const flames=group(),amber=matte(0xf29843,{emissive:0xff711c,emissiveIntensity:1.25});
  const flameTip=matte(0xffcd7b,{emissive:0xffb040,emissiveIntensity:1.68});
  for(let i=0;i<6;i++){const x=(i-2.5)*.105,h=.18+Math.sin(i*2.3)**2*.14;
    const profile=[[.003,0],[.051,.014],[.070,.065],[.067,.11],[.047,h*.56],[.027,h*.74],[.011,h*.89],[.001,h]];
    const f=lathe(flames,amber,profile,x,.214,.316);f.rotation.z=Math.sin(i*1.9)*.26;
    const core=lathe(flames,flameTip,profile,x,.214,.356);core.scale.set(.54,.62,.46);
  }
  const firelight=new T.PointLight(0xff9b4d,2.3,3.8);firelight.position.set(0,.57,.62);g.add(firelight);
  for(const s of [-1,1]){const log=cyl(g,walnut,s*.12,.213,.356,.064,.069,.55,16);log.rotation.z=s*1.31;}
  const wax=matte(0xffdfaf);
  for(let i=0;i<3;i++){const x=-.55+i*.175,h=.19+(i%2)*.12;
    cyl(g,brass,x,1.38,0,.081,.085,.045);cyl(g,wax,x,1.4+h*.5,0,.052,.059,h);
    oval(g,warmBulb,x,1.433+h,0,.018,.038,.017);}
  const sock=felt(0xa93b43),trim=felt(0xf4dcb8);
  for(const s of [-1,1]){
    const stocking=group(g,s*.39,1.19,.442);stocking.rotation.z=-.13+s*.09;
    oval(stocking,sock,0,-.134,0,.081,.149,.044);oval(stocking,sock,-.043,-.245,.005,.115,.064,.048);
    box(stocking,trim,0,-.029,0,.186,.088,.099,.028);
  }
  batch(g);g.add(flames);return {root:g,flames};
}
export function createRoom(scene){
  const shell=group(scene), wallMap=wallpaper();wallMap.repeat.set(20,7);
  box(shell,matte(0xffffff,{map:wallMap}),0,3.52,-2.078,20,7.2,.19);
  box(shell,panel,0,.58,-1.948,20,1.16,.112);
  for(const [y,h,d,mat] of [[.10,.2,.20,walnut],[.19,.033,.22,brass],[1.13,.08,.18,panelEdge],[1.20,.085,.24,walnut],[1.25,.022,.22,brass],[5.93,.14,.23,walnut],[5.85,.03,.24,brass]])
    box(shell,mat,0,y,-1.90,20,h,d);
  for(let i=-12;i<=12;i++){
    const x=i*.89;
    for(const xx of [x-.37,x+.37])box(shell,panelEdge,xx,.657,-1.87,.028,.78,.025,.009);
    for(const y of [.269,1.043])box(shell,panelEdge,x,y,-1.87,.757,.026,.025,.008);
  }
  box(shell,walnut,0,-.095,2,20,.15,10);
  const floorColors=[0xe2c2a3,0xd6bc9d,0xcda887,0xe1c2a3,0xcfb196].map(wood);
  for(let row=0;row<18;row++)for(let col=-3;col<=3;col++){
    const x=col*3.4+(row%3)*1.1;
    box(shell,floorColors[Math.abs(row*11+col*7)%5],x,-.039,-2+row*.46,3.395,.077,.456);
  }
  batch(shell);
  const {win,w,h}=windowFrame(scene);batch(win);
  const print=framedPrint(scene),swag=garland(scene),hearth=fireplace(scene),chair=makeChair(scene),lamplight=lamp(scene);
  const rug=group(scene),map=rugMap(),rim=felt(0xd4b185);
  const rugBase=cyl(rug,rim,0,.017,0,1,1,.027,112);rugBase.scale.set(2.25,1,1.37);
  const face=mesh(rug,new T.CircleGeometry(1,112),matte(0xffffff,{map,bumpMap:map,bumpScale:.009,roughness:.99}),0,.032,0);
  face.scale.set(2.25,1.37,1);face.rotation.x=-Math.PI/2;
  const snowGeo=new T.BufferGeometry(),snowPos=new Float32Array(84*3),random=rng(888),snowSeeds=[];
  for(let i=0;i<84;i++)snowSeeds.push([random(),random(),.13+.19*random()]);
  snowGeo.setAttribute('position',new T.BufferAttribute(snowPos,3));
  const snow=new T.Points(snowGeo,new T.PointsMaterial({color:0xe1efff,size:.015,transparent:true,opacity:.9,depthWrite:false}));
  win.add(snow);snow.frustumCulled=false;snow.visible=false;
  function update(t) {
    lamplight.light.intensity=1.85+.07*Math.sin(t*3.7)+.04*Math.sin(t*7.2);
    hearth.flames.scale.y=1+.055*Math.sin(t*4.2);
    if(snow.visible){
      snowSeeds.forEach(([u,v,s],i)=>{
        const x=(u-.5)*(w-.025)+.018*Math.sin(t*s+i);
        const top=h-w/2+Math.sqrt(Math.max(0,(w/2)**2-x*x))-.025;
        snowPos[i*3]=x;snowPos[i*3+1]=.016+((v*top-t*s)%top+top)%top;snowPos[i*3+2]=.136;
      });snowGeo.attributes.position.needsUpdate=true;
    }
  }
  return {chair,snow,update,layout(narrow){
    win.position.x=narrow?-.56:-.94;win.position.y=narrow?1.63:1.36;
    print.position.set(narrow?1.12:1.42,narrow?3.12:2.95,-1.89);
    swag.position.y=narrow?.21:-.55;
    chair.position.set(narrow?.91:1.20,0,narrow?.08:.04);chair.rotation.y=-.22;
    lamplight.root.position.set(narrow?1.78:2.42,0,-.61);
    hearth.root.position.set(narrow?-2.47:-2.86,0,-1.02);
    rug.position.set(0,0,.25);rug.scale.x=narrow?.88:1.13;
  }};
}

export function createTray(scene,narrow){
  const root=group(scene),tray=group(root),w=narrow?2.85:5.25,d=narrow?1.34:.81;
  const fabric=felt(0x713441),welting=felt(0xac7570);
  box(tray,walnut,0,.0,0,w,.18,d,.079);
  box(tray,brass,0,.052,0,w+.018,.025,d+.018,.011);
  box(tray,honey,0,.086,0,w-.015,.075,d-.015,.035);
  box(tray,fabric,0,.124,0,w-.11,.052,d-.105,.026);
  for(const s of [-1,1]){
    box(tray,walnut,0,.154,s*(d/2-.035),w-.048,.095,.067,.030);
    box(tray,brass,0,.2,s*(d/2-.035),w-.075,.013,.023,.006);
    box(tray,walnut,s*(w/2-.035),.154,0,.068,.095,d-.04,.03);
  }
  const pieces=[createBauble(),createBauble('pine'),createBauble('champagne'),createCandyCane(),createGingerbread(),createGift(),createFairyLights(),createStar()];
  const columns=narrow?4:8,rows=narrow?2:1,cw=(w-.13)/columns,rd=(d-.13)/rows;
  for(let i=1;i<columns;i++)box(tray,welting,(i-columns/2)*cw,.153,0,.019,.028,d-.12,.009);
  if(narrow)box(tray,welting,0,.153,0,w-.12,.027,.018,.008);
  pieces.forEach((piece,i)=>{
    const x=(i%columns-(columns-1)/2)*cw,z=(Math.floor(i/columns)-(rows-1)/2)*rd;
    contact(tray,x,.153,z,.48,.40,.57);
    piece.position.set(x,i<3?.351:i===5?.156:.247,z);
    if(i>=3&&i!==5){piece.rotation.x=-1.18;piece.rotation.z=i===3?-.36:i===4?.17:i===7?-.1:0;}
    if(i===5)piece.rotation.y=.19;
    tray.add(piece);
  });
  for(const s of [-1,1])for(const a of [-1,1])oval(root,brass,s*(w/2-.19),.064,a*(d/2-.16),.09,.06,.08);
  tray.rotation.x=narrow?.245:.16;tray.position.y=narrow?.25:.16;batch(tray);
  contact(root,0,.006,0,w*1.11,d*1.37,.53);
  return root;
}
