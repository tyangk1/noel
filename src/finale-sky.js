import * as T from 'three';
import {texture,group,cord,box,batch,rng,matte} from './craft.js';
import {toy,brass,berry,cream,bead} from './toys.js';

import {lettering} from './celebration.js';
import {recipient} from './state.js';
export function celebrationSky(scene,starMap){
  const titleMap=texture(1536,320,(c,w,h)=>lettering(c,w/2,h*.45,w*.94));
  const dedication=recipient?document.createElement('span'):null,screen=new T.Vector3();
  if(dedication){dedication.className='dedication';dedication.hidden=true;dedication.textContent='Gửi '+recipient+' 🎄';document.querySelector('main').append(dedication);}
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
  function update(t,camera){
    if(dedication){
      dedication.hidden=progress<.92;
      if(!dedication.hidden){
        screen.set(.1,-10.2,-.7).project(camera);
        dedication.style.left=(50+screen.x*50)+'%';dedication.style.top=(50-screen.y*50)+'%';
      }
    }
    if(progress<0)return;
    for(let i=0;i<seeds.length;i++){const [u,v,w]=seeds[i],k=progress>=1?u:Math.max(0,progress-u*.26);
      sparks[i*3]=-11.4+k*22.8;sparks[i*3+1]=(progress>=1?10.6:11.7+2.84*Math.exp(-((k-.23)**2)/.034))+Math.sin(k*6.28)*(progress>=1?.35:1.1)+(v-.5)*(progress>=1?3:1.1)+.12*Math.sin(t*1.3+i);sparks[i*3+2]=-1+w*.7;}
    geo.attributes.position.needsUpdate=true;dust.material.opacity=.71+.21*Math.sin(t*2.8);
  }
  return {reveal,update,banner,get progress(){return progress;}};
}
