import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {group,matte,batch,texture} from './craft.js';
import {toy} from './toys.js';
import {state,onChange,edit} from './state.js';
import {palette,family} from './catalog.js';

import {sizeSteps,baubleDiameter,topperHeight,ornamentScale,slimWidth,taper,propScale,sizes} from './scale.js';

const up=new T.Vector3(0,1,0),front=new T.Vector3(0,0,1),v=a=>new T.Vector3(...a);
const clamp=T.MathUtils.clamp;
const clips=new Set(['bird','winterRobin','blueJay']);
// Keep the cord legible in the overview and hairline-thin in close-ups.
const thread=new T.MeshBasicMaterial({color:0xf3cc82});
thread.name='hanger-thread';
const viewHeight={value:844};
thread.onBeforeCompile=shader=>{
  shader.uniforms.viewHeight=viewHeight;
  shader.vertexShader='uniform float viewHeight;\n'+shader.vertexShader.replace('#include <project_vertex>',`
    #include <project_vertex>
    vec4 axis = vec4(0.0, position.y, 0.0, 1.0);
    #ifdef USE_INSTANCING
      axis = instanceMatrix * axis;
    #endif
    vec3 center = (modelViewMatrix * axis).xyz;
    vec3 offset = mvPosition.xyz - center;
    float radius = length(offset);
    float pixel = -2.0 * mvPosition.z / (projectionMatrix[1][1] * viewHeight);
    if (radius > 0.000001)
      mvPosition.xyz = center + offset * clamp(radius, pixel * 0.55, pixel * 0.85) / radius;
    gl_Position = projectionMatrix * mvPosition;
  `);
};
function mountedToy(kind,art){
  const model=group(),unit=1/ornamentScale(kind,1);
  model.add(art);
  let contact=new T.Vector3(),length=0;
  if(clips.has(kind)){
    contact.copy(art.userData.perch||new T.Vector3(.005,.02,.012));
    art.rotation.y=-Math.PI/2+(kind==='bird'?0:.48);contact.applyEuler(art.rotation);
  }else if(kind==='cane'){
    contact.set(.006,.186,0).applyAxisAngle(front,-.16);
  }else{
    // Locate the top of the actual cap or loop, including asymmetric toys.
    art.updateMatrixWorld(true);
    const point=new T.Vector3();contact.y=-Infinity;
    art.traverse(part=>{
      if(!part.isMesh)return;
      const pos=part.geometry.attributes.position;
      for(let i=0;i<pos.count;i++){
        point.fromBufferAttribute(pos,i).applyMatrix4(part.matrixWorld);
        if(point.y>contact.y+.0001||(Math.abs(point.y-contact.y)<.0001&&point.x**2+point.z**2<contact.x**2+contact.z**2))contact.copy(point);
      }
    });
    length=.66*unit;
    const wire=new T.Mesh(new T.CylinderGeometry(unit*.016,unit*.016,length,7),thread);
    wire.position.y=-length/2;model.add(wire);
  }
  art.position.sub(contact);art.position.y-=length;
  model.userData.center=new T.Box3().setFromObject(art).getCenter(new T.Vector3());
  return model;
}
export function decoration(scene,village,camera,canvas,finish,music){
  const {surfaces}=village,ray=new T.Raycaster(),models=new Map(),built=new Map(),anchors=new Map(),drawn=group(scene);
  let visibleInstances=[],strokes=[],preview=null,previewKind='';
  const pieces=new Map(), ringing=new Map(), hanging=new Set(), lampsOff=new Set();
  const events={};let clock=0,chasing=false;
  const strokeCache=new Map();
  const active=o=>{for(let p=o;p;p=p.parent)if(!p.visible)return false;return true;};
  const look=id=>state.looks["@"+id]||0;
  function template(kind,colour,bits=0){
    const key=[kind,colour,bits].join("/");if(!models.has(key)){const art=toy(kind,colour,bits);const root=family(kind)==='ornaments'?mountedToy(kind,art):art;batch(root);finish?.(root);
      root.traverse(p=>{if(p.material?.name==='lantern-glass'){
        p.material=new T.MeshBasicMaterial({color:new T.Color(2.15,1.57,.71)});p.material.name='lantern-glass';
      }});root.updateMatrixWorld(true);models.set(key,root);}
    return models.get(key);
  }
  function coordinates(x,y){
    const r=canvas.getBoundingClientRect();
    ray.setFromCamera(new T.Vector2((x-r.left)/r.width*2-1,1-(y-r.top)/r.height*2),camera);
  }
  function hit(x,y,ignore){
    coordinates(x,y);
    const colliders=[...surfaces.values()].filter(s=>active(s.anchor)&&(ignore==null||s.item!==ignore)).map(s=>s.object);
    const first=ray.intersectObjects(colliders,false)[0];if(!first)return null;
    const surface=first.object.userData.surface,worldNormal=first.face.normal.clone().applyNormalMatrix(new T.Matrix3().getNormalMatrix(first.object.matrixWorld));
    return {surface,point:first.point,normal:worldNormal,distance:first.distance};
  }
  function pick(x,y){
    coordinates(x,y);
    const i=ray.intersectObjects(visibleInstances.filter(o=>active(o)),false)[0];
    if(!i)return null;
    const cover=hit(x,y);
    if(cover&&cover.distance<i.distance-.12&&cover.surface.item!==i.object.userData.ids[i.instanceId])return null;
    return i.object.userData.ids[i.instanceId];
  }
  function valid(kind,h){
    if(!h||h.surface.type==="secret")return false;const f=family(kind),type=h.surface.type;
    if(f==='toppers'||f==='ornaments')return type==='tree';
    if(kind==='paint')return !!h.surface.paint;
    if(f==='props'){
      if(kind==='wreath'||kind==='stocking')return h.normal.y<.65;
      if(kind==='skates')return type==='pond';
      return h.normal.y>.52;
    }return true;
  }
  function placement(kind,h,colour,size=2,rotation=0){
    const {surface:s}=h;const anchor=s.anchor;
    const p=anchor.worldToLocal(h.point.clone()),n=h.normal.clone().applyMatrix3(new T.Matrix3().setFromMatrix4(anchor.matrixWorld).transpose()).normalize();
    if(family(kind)==='toppers'&&s.type==='tree'){p.set(0,s.tip,0);n.copy(up);}
    return {kind,colour,size,rotation,parent:s.id,position:p.toArray().map(n=>Math.round(n*100)/100),normal:n.toArray()};
  }
  function treeHeight(s){return s.tip*s.anchor.getWorldScale(new T.Vector3()).y;}
  function diameter(s){return baubleDiameter(treeHeight(s),s.id==='indoor-fir');}
  function onBranch(s,p){
    const a=Math.atan2(p.x,p.z);
    p.y=clamp(p.y,s.base,s.tip);
    const r=s.radiusAt(p.y,a);
    return p.set(Math.sin(a)*r,p.y,Math.cos(a)*r);
  }
  const attachedTips=new WeakMap();
  function branchTip(s,o){
    const p=onBranch(s,v(o.position)),scale=s.anchor.getWorldScale(new T.Vector3());
    const cached=attachedTips.get(o),ratio=scale.y/scale.x;
    if(cached&&cached.host===s&&cached.pos===o.position&&cached.size===o.size&&cached.kind===o.kind&&cached.ratio===ratio)return cached.tip.clone();
    const d=diameter(s)*sizeSteps[o.size]*taper((p.y-s.base)/(s.tip-s.base));
    const drop=clips.has(o.kind)?0:Math.max(0,-template(o.kind,o.colour).userData.center.y)*ornamentScale(o.kind,d);
    const tip=s.needleTip(p,d/scale.x,ratio,drop/scale.y);
    attachedTips.set(o,{host:s,pos:o.position,size:o.size,kind:o.kind,ratio,tip:tip.clone()});return tip;
  }
  function branchWorld(s,item){return s.anchor.localToWorld(branchTip(s,item));}
  function separation(data,items,ignore){
    const s=surfaces.get(data.parent),point=branchWorld(s,data);
    let nearest=Infinity;
    for(const other of items){
      if(other.id===ignore||other.parent!==s.id||family(other.kind)!=='ornaments')continue;
      nearest=Math.min(nearest,point.distanceToSquared(branchWorld(s,other)));
    }
    return nearest;
  }
  function clearBranch(data,ignore){
    const s=surfaces.get(data.parent);
    return family(data.kind)!=='ornaments'||separation(data,state.items,ignore)>=(.8*diameter(s))**2;
  }
  function matrix(o){
    const surface=surfaces.get(o.parent);if(!surface)return new T.Matrix4();
    const anchor=surface.anchor,local=v(o.position);
    if(surface.type==='tree'&&family(o.kind)==='ornaments')local.copy(branchTip(surface,o));
    if(surface.type==='tree'&&family(o.kind)==='toppers')local.set(0,surface.tip,0);
    const p=anchor.localToWorld(local.clone());
    const normal=v(o.normal).applyNormalMatrix(new T.Matrix3().getNormalMatrix(anchor.matrixWorld));
    const f=family(o.kind),size=sizeSteps[o.size],obj=new T.Object3D();
    let scale=size;
    if(f==='ornaments'&&surface.type==='tree'){
      const d=diameter(surface)*size*taper((local.y-surface.base)/(surface.tip-surface.base));
      scale=ornamentScale(o.kind,d);
      const outward=new T.Vector3(local.x,0,local.z).normalize().transformDirection(anchor.matrixWorld);
      obj.rotation.y=Math.atan2(outward.x,outward.z);
    }
    if(f==='toppers'&&surface.type==='tree'){
      scale*=topperHeight(treeHeight(surface))/(o.kind==='snowStar'?.46:.452);
      p.y+=.20*scale;obj.rotation.y=.15;
    }
    if(f==='props'){
      scale*=propScale[o.kind]??1;
      if(['wreath','stocking'].includes(o.kind)){obj.quaternion.setFromUnitVectors(front,normal);p.addScaledVector(normal,.08);}
      else{obj.quaternion.setFromUnitVectors(up,normal);p.addScaledVector(normal,.006);}
    }
    if(['wreath','stocking'].includes(o.kind))obj.rotateZ(o.rotation*Math.PI/6);else obj.rotateY(o.rotation*Math.PI/6);
    obj.position.copy(p);obj.scale.setScalar(scale);if(o.kind==="pine"&&(look(o.id)&4)){obj.scale.x*=slimWidth;obj.scale.z*=slimWidth;}obj.updateMatrix();return obj.matrix;
  }
  function registerProp(item,m){
    if(family(item.kind)!=='props')return;
    const host=surfaces.get(item.parent).anchor,root=group(host);host.matrixWorld.clone().invert().multiply(m).decompose(root.position,root.quaternion,root.scale);root.updateWorldMatrix(true,true);
    const id='@'+item.id;let surf;
    if(item.kind==='pine')surf=village.treeSurface(id,root,2.2);
    else{
      const bounds=new T.Box3().setFromObject(template(item.kind,item.colour,look(item.id))),center=bounds.getCenter(new T.Vector3()),dim=bounds.getSize(new T.Vector3());
      surf=village.surface(id,'prop',root,propBox,center.toArray(),dim.toArray());
    }
    surf.item=item.id;surf.host=item.parent;anchors.set(id,root);root.updateMatrixWorld(true);
  }
  const propBox=new T.BoxGeometry(1,1,1);
  const wireMat=matte(0x6b6850),hollyMat=matte(0x326755),snowMat=matte(0xfdfaff);
  const bulbs=new Map(),animated=[];
  function bulbMaterial(mode,i,col){
    const c=mode==='rainbow'?['#ffc87d','#fb6777','#8edbaa','#8fbcff'][i%4]:mode==='warm'?['#ffa94d','#ffd089','#ffe3ad'][i%3]:palette[col];
    const phase=i%6,key=mode+c+phase;
    if(!bulbs.has(key)){const m=matte(c,{emissive:c,emissiveIntensity:1.9,roughness:.30});bulbs.set(key,m);animated.push([m,mode,phase]);}
    return bulbs.get(key);
  }
  const pip=new T.SphereGeometry(1,9,6);
  function strokeModel(s){
    const surface=surfaces.get(s.parent);if(!surface||s.points.length<2)return;
    const root=group(surface.anchor),p=s.points.map(v);
    // Resample in surface coordinates so long interpolated wires follow the boughs.
    const path=new T.CatmullRomCurve3(p,false,'centripetal');
    const tree=surface.type==='tree',d=tree?diameter(surface):baubleDiameter(sizes.hero);
    const samples=tree?path.getPoints(clamp(Math.ceil(path.getLength()*40/surface.tip),12,360)):p;
    const lift=d*.13/surface.anchor.getWorldScale(new T.Vector3()).x;
    // Wires follow a smoothed silhouette (neighbouring angles and heights averaged, tucked slightly in),
    // so a single protruding bough can't pull a garland out into a loop in the air.
    if(tree)for(const point of samples){
      const a=Math.atan2(point.x,point.z),y=clamp(point.y,surface.base,surface.tip),dy=(surface.tip-surface.base)*.025;
      let sum=0,n=0;
      for(const da of [-.36,-.18,0,.18,.36])for(const yy of [y-dy,y,y+dy]){sum+=surface.radiusAt(clamp(yy,surface.base,surface.tip),a+da);n++;}
      const r=Math.min(surface.radiusAt(y,a),sum/n*.97)+lift;
      point.set(Math.sin(a)*r,y,Math.cos(a)*r);
    }
    const curve=new T.CatmullRomCurve3(samples,false,'centripetal');
    const unit=surface.anchor.getWorldScale(new T.Vector3()).length()/Math.sqrt(3);
    const length=curve.getLength()*unit;
    const snowy=s.kind==='powder',leaves=s.kind==='holly',tinsel=s.kind==='tinsel',beads=s.kind==='beads';
    const garland=leaves||tinsel||beads;
    const rad=(snowy?.103:garland?d*.09:d*.022)/unit;
    const tint=matte(palette[s.colour],garland?{metalness:.48,roughness:.34,emissive:palette[s.colour],emissiveIntensity:.14}:{});
    const line=new T.Mesh(new T.TubeGeometry(curve,clamp(Math.ceil(length*8),3,320),rad,6,false),snowy?snowMat:leaves?hollyMat:tinsel?tint:wireMat);root.add(line);
    const groups=new Map(),bulbPoints=[],count=clamp(Math.ceil(length/(snowy?.13:tinsel?d*.12:beads?d*.47:garland?d*.71:d*1.06)),2,220),dummy=new T.Object3D();
    for(let i=0;i<count;i++){
      dummy.position.copy(curve.getPointAt(i/(count-1)));dummy.rotation.set(.3,i*2.4,i*.8);
      const r=(snowy?.14:beads?d*.17:garland?d/8:d*.106)/unit;
      dummy.scale.set(tinsel?r*(1.45+.4*Math.sin(i*1.9)):r,snowy?r*.55:leaves?r*.53:tinsel?r*.58:r,tinsel?r*.47:r);dummy.updateMatrix();
      if(!garland&&!snowy)bulbPoints.push(dummy.position.x,dummy.position.y,dummy.position.z);
      const mat=snowy?snowMat:leaves&&i%4?hollyMat:(leaves||beads||tinsel)?tint:bulbMaterial(s.kind,i,s.colour);
      if(!groups.has(mat))groups.set(mat,[]);groups.get(mat).push(pip.clone().applyMatrix4(dummy.matrix));
    }
    for(const [mat,geos] of groups){const merged=mergeGeometries(geos);root.add(new T.Mesh(merged,mat));geos.forEach(g=>g.dispose());}
    root.userData.tint=tint;root.userData.light=bulbPoints.length>0;
    if(bulbPoints.length){
      const geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.Float32BufferAttribute(bulbPoints,3));
      const glow=new T.Points(geometry,new T.PointsMaterial({map:snapMap,color:0xffb64e,size:d*1.22,transparent:true,opacity:.95,depthWrite:false,blending:T.AdditiveBlending}));
      root.add(glow);
      const dark=new T.InstancedMesh(pip,wireMat,count);
      for(let i=0;i<count;i++){dummy.position.fromArray(bulbPoints,i*3);dummy.scale.setScalar(d*.10/unit);dummy.updateMatrix();dark.setMatrixAt(i,dummy.matrix);}
      dark.visible=false;root.add(dark);root.userData.dark=dark;
    }else if(garland){
      const spark=new T.Sprite(new T.SpriteMaterial({map:snapMap,color:0xffe7ae,blending:T.AdditiveBlending,depthWrite:false}));
      spark.visible=false;spark.scale.setScalar(d*2/unit);root.add(spark);root.userData.spark=spark;root.userData.curve=curve;
    }
    return root;
  }
  function removeStroke(o){
    if(!o)return;reveals.delete(o);o.removeFromParent();
    o.traverse(n=>{if(n.isInstancedMesh)n.dispose();else if(!n.isSprite)n.geometry?.dispose();if(n.isPoints||n.isSprite)n.material.dispose();});
    o.userData.tint.dispose();
  }
  const reveals=new Map();
  function ranges(model,draw,lit){
    const {dark,spark,curve}=model.userData;
    model.children.forEach((part,i)=>{
      if(part===spark){spark.visible=draw<1;if(spark.visible)curve.getPointAt(draw,spark.position);return;}
      if(part===dark){dark.visible=lit<1;dark.count=Math.ceil(dark.instanceMatrix.count*draw);return;}
      const geo=part.geometry,n=geo.index?.count??geo.attributes.position.count;
      const f=i&&dark?lit:draw;
      geo.setDrawRange(0,part.isPoints?Math.floor(n*f):3*Math.floor(n*f/3));
    });
  }
  function clipLights(){
    const models=state.strokes.filter(s=>s.parent==='square-fir'&&family(s.kind)==='lights')
      .map(s=>strokeCache.get(s)).filter(Boolean);
    const parts=models.flatMap(m=>m.children.map(part=>({
      part,visible:part.visible,range:{...part.geometry.drawRange},count:part.count
    })));
    return {
      set(power){for(const model of models)ranges(model,1,power);},
      restore(){for(const {part,visible,range,count} of parts){
        part.visible=visible;part.geometry.setDrawRange(range.start,range.count);if(part.isInstancedMesh)part.count=count;
      }}
    };
  }
  function revealStroke(s){
    const model=strokeCache.get(s);if(!model)return;
    model.visible=true;reveals.set(model,clock);ranges(model,model.userData.light?1:0,0);
  }
  const treeScales=new Map([['square-fir',village.big.scale.clone()],['indoor-fir',village.small.scale.clone()]]);
  function refresh(){
    for(const [id,initial] of treeScales){
      const root=surfaces.get(id).anchor,bits=state.looks[id]||0;
      root.scale.copy(initial);if(bits&4){root.scale.x*=slimWidth;root.scale.z*=slimWidth;}
      root.userData.styleNeedles(bits&3);root.updateWorldMatrix(true,true);
    }
    village.santa.dress(state.looks.santa||0,finish);village.cat.dress(state.looks.cat||0,finish);
    pieces.clear();hanging.clear();
    for(const [id,o] of anchors){surfaces.delete(id);o.removeFromParent();}anchors.clear();
    for(const o of visibleInstances){o.dispose();o.removeFromParent();}visibleInstances=[];
    const sets=new Map(),pending=state.items.slice();
    // Resolve parents first, including gifts stacked on gifts and ornaments on planted trees.
    for(let pass=0;pending.length&&pass<=state.items.length;pass++){
      const before=pending.length;
      for(let j=0;j<pending.length;){const item=pending[j],s=surfaces.get(item.parent);if(!s){j++;continue;}
        if(family(item.kind)==='ornaments'&&!clips.has(item.kind))hanging.add(item.id);
        const m=matrix(item);registerProp(item,m);let mount=drawn;for(let parent=s.anchor;parent;parent=parent.parent){if([village.big,village.cottage.front,village.cottage.roof,village.cottage.interior].includes(parent)){mount=parent;break;}}const key=[item.kind,item.colour,look(item.id),mount.uuid].join('/');
        if(!sets.has(key))sets.set(key,{entries:[],mount});
        sets.get(key).entries.push([item,m]);pending.splice(j,1);}
      if(pending.length===before)break;
    }
    for(const {entries,mount} of sets.values()){
      const [first]=entries[0],model=template(first.kind,first.colour,look(first.id)),inverse=mount.matrixWorld.clone().invert();
      model.traverse(part=>{if(!part.isMesh)return;
        const o=new T.InstancedMesh(part.geometry,part.material,entries.length);o.userData.ids=entries.map(([i])=>i.id);
        entries.forEach(([item,m],i)=>{
          const base=inverse.clone().multiply(m),local=part.matrixWorld;
          const piece={mesh:o,i,base,local,hat:part.material.name==='snow-cap',lamp:part.material.name==='lantern-glass'};
          if(!pieces.has(item.id))pieces.set(item.id,[]);pieces.get(item.id).push(piece);
          o.setMatrixAt(i,base.clone().multiply(local));
          o.setColorAt(i,new T.Color(piece.lamp&&lampsOff.has(item.id)?0x242633:0xffffff));
        });
        o.castShadow=o.receiveShadow=true;mount.add(o);visibleInstances.push(o);o.computeBoundingSphere();
      });
    }
    const present=new Set(state.strokes);
    for(const [s,model] of strokeCache){
      if(!present.has(s)||model.parent!==surfaces.get(s.parent)?.anchor){
        removeStroke(model);strokeCache.delete(s);
      }
    }
    strokes=state.strokes.map(s=>{
      if(!strokeCache.has(s)){
        const model=strokeModel(s);if(model)strokeCache.set(s,model);
      }
      return strokeCache.get(s);
    });
    for(const s of surfaces.values())if(s.paint){
      if(!built.has(s.paint))built.set(s.paint,s.paint.color.clone());
      s.paint.color.copy(built.get(s.paint));
    }
    for(const [id,col] of Object.entries(state.paint))surfaces.get(id)?.paint?.color.set(palette[col]);
    for(const item of pendingDrops.keys())if(!state.items.includes(item)){
      pendingDrops.delete(item);concealed.delete(item.id);
    }
    for(const id of concealed)conceal({id});
    scene.updateMatrixWorld(true);
  }
  const snapMap=texture(32,32,c=>{
    const glow=c.createRadialGradient(16,16,0,16,16,16);
    glow.addColorStop(0,'#fff5cf');glow.addColorStop(.24,'#ffdc87');glow.addColorStop(1,'#ffc45800');
    c.fillStyle=glow;c.fillRect(0,0,32,32);
  });
  function dropPreview(){
    if(preview){preview.removeFromParent();preview.traverse(o=>{o.material?.dispose();});preview=null;}
    previewKind='';
  }
  function ghost(kind,colour,x,y,id){
    const h=hit(x,y,id);
    if(!h){if(preview)preview.visible=false;return false;}
    if(previewKind!==kind+colour){
      dropPreview();previewKind=kind+colour;preview=group(scene);preview.matrixAutoUpdate=false;
      const copy=template(kind,colour).clone(true);
      copy.traverse(o=>{if(o.isMesh){o.material=o.material.clone();if(o.material.name===thread.name)o.material.onBeforeCompile=thread.onBeforeCompile;o.material.transparent=true;o.material.opacity=.66;o.material.depthWrite=false;o.castShadow=false;}});
      preview.add(copy);
      if(family(kind)==='ornaments'){
        const glow=new T.Sprite(new T.SpriteMaterial({map:snapMap,transparent:true,depthWrite:false}));
        glow.scale.setScalar(.44/ornamentScale(kind,1));preview.add(glow);
      }
    }
    const existing=state.items.find(o=>o.id===id);
    const data=placement(kind,h,colour,existing?.size,existing?.rotation);
    const good=valid(kind,h)&&clearBranch(data,id);preview.visible=true;
    preview.matrix.copy(matrix(data));preview.matrixWorldNeedsUpdate=true;
    preview.traverse(o=>{if(o.isMesh&&o.material.emissive)o.material.emissive.setHex(good?0x448e68:0x9c3841);});
    return good;
  }
  function nextId(s){
    const used=new Set([...s.items,...s.strokes].map(o=>o.id||0));
    const max=Math.max(0,...used);
    if(max<65535)return max+1;
    let id=1;while(used.has(id))id++;return id;
  }
  function cascade(s,id){
    const ids=new Set([id]);for(const n of ids)for(const o of s.items)if(o.parent==='@'+n)ids.add(o.id);
    for(const n of ids)delete s.looks["@"+n];
    s.items=s.items.filter(o=>!ids.has(o.id));s.strokes=s.strokes.filter(o=>!o.parent.startsWith('@')||!ids.has(+o.parent.slice(1)));
  }
  function place(kind,colour,h,id){
    if(!valid(kind,h))return false;
    const old=state.items.find(o=>o.id===id),data=placement(kind,h,colour,old?.size,old?.rotation);
    if(!clearBranch(data,id))return false;
    if(id){let parent=data.parent;while(parent.startsWith('@')){if(parent==='@'+id)return false;parent=state.items.find(o=>'@'+o.id===parent)?.parent||'';}}
    if(!old&&state.items.length+state.strokes.length>=300&&!(family(kind)==='toppers'&&state.items.some(o=>o.parent===data.parent&&family(o.kind)==='toppers')))return false;
    edit(s=>{
      if(family(kind)==='toppers')s.items=s.items.filter(o=>o.id===id||family(o.kind)!=='toppers'||o.parent!==data.parent);
      if(old)Object.assign(old,data);else{
        s.items.push({...data,id:nextId(s)});
      }
    });if(!old){const item=state.items.at(-1);if(family(kind)==='ornaments')drops.set(item.id,clock);events.placed?.(item);}return true;
  }
  function tapHang(kind,colour,h,x,y,cluster){
    if(h?.surface.type!=='tree')return false;
    const hang=target=>cluster?hangCluster(kind,colour,target,cluster):place(kind,colour,target);
    if(hang(h))return true;
    // Nearby taps can share a projected needle. Try progressively wider rings on the same host.
    for(const radius of [12,22,34,48])for(let i=0;i<8;i++){
      const a=i*Math.PI/4;
      const near=hit(x+radius*Math.cos(a),y+radius*Math.sin(a));
      if(near?.surface===h.surface&&hang(near))return true;
    }
    return false;
  }
  function spiral(surface,kind,direction=1){
    const [low,high,turns]=kind==='beads'?[.055,.34,1.55]:kind==='tinsel'?[.32,.64,1.45]:[.05,.94,4.3];
    const segments=Math.ceil(turns*14),points=[];
    for(let i=0;i<=segments;i++){
      const f=i/segments,a=direction*(f*turns*Math.PI*2+.8);
      const y=surface.base+(surface.tip-surface.base)*(low+(high-low)*f+(kind==='warm'?.017:.047)*Math.cos(a*3));
      points.push(onBranch(surface,new T.Vector3(Math.sin(a),y,Math.cos(a))).toArray().map(n=>Math.round(n*100)/100));
    }
    return {kind,colour:kind==='tinsel'?11:10,parent:surface.id,points};
  }
  function hangCluster(kind,colour,h,{variety,number}){
    const surface=h.surface,lead=placement(kind,h,colour),batch=[lead];
    if(!clearBranch(lead)||state.items.length+state.strokes.length>296)return false;
    const view=surface.anchor.worldToLocal(camera.getWorldPosition(new T.Vector3()));
    const facing=Math.atan2(view.x,view.z),aim=v(lead.position);
    const delta=Math.atan2(aim.x,aim.z)-facing,azimuth=Math.atan2(Math.sin(delta),Math.cos(delta));
    const occupied=state.items.filter(o=>o.parent===surface.id&&family(o.kind)==='ornaments').concat(lead);
    const projected=occupied.map(o=>branchWorld(surface,o).project(camera));
    const screen=canvas.getBoundingClientRect(),aspect=screen.width/screen.height;
    for(let j=0;j<2;j++){
      const choices=variety.filter(([k,c])=>!batch.some(o=>o.kind===k||o.colour===c));
      const [k,c]=choices[(number+j)%choices.length];
      let best=null,high=-Infinity;
      for(let i=0;i<32;i++){
        const a=facing+clamp(azimuth+(1.8*((i*.618+number*.23)%1)-.9),-1.04,1.04);
        const height=clamp(aim.y+((i*.414+j*.25)%1-.5)*1.85,surface.base+.08,surface.tip-.22);
        const local=onBranch(surface,new T.Vector3(Math.sin(a),height,Math.cos(a)));
        const candidate={...lead,kind:k,colour:c,size:1,position:local.toArray(),companion:true};
        if(separation(candidate,occupied)<(.83*diameter(surface))**2)continue;
        const tip=branchWorld(surface,candidate).project(camera);
        if(Math.abs(tip.x)>.92)continue;
        const gap=Math.min(...projected.map(p=>Math.hypot((p.x-tip.x)*aspect,p.y-tip.y)));
        // Prefer visible gaps in the receiver's view, including the narrow upper boughs.
        const score=gap*(1-.18*Math.abs(tip.x));
        if(score>high){high=score;best=candidate;}
      }
      if(best){batch.push(best);occupied.push(best);projected.push(branchWorld(surface,best).project(camera));}
    }
    let strand;
    edit(s=>{
      for(const o of batch){o.id=nextId(s);s.items.push(o);}
      if(number===3||number===6){
        strand=spiral(surface,number===3?'beads':'tinsel');strand.id=nextId(s);s.strokes.push(strand);
      }
    });
    batch.forEach((o,i)=>drop(o,i*.08));
    if(strand){revealStroke(strand);events.garland?.();}
    return true;
  }
  let previewStrand=null,previewDir=0;
  function cancelWrap(){
    if(previewStrand){removeStroke(previewStrand);previewStrand=null;}
  }
  function previewWrap(surface,dir,fraction){
    if(!previewStrand||dir!==previewDir){
      cancelWrap();previewDir=dir;previewStrand=strokeModel(spiral(surface,'warm',dir));
    }
    ranges(previewStrand,fraction,0);
  }
  function wrap(surface,direction){
    cancelWrap();if(state.items.length+state.strokes.length>=300)return false;
    const strand=spiral(surface,'warm',direction);
    edit(s=>{strand.id=nextId(s);s.strokes.push(strand);});revealStroke(strand);events.lights?.();return true;
  }
  function sprinkle(kind,colour,id){
    const s=surfaces.get(id);
    if(s?.type!=='tree'||family(kind)!=='ornaments')return;
    const view=s.anchor.worldToLocal(camera.getWorldPosition(new T.Vector3()));
    const facing=Math.atan2(view.x,view.z),candidates=[];
    const occupied=state.items.filter(o=>o.parent===s.id&&family(o.kind)==='ornaments')
      .map(o=>branchWorld(s,o));
    const canvasRect=canvas.getBoundingClientRect();
    // Low-discrepancy samples across the near half, dense enough for repeated batches.
    for(let i=0;i<240;i++){
      const a=facing+2.95*((i*.61803398875)%1-.5);
      const y=s.base+(s.tip-s.base)*(.035+.91*(1-Math.sqrt((i+.5)/240)));
      const p=onBranch(s,new T.Vector3(Math.sin(a),y,Math.cos(a)));
      const world=s.anchor.localToWorld(p.clone()),screen=world.clone().project(camera);
      if(Math.abs(screen.x)>1||Math.abs(screen.y)>1)continue;
      const h=hit(canvasRect.left+(screen.x+1)*canvasRect.width/2,canvasRect.top+(1-screen.y)*canvasRect.height/2);
      if(h?.surface!==s||h.point.distanceTo(world)>diameter(s)*.85)continue;
      const data=placement(kind,h,colour);
      const tip=branchWorld(s,data);
      candidates.push({data,world:tip,screen:tip.clone().project(camera),space:Math.min(Infinity,...occupied.map(p=>tip.distanceToSquared(p)))});
    }
    const worldPerNdc=treeHeight(s)/Math.max(.1,
      s.anchor.localToWorld(new T.Vector3(0,s.tip,0)).project(camera).y-
      s.anchor.localToWorld(new T.Vector3()).project(camera).y);
    function screenSpacing(a,b){
      return ((a.x-b.x)**2*camera.aspect**2+(a.y-b.y)**2)*worldPerNdc**2;
    }
    const existing=occupied.map(p=>p.project(camera));
    for(const c of candidates)c.score=Math.min(c.space,...existing.map(p=>screenSpacing(c.screen,p)));
    edit(draft=>{
      const targetCount=Math.min(draft.items.length+12,300-draft.strokes.length);
      while(draft.items.length<targetCount&&candidates.length){
        candidates.sort((a,b)=>b.score-a.score);
        const best=candidates.shift();
        if(best.space<(.8*diameter(s))**2)continue;
        draft.items.push({...best.data,id:nextId(draft)});
        for(const c of candidates){
          c.space=Math.min(c.space,c.world.distanceToSquared(best.world));
          c.score=Math.min(c.score,c.space,screenSpacing(c.screen,best.screen));
        }
      }
    });
  }
  function action(id,what){
    let copy;
    edit(s=>{const o=s.items.find(i=>i.id===id);if(!o)return;
      if(what==='delete')cascade(s,id);
      if(what==='colour')o.colour=(o.colour+1)%12;
      if(what==='size')o.size=(o.size+1)%5;
      if(what==='rotate')o.rotation=(o.rotation+1)%12;
      if(what==='duplicate'&&family(o.kind)!=='toppers'&&s.items.length+s.strokes.length<300){
        const pos=o.position.slice(),surf=surfaces.get(o.parent);
        if(surf?.type==='tree'){const a=.31,x=pos[0],z=pos[2];pos[0]=x*Math.cos(a)+z*Math.sin(a);pos[2]=z*Math.cos(a)-x*Math.sin(a);}
        else pos[0]+=.32;
        if(!clearBranch({...o,position:pos}))return;
        copy={...o,id:nextId(s),position:pos,normal:o.normal.slice()};s.items.push(copy);if(look(id))s.looks["@"+copy.id]=look(id);
      }
    });
    if(copy)events.placed?.(copy);
  }
  let lines=[],currentLine=null,eraseSet=new Set();
  const guides=[];
  function brush(kind,colour,h){
    if(!h||h.surface.type==="secret"){currentLine=null;return;}
    if(kind==='eraser'){
      state.strokes.forEach((s,i)=>{if(s.kind==='powder'&&s.parent===h.surface.id&&s.points.some(p=>h.surface.anchor.localToWorld(v(p)).distanceTo(h.point)<.7)){eraseSet.add(i);if(strokes[i])strokes[i].visible=false;}});return;
    }
    const p=h.surface.anchor.worldToLocal(h.point.clone().addScaledVector(h.normal,.045));
    const q=p.toArray().map(n=>Math.round(n*100)/100);
    if(!currentLine||currentLine.parent!==h.surface.id){
      currentLine={kind,colour,parent:h.surface.id,points:[]};lines.push(currentLine);
      const guide=new T.Line(new T.BufferGeometry(),new T.LineBasicMaterial({color:kind==='powder'?0xffffff:palette[colour]}));
      h.surface.anchor.add(guide);guides.push(guide);
    }
    const line=currentLine;
    const last=line.points.at(-1);if(last&&v(last).distanceTo(p)<.065)return;
    if(line.points.length>1){const a=v(line.points.at(-2)),b=v(last),u=b.clone().sub(a).normalize(),w=p.clone().sub(b).normalize();
      if(u.dot(w)>.988&&a.distanceTo(p)<.65)line.points.pop();}
    line.points.push(q);
    if(['lights','garlands'].includes(family(kind)))music.brush(p.y/(h.surface.tip||4));
    const guide=guides.at(-1);guide.geometry.dispose();
    guide.geometry=new T.BufferGeometry().setFromPoints(line.points.map(v));
  }
  function finishBrush(cancel=false){
    for(const guide of guides){guide.removeFromParent();guide.geometry.dispose();guide.material.dispose();}
    guides.length=0;currentLine=null;
    if(!cancel)edit(s=>{s.strokes=s.strokes.filter((_,i)=>!eraseSet.has(i));
      for(const l of lines){if(s.items.length+s.strokes.length>=300)break;if(l.points.length===1){const p=l.points[0].slice();p[0]+=.04;l.points.push(p);}s.strokes.push({...l,id:nextId(s)});}
    });else strokes.forEach(o=>{if(o)o.visible=true;});
    lines=[];eraseSet.clear();
  }
  function paint(h,colour){
    if(!h?.surface.paint)return;
    edit(s=>{
      // Both faces of a roof (and all boards of a wall) share their finish.
      let previous;
      for(const id of Object.keys(s.paint)){
        if(surfaces.get(id)?.paint===h.surface.paint){previous=s.paint[id];delete s.paint[id];}
      }
      s.paint[h.surface.id]=previous===undefined?colour:(previous+1)%palette.length;
    });
  }
  const transform=new T.Matrix4(),shift=new T.Matrix4(),tint=new T.Color(),drops=new Map();
  const concealed=new Set(),pendingDrops=new Map(),flyingStars=new Set();
  function conceal(item){
    concealed.add(item.id);
    for(const p of pieces.get(item.id)||[]){p.mesh.setMatrixAt(p.i,shift.makeScale(0,0,0));p.mesh.instanceMatrix.needsUpdate=true;}
  }
  function drop(item,delay=0,quiet=false){
    if(delay){conceal(item);pendingDrops.set(item,clock+delay);return;}
    concealed.delete(item.id);drops.set(item.id,clock);
    if(family(item.kind)==='toppers')flyingStars.add(item.id);
    flash(item.id);if(!quiet)events.placed?.(item);
  }
  function hideReplay(items,lines){
    items.forEach(conceal);lines.forEach(s=>{const model=strokeCache.get(s);if(model)model.visible=false;});
  }
  function finishReplay(lines){
    concealed.clear();pendingDrops.clear();flyingStars.clear();drops.clear();ringing.clear();refresh();
    for(const s of lines){const model=strokeCache.get(s);if(model){model.visible=true;reveals.delete(model);ranges(model,1,1);}}
  }
  function flash(id){if(pieces.has(id))ringing.set(id,clock);}
  function toggleLamp(id){
    if(lampsOff.has(id))lampsOff.delete(id);else lampsOff.add(id);
    for(const p of pieces.get(id)||[])if(p.lamp){p.mesh.setColorAt(p.i,tint.setHex(lampsOff.has(id)?0x171927:0xffffff));p.mesh.instanceColor.needsUpdate=true;}
  }
  function update(t,phaseTime=t){
    clock=t;
    for(const [item,at] of pendingDrops)if(t>=at){pendingDrops.delete(item);if(state.items.includes(item))drop(item);}
    for(const [model,start] of reveals){
      const f=clamp((t-start)/(model.userData.light?1.2:1),0,1);
      ranges(model,model.userData.light?1:f,f);if(f===1)reveals.delete(model);
    }
    viewHeight.value=canvas.clientHeight;
    for(const [m,mode,phase] of animated)m.emissiveIntensity=chasing||mode==='chase'?.5+3.8*Math.max(0,Math.cos(phaseTime*8-phase)):mode==='twinkle'?1.3+.97*Math.sin(phaseTime*2.3+phase*2):1.9;
    function pose(id,angle,age,amp){
      if(concealed.has(id))return;
      for(const p of pieces.get(id)||[]){
        transform.makeRotationZ(angle);
        if(drops.has(id)){
          const elapsed=t-drops.get(id);
          if(flyingStars.has(id)){
            const f=Math.max(0,1-elapsed/.75);transform.elements[12]=f*.85;transform.elements[13]=Math.sin(f*Math.PI)*.65-f*.8;
          }else transform.elements[13]=.24*Math.exp(-elapsed*4.8)*Math.cos(elapsed*18);
        }
        if(p.hat)transform.multiply(shift.makeTranslation(0,.45*Math.sin(Math.PI*Math.min(age/.9,1)),0));
        p.mesh.setMatrixAt(p.i,shift.copy(p.base).multiply(transform).multiply(p.local));
        p.mesh.instanceMatrix.needsUpdate=true;
        if(amp!==undefined){
          p.mesh.setColorAt(p.i,tint.setRGB(1+2*amp,1+1.1*amp,1+.42*amp));
          p.mesh.instanceColor.needsUpdate=true;
        }
      }
    }
    for(const id of hanging){
      if(!ringing.has(id))pose(id,.024*Math.sin(phaseTime*1.8+id),0);
    }
    for(const [id,start] of ringing){
      const age=t-start,amp=Math.max(0,1-age/1.25);
      const rest=hanging.has(id)?.024*Math.sin(phaseTime*1.8+id):0;
      pose(id,rest+Math.sin(age*17)*amp*.15,age,amp);
      if(!amp)ringing.delete(id);
    }
    for(const [id,start] of drops)if(t-start>=1.2){drops.delete(id);flyingStars.delete(id);}
  }
  function worldPoint(id){const o=state.items.find(it=>it.id===id);if(!o)return null;
    const center=template(o.kind,o.colour,look(id)).userData.center;
    return (center?.clone()||new T.Vector3()).applyMatrix4(matrix(o));}
  function itemBounds(id){
    const item=state.items.find(o=>o.id===id);
    if(!item||!surfaces.has(item.parent))return null;
    return new T.Box3().setFromObject(template(item.kind,item.colour,look(item.id))).applyMatrix4(matrix(item));
  }
  onChange(refresh);refresh();
  return {clipLights,wrap,previewWrap,cancelWrap,drop,revealStroke,hideReplay,finishReplay,flash,toggleLamp,events,sprinkle,chase(on){chasing=on;},hit,pick,template,valid,place,tapHang,ghost,dropPreview,action,brush,finishBrush,paint,update,worldPoint,itemBounds,refresh};
}
