import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const tau = Math.PI * 2;
export const V = (x, y, z) => new T.Vector3(x, y, z);
export function rng(seed) {
  return () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
}
export function group(parent, x = 0, y = 0, z = 0) {
  const g = new T.Group();
  g.position.set(x, y, z);
  parent?.add(g);
  return g;
}
export function texture(width, height, paint, repeat = false) {
  const c = document.createElement('canvas');
  c.width = width; c.height = height;
  paint(c.getContext('2d',{willReadFrequently:true}), width, height);
  const map = new T.CanvasTexture(c);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  if (repeat) map.wrapS = map.wrapT = T.RepeatWrapping;
  return map;
}
export const matte = (color, extra = {}) => new T.MeshStandardMaterial({ color, roughness: .72, ...extra });
export const gold = new T.MeshStandardMaterial({ color: 0xecc471, metalness: .78, roughness: .29 });
let fibers, timber;
export function felt(color) {
  if (!fibers) {
    fibers = texture(128, 128, (c,w,h) => {
      const r = rng(42), pixels = c.createImageData(w,h);
      for (let i=0;i<pixels.data.length;i+=4) {
        const v=80+r()*112;
        pixels.data.set([v,v,v,255],i);
      }
      c.putImageData(pixels,0,0);
    }, true);
    fibers.colorSpace = T.NoColorSpace;
    fibers.repeat.set(3,3);
  }
  return new T.MeshPhysicalMaterial({ color, roughness: .92, sheen: .7, sheenRoughness: .9,
    sheenColor: new T.Color(color).lerp(new T.Color(0xffe6ce),.28), bumpMap: fibers, bumpScale: .003 });
}
export function wood(color = 0xffffff) {
  if (!timber) timber = texture(768, 192, (c,w,h) => {
    const r=rng(81), data=c.createImageData(w,h);
    for (let y=0;y<h;y++) for (let x=0;x<w;x++) {
      const u=x*tau/w, v=y*tau/h;
      const curl=v+.06*Math.cos(u+2*v)+.034*Math.sin(3*u-v);
      const vein=Math.sin(curl*18+2*Math.sin(u+v)+.8*Math.cos(2*u-v));
      const n=5*vein+5*Math.sin(3*v+Math.cos(u))+2.5*Math.cos(55*curl+2*Math.sin(u))+(r()-.5)*12;
      data.data.set([164+n,112+n*.8,77+n*.6,255],(y*w+x)*4);
    }
    c.putImageData(data,0,0);
  },true);
  return matte(color,{ map: timber, bumpMap: timber, bumpScale: .009, roughness: .5 });
}
export function mesh(parent, geometry, material, x=0,y=0,z=0) {
  const m = new T.Mesh(geometry,material);
  m.castShadow = m.receiveShadow = true;
  m.position.set(x,y,z); parent.add(m);
  return m;
}
const ball = new T.SphereGeometry(1,28,18);
export function oval(p,m,x,y,z,a,b=a,d=a) {
  const o=mesh(p,ball,m,x,y,z); o.scale.set(a,b,d); return o;
}
export function box(p,m,x,y,z,w,h,d,r=0) {
  return mesh(p,r ? new RoundedBoxGeometry(w,h,d,2,r) : new T.BoxGeometry(w,h,d),m,x,y,z);
}
export function cyl(p,m,x,y,z,top,bottom,h,n=40) {
  return mesh(p,new T.CylinderGeometry(top,bottom,h,n),m,x,y,z);
}
export function lathe(p,m,profile,x=0,y=0,z=0) {
  return mesh(p,new T.LatheGeometry(profile.map(([r,h])=>new T.Vector2(r,h)),56),m,x,y,z);
}
export function cord(p,m,points,r=.015,segments=25,sides=8) {
  const curve = new T.CatmullRomCurve3(points.map(v=>V(...v)));
  return mesh(p,new T.TubeGeometry(curve,segments,r,sides,false),m);
}
export function ring(p,m,x,y,z,r,tube=.015) {
  return mesh(p,new T.TorusGeometry(r,tube,8,48),m,x,y,z);
}
export function instances(p,geometry,material,items) {
  const obj=new T.InstancedMesh(geometry,material,items.length);
  const d=new T.Object3D();
  items.forEach(({pos,scale,rot,color},i)=>{
    d.position.set(...pos); d.scale.set(...(scale || [1,1,1])); d.rotation.set(...(rot || [0,0,0]));
    d.updateMatrix(); obj.setMatrixAt(i,d.matrix);
    if (color !== undefined) obj.setColorAt(i,new T.Color(color));
  });
  obj.castShadow=obj.receiveShadow=true; p.add(obj);
  return obj;
}
// Batch fixed meshes in the coordinate system of their animated parent.
export function batch(p) {
  p.updateWorldMatrix(true,true);
  const inverse=p.matrixWorld.clone().invert(), buckets=new Map();
  p.traverse(o=>{
    if (!o.visible || !o.isMesh || o.isInstancedMesh || Array.isArray(o.material) || o.material.transparent) return;
    const key=o.material.uuid+o.castShadow+o.receiveShadow+Object.keys(o.geometry.attributes).sort().join(',');
    if (!buckets.has(key)) buckets.set(key,[]);
    buckets.get(key).push(o);
  });
  for (const objects of buckets.values()) {
    if (objects.length<2) continue;
    const geos=objects.map(o=>{
      const g=o.geometry.clone();
      if(!g.index){const count=g.attributes.position.count,idx=count>65535?new Uint32Array(count):new Uint16Array(count);
        for(let i=0;i<count;i++)idx[i]=i;g.setIndex(new T.BufferAttribute(idx,1));}
      return g.applyMatrix4(new T.Matrix4().multiplyMatrices(inverse,o.matrixWorld));
    });
    const merged=mergeGeometries(geos);
    if (!merged) continue;
    const o=mesh(p,merged,objects[0].material);
    o.castShadow=objects[0].castShadow; o.receiveShadow=objects[0].receiveShadow;
    objects.forEach(o=>o.removeFromParent()); geos.forEach(g=>g.dispose());
  }
}
let softShadow;
export function contact(p,x,y,z,w,d,opacity=.38) {
  softShadow ||= texture(128,128,(c)=>{
    const g=c.createRadialGradient(64,64,1,64,64,64);
    g.addColorStop(0,'rgba(45,20,21,1)'); g.addColorStop(.5,'rgba(45,20,21,.6)'); g.addColorStop(1,'rgba(45,20,21,0)');
    c.fillStyle=g;c.fillRect(0,0,128,128);
  });
  const o=mesh(p,new T.PlaneGeometry(w,d),new T.MeshBasicMaterial({map:softShadow,transparent:true,opacity,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1}),x,y,z);
  o.rotation.x=-Math.PI/2; o.castShadow=false; o.receiveShadow=false; return o;
}
