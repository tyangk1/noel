import * as T from 'three';
import {sizes,baubleDiameter} from './scale.js';
const clamp=T.MathUtils.clamp, V=(...xyz)=>new T.Vector3(...xyz);
// Intersect the orbit ray with padded horizontal slices of the real tree shell.
// A surface focus and a trunk focus therefore have different minimum distances.
function treeClearance(surfaces){
  const profiles=new WeakMap(),origin=V(),scale=V();
  function profile(s){
    if(profiles.has(s))return profiles.get(s);
    const bands=[];
    for(let i=0;i<12;i++){
      const low=s.base+(s.tip-s.base)*i/12,high=low+(s.tip-s.base)/12;
      let radius=0;
      for(let j=0;j<=3;j++)for(let a=0;a<48;a++)
        radius=Math.max(radius,s.radiusAt(low+(high-low)*j/3,a*Math.PI/24));
      bands.push({low,high,radius});
    }
    profiles.set(s,bands);return bands;
  }
  return (point,direction,distance)=>{
    let safe=Math.max(.45,distance);
    for(const s of surfaces.values()){
      if(s.type!=='tree')continue;
      let visible=true;for(let p=s.anchor;p;p=p.parent)if(!p.visible){visible=false;break;}
      if(!visible)continue;
      s.anchor.getWorldPosition(origin);s.anchor.getWorldScale(scale);
      const dx=point.x-origin.x,dz=point.z-origin.z;
      const pad=2.5*baubleDiameter(s.tip*scale.y,s.id==='indoor-fir');
      const limit=s.radius*scale.x+pad;
      if(Math.hypot(dx,dz)>limit+pad||point.y<origin.y-pad||point.y>origin.y+s.tip*scale.y+pad)continue;
      const horizontal=direction.x**2+direction.z**2,along=dx*direction.x+dz*direction.z;
      for(const {low,high,radius} of profile(s)){
        const r=radius*scale.x+pad;
        const disc=along**2-horizontal*(dx**2+dz**2-r*r);
        if(disc<0)continue;
        const enter=Math.max((-along-Math.sqrt(disc))/horizontal,(origin.y+low*scale.y-pad-point.y)/direction.y);
        const exit=Math.min((-along+Math.sqrt(disc))/horizontal,(origin.y+high*scale.y+pad-point.y)/direction.y);
        if(exit>=Math.max(0,enter)&&enter<safe+pad)safe=Math.max(safe,exit+.015);
      }
    }
    return safe;
  };
}
export function navigation(camera,surfaces){
  const clearance=treeClearance(surfaces),direction=V();
  const orbitRay=(a,p)=>direction.set(Math.cos(p)*Math.sin(a),Math.sin(p),Math.cos(p)*Math.cos(a));

  const overview=V(0,sizes.hero*.28,-.4), target=overview.clone(),focus=target.clone();
  let yaw=.12,angle=yaw,pitch=.19,tilt=pitch,dist=100,range=100,mode='globe',flight=null;
  let overviewDist,globeDist,initialized=false;
  function resize(aspect){
    camera.aspect=aspect;camera.fov=43;camera.updateProjectionMatrix();
    const fit=Math.tan(T.MathUtils.degToRad(camera.fov/2))*Math.min(aspect,1);
    const old=overviewDist;overviewDist=Math.max(13.8/aspect,10.9)/Math.tan(camera.fov*Math.PI/360);globeDist=16.55/Math.sin(Math.atan(fit));
    if(!initialized||mode==='globe'){dist=range=globeDist;focus.set(0,7.3,0);target.copy(focus);initialized=true;}
    else if(old&&range>old*.7){range*=overviewDist/old;dist=range;}
  }
  function fly(point,d,a,p,duration,finish){
    p=clamp(p,.075,1.46);d=clearance(point,orbitRay(a,p),d);
    flight={from:focus.clone(),to:point.clone(),d0:dist,d1:d,a0:angle,a1:angle+Math.atan2(Math.sin(a-angle),Math.cos(a-angle)),p0:tilt,p1:p,age:0,duration,finish};
    target.copy(point);range=d;yaw=flight.a1;pitch=p;
  }
  function home(instant=false){mode='world';fly(overview,overviewDist,.055,.425,instant?.001:1.05);}
  function enter(skip=false,close=false){
    if(close){
      const s=surfaces.get('square-fir'),point=s.anchor.getWorldPosition(V()),scale=s.anchor.getWorldScale(V());
      const height=s.tip*scale.y;
      point.y+=height*.55;
      const d=Math.max(height*.71,s.radius*scale.x*1.025/camera.aspect)/Math.tan(camera.fov*Math.PI/360);
      mode='entering';fly(point,d,.40,.11,skip?.001:1.7,()=>{mode='world';});return;
    }
    if(mode==='entering'||skip){home(true);return;}
    mode='entering';fly(V(0,4.1,1.3),8,.12,.24,1.24,()=>{mode='entering';fly(overview,overviewDist,.055,.425,1.24,()=>{mode='world';});});
  }
  function interrupt(){
    if(flight){flight=null;target.copy(focus);range=dist;yaw=angle;pitch=tilt;}
    mode='world';
  }
  function orbit(dx,dy){interrupt();yaw-=dx*.008;pitch=clamp(pitch+dy*.006,.075,1.46);}
  function pan(dx,dy,height){
    interrupt();const unit=2*dist*Math.tan(camera.fov*Math.PI/360)/height;
    target.x+=unit*(-Math.cos(yaw)*dx-Math.sin(yaw)*dy);target.z+=unit*(Math.sin(yaw)*dx-Math.cos(yaw)*dy);
    const r=Math.hypot(target.x,target.z);if(r>13.25){target.x*=13.25/r;target.z*=13.25/r;}
  }
  function zoom(factor,pivot){
    interrupt();factor=clamp(factor,.4,2.5);range=clamp(range*factor,.45,globeDist*1.12);
    if(pivot&&factor<1){
      target.lerp(pivot,1-factor);
      const radius=Math.hypot(target.x,target.z);
      if(radius>13.25){target.x*=13.25/radius;target.z*=13.25/radius;}
    }
    range=clearance(target,orbitRay(yaw,pitch),range);
    if(range>overviewDist){const f=clamp((range-overviewDist)/(globeDist*1.08-overviewDist),0,1);target.lerp(V(0,7.3,0),f);pitch=T.MathUtils.lerp(pitch,.19,f);}
  }
  function focusOn(point,d=3.0,opts={}){
    mode='world';fly(point,d,opts.yaw??yaw,opts.pitch??.32,opts.duration??.82);
  }
  function update(dt){
    if(flight){
      const f=flight;f.age+=dt;const k=clamp(f.age/f.duration,0,1),e=k*k*(3-2*k);
      focus.lerpVectors(f.from,f.to,e);dist=Math.exp(T.MathUtils.lerp(Math.log(f.d0),Math.log(f.d1),e));
      angle=T.MathUtils.lerp(f.a0,f.a1,e);tilt=T.MathUtils.lerp(f.p0,f.p1,e);
      if(k===1){flight=null;f.finish?.();}
    }else{const k=1-Math.exp(-dt*14);focus.lerp(target,k);dist=T.MathUtils.lerp(dist,range,k);angle=T.MathUtils.lerp(angle,yaw,k);tilt=T.MathUtils.lerp(tilt,pitch,k);}
    const ray=orbitRay(angle,tilt);
    camera.position.copy(focus).addScaledVector(ray,dist);
    if(mode==='world'&&dist<22){
      const center=V(0,6.2,0),offset=camera.position.clone().sub(center),r=offset.length();
      if(r>15.25){const blend=1-T.MathUtils.smoothstep(dist,12,22);camera.position.lerp(center.add(offset.multiplyScalar(15.25/r)),blend);}
    }
    if(mode==='world'){
      ray.copy(camera.position).sub(focus);
      const actual=ray.length();ray.normalize();
      if(ray.y>.001)camera.position.copy(focus).addScaledVector(ray,clearance(focus,ray,actual));
    }
    camera.position.y=Math.max(.20,camera.position.y);
    camera.lookAt(focus);camera.updateMatrixWorld();
  }
  return {pullBack(duration=5){focusOn(V(0,7.3,0),globeDist,{yaw:.12,pitch:.19,duration});},resize,home,enter,orbit,pan,zoom,focusOn,update,focus,get flying(){return !!flight;},get mode(){return mode;},get distance(){return dist;},
    get destination(){return target;},get targetDistance(){return range;},get overview(){return overviewDist;},get glass(){return mode==='globe'?1:T.MathUtils.smoothstep(dist,overviewDist*1.015,globeDist*.998);}};
}
