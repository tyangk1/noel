import * as T from 'three';
import {texture,group,cord,box,batch,rng,matte} from './craft.js';
import {toy,brass,berry,cream,bead} from './toys.js';

export const greeting='Merry Christmas!';
export function lettering(c,x,y,width){
  c.save();c.translate(x,y);
  c.font='italic 96px "Snell Roundhand", "Segoe Script", "Apple Chancery", "URW Chancery L", Georgia, serif';
  const scale=width/(c.measureText(greeting).width+32);c.scale(scale,scale);
  c.textAlign='center';c.textBaseline='middle';
  const gold=c.createLinearGradient(0,-52,0,49);gold.addColorStop(0,'#fff6cb');gold.addColorStop(.55,'#ffe8a5');gold.addColorStop(1,'#dc9b47');
  c.shadowBlur=7;c.shadowColor='#cc914c';c.fillStyle=gold;c.fillText(greeting,0,0);
  const span=width/scale/2;c.shadowBlur=0;c.strokeStyle='#edc986';c.lineWidth=1.6;
  for(const side of [-1,1]){c.save();c.scale(side,1);c.beginPath();c.moveTo(10,60);c.bezierCurveTo(60,73,span*.52,35,span*.76,55);c.bezierCurveTo(span*.94,73,span*.78,76,span*.74,64);c.stroke();c.restore();}
  c.fillStyle='#ffe2a3';c.beginPath();c.moveTo(0,52);c.lineTo(3,59);c.lineTo(0,66);c.lineTo(-3,59);c.fill();c.restore();
}
export function celebrationSky(scene,starMap){
  const titleMap=texture(1536,320,(c,w,h)=>lettering(c,w/2,h*.45,w*.94));
  const material=new T.MeshBasicMaterial({map:titleMap,transparent:true,depthWrite:false,toneMapped:false,side:T.DoubleSide});
  const banner=new T.Mesh(new T.PlaneGeometry(22,22*320/1536),material);banner.position.set(.1,11.3,-.7);scene.add(banner);
  const sleigh=group(scene);sleigh.rotation.y=Math.PI*.5;
  for(const [z,x] of [[1.05,.08],[2.65,-.08]]){const deer=toy('deer');deer.position.set(x,.38,z);deer.rotation.x=-.16;sleigh.add(deer);}
  const sled=toy('sled');sled.scale.set(1.3,1.2,1.65);sled.position.z=-.7;sleigh.add(sled);
  box(sleigh,berry,0,.57,-.89,.91,.55,1.15,.13);box(sleigh,brass,0,.86,-.97,.95,.06,1.18,.022);
  bead(sleigh,cream,0,.97,-1.07,.30);bead(sleigh,berry,0,1.18,-1.08,.24,.27,.24);
  for(const x of [-.3,.3])cord(sleigh,brass,[[x,.86,-.42],[x,.58,.34],[x,.98,1.35],[x,.95,2.98]],.027,24);
  batch(sleigh);
  const random=rng(925),sparks=new Float32Array(110*3),geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(sparks,3));
  const dust=new T.Points(geo,new T.PointsMaterial({map:starMap,color:0xffdf94,size:.18,transparent:true,depthWrite:false,toneMapped:false}));scene.add(dust);
  const seeds=Array.from({length:110},()=>[random(),random(),random()]);dust.frustumCulled=false;
  let progress=-1;
  function reveal(f){progress=f;banner.visible=f>0;sleigh.visible=f>=0&&f<1;dust.visible=f>=0;
    const k=Math.max(.0001,Math.min(1,f));const letters=Math.min(1,k*1.12);titleMap.repeat.x=letters;banner.scale.x=letters;banner.position.x=.1-11*(1-letters);
    sleigh.position.set(-11.7+23.4*k,11.85+2.84*Math.exp(-((k-.23)**2)/.034)+.48*Math.sin(k*Math.PI*2),-1.4);
    sleigh.rotation.z=.12*Math.cos(k*Math.PI*2);
  }
  reveal(-1);
  function update(t){if(progress<0)return;
    for(let i=0;i<seeds.length;i++){const [u,v,w]=seeds[i],k=progress>=1?u:Math.max(0,progress-u*.26);
      sparks[i*3]=-11.4+k*22.8;sparks[i*3+1]=(progress>=1?10.6:11.7+2.84*Math.exp(-((k-.23)**2)/.034))+Math.sin(k*6.28)*(progress>=1?.35:1.1)+(v-.5)*(progress>=1?3:1.1)+.12*Math.sin(t*1.3+i);sparks[i*3+2]=-1+w*.7;}
    geo.attributes.position.needsUpdate=true;dust.material.opacity=.71+.21*Math.sin(t*2.8);
  }
  return {reveal,update,banner};
}
// A moving ribbon of warm points follows the outline of the sounding fir.
export function treeLights(scene,starMap){
  const n=144;
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(new Float32Array(3*n),3));
  const mat=new T.ShaderMaterial({uniforms:{t:{value:0},pixels:{value:1},map:{value:starMap}},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`uniform float t;uniform float pixels;varying float fire;void main(){vec4 p=modelViewMatrix*vec4(position,1.);
    fire=.13+.87*pow(.5+.5*cos(position.y*7.-t*6.),3.);gl_PointSize=clamp(pixels*.25/-p.z,3.,27.)*(.48+fire);gl_Position=projectionMatrix*p;}`,
    fragmentShader:`uniform sampler2D map;varying float fire;void main(){float a=texture2D(map,gl_PointCoord).a;gl_FragColor=vec4(1.,.71+.25*fire,.30+.30*fire,a*fire);}`});
  const beads=new T.Points(geo,mat);beads.visible=false;scene.add(beads);
  beads.onBeforeRender=r=>{mat.uniforms.pixels.value=r.getCurrentViewport(new T.Vector4()).w;};
  return {start(surface){
      if(!surface)return;
      surface.anchor.add(beads);
      const attr=geo.attributes.position;
      for(let i=0;i<n;i++){
        const f=i/(n-1),a=f*Math.PI*10,y=T.MathUtils.lerp(surface.base,surface.tip,f);
        const r=surface.radiusAt(y,a)*1.015;
        attr.setXYZ(i,r*Math.sin(a),y,r*Math.cos(a));
      }
      attr.needsUpdate=true;geo.computeBoundingSphere();beads.visible=true;
    },
    update(t,on){mat.uniforms.t.value=t;if(!on)beads.visible=false;}};
}
export function celebrationEffects(world,starMap){
  const random=rng(660),dummy=new T.Object3D(),particleCount=96;
  const particles=new T.InstancedMesh(new T.OctahedronGeometry(1),new T.MeshBasicMaterial({color:0xffffff,toneMapped:false}),particleCount);
  const seeds=Array.from({length:particleCount},(_,i)=>{particles.setColorAt(i,new T.Color([0xffce66,0xe85d63,0x9ad9c5,0xfff3cc][i%4]));return [random()*6.28,.3+random()*2.4,2+random()*5,.028+random()*.046];});
  world.add(particles);particles.frustumCulled=false;particles.visible=false;
  const start=new T.Vector3();let age=10,embers=false;
  const pulse=new T.Sprite(new T.SpriteMaterial({map:starMap,color:0xffdb8a,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));
  world.add(pulse);pulse.visible=false;let pulseAge=1;const from=new T.Vector3(),to=new T.Vector3();
  return {burst(p,fire=false){start.copy(p);age=0;embers=fire;particles.visible=true;
    seeds.forEach((_,i)=>particles.setColorAt(i,new T.Color((fire?[0xffd76d,0xff9554]:[0xffce66,0xe85d63,0x9ad9c5,0xfff3cc])[i%(fire?2:4)])));particles.instanceColor.needsUpdate=true;},
    pulse(p){if(!p)return;from.copy(p);if(pulse.visible)from.copy(pulse.position);else from.y-=.6;to.copy(p);pulseAge=0;pulse.visible=true;},
    update(dt){pulseAge+=dt;if(pulseAge<.55){pulse.position.lerpVectors(from,to,Math.min(1,pulseAge/.22));pulse.position.z+=.13;pulse.scale.setScalar(.48+.48*Math.sin(Math.min(1,pulseAge/.55)*Math.PI));pulse.material.opacity=1-pulseAge/.55;}else pulse.visible=false;
      if(!particles.visible)return;age+=dt;if(age>2.4){particles.visible=false;return;}
      seeds.forEach(([a,r,v,s],i)=>{dummy.position.copy(start);dummy.position.x+=Math.cos(a)*r*age;dummy.position.z+=Math.sin(a)*r*age;dummy.position.y+=Math.max(-.18,v*age-2.5*age*age);
        if(embers)dummy.position.sub(start).multiplyScalar(.25).add(start);
        dummy.scale.setScalar((embers?.28:1)*s*Math.min(1,(2.4-age)*2));dummy.rotation.set(age*v,i,age*r);dummy.updateMatrix();particles.setMatrixAt(i,dummy.matrix);});particles.instanceMatrix.needsUpdate=true;}
  };
}
