import * as T from 'three';
import {group,mesh,matte,rng,tau,texture} from './craft.js';
const random=rng(12024);
export function makeGlobe(scene){
  const radius=15.7, cy=6.2;
  const uniform={strength:{value:1}};
  const glass=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:uniform,
    vertexShader:`varying vec3 N;varying vec3 P;void main(){vec4 w=modelMatrix*vec4(position,1.);P=w.xyz;N=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*w;}`,
    fragmentShader:`varying vec3 N;varying vec3 P;uniform float strength;
    float glossSpot(vec3 n,vec3 a,float sx,float sy){vec3 v=normalize(a);vec3 right=normalize(cross(vec3(0,1,0),v));vec3 up=cross(v,right);vec2 d=vec2(dot(n,right)*sx,dot(n,up)*sy);return pow(max(0.,1.-dot(d,d)),2.)*step(.65,dot(n,v));}
    void main(){vec3 n=normalize(N),v=normalize(cameraPosition-P);float rim=pow(1.-max(0.,dot(n,v)),3.8);
    float glint=glossSpot(n,vec3(-.63,.61,.49),12.,2.9)+.55*glossSpot(n,vec3(-.72,.53,.43),35.,4.5)+.54*glossSpot(n,vec3(.75,.29,.36),18.,3.5);
    vec3 col=mix(vec3(.32,.58,.73),vec3(1.,.93,.76),glint);gl_FragColor=vec4(col,(.018+.48*rim+.75*glint)*strength);}`});
  const shell=mesh(scene,new T.SphereGeometry(radius,112,72,0,tau,0,Math.acos((-.77-cy)/radius)),glass,0,cy,0);
  shell.renderOrder=10;shell.castShadow=shell.receiveShadow=false;
  const sky=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:{night:{value:1},viewport:{value:1},resX:{value:1}},
    vertexShader:`varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec3 dir; uniform float night;uniform float viewport;uniform float resX;void main(){vec3 d=normalize(dir);
    float b=exp(-pow((d.y+.12)*2.7,2.));float mist=b*(.55+.23*sin(d.x*4.+d.z*2.));
    vec3 n=mix(vec3(.003,.008,.022),vec3(.048,.094,.13),mist);float skyHeight=clamp(.08+.90*gl_FragCoord.y/viewport+d.y*.07,0.,1.);
    vec3 day=mix(vec3(.53,.79,.98),vec3(.009,.19,.56),skyHeight);
    float sunDist=length(vec2((gl_FragCoord.x/resX-.29)*resX/viewport,gl_FragCoord.y/viewport-.74));
    day+=vec3(1.,.60,.19)*(.51*exp(-sunDist*17.)+1.7*(1.-smoothstep(.020,.023,sunDist)));
    gl_FragColor=vec4(mix(day,n,night),1.);}`});
  const dome=mesh(scene,new T.SphereGeometry(240,48,32),sky);dome.castShadow=dome.receiveShadow=false;dome.renderOrder=-10;
  dome.onBeforeRender=renderer=>{const size=renderer.getCurrentViewport(new T.Vector4());sky.uniforms.viewport.value=size.w;sky.uniforms.resX.value=size.z;};
  const starMap=texture(64,64,(c)=>{
    const grad=c.createRadialGradient(32,32,0,32,32,31);grad.addColorStop(0,'#ffffff');grad.addColorStop(.15,'#ffffee');grad.addColorStop(.48,'rgba(255,245,206,.18)');grad.addColorStop(1,'transparent');
    c.fillStyle=grad;c.fillRect(0,0,64,64);c.fillStyle='rgba(255,243,213,.9)';c.beginPath();c.moveTo(32,3);c.quadraticCurveTo(34,29,50,32);c.quadraticCurveTo(34,34,32,61);c.quadraticCurveTo(30,34,14,32);c.quadraticCurveTo(30,30,32,3);c.fill();
  });
  const coords=[];for(let i=0;i<1400;i++){const y=random()*1.62-.61,a=random()*tau,r=Math.sqrt(Math.max(0,1-y*y));coords.push(175*r*Math.cos(a),175*y,175*r*Math.sin(a));}
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(coords,3));
  const stars=new T.Points(geo,new T.PointsMaterial({map:starMap,size:1.20,color:0xffeaca,transparent:true,opacity:.84,depthWrite:false}));scene.add(stars);
  const heavens=group(scene);
  const crescent=new T.Shape();crescent.moveTo(.55,1.08);crescent.bezierCurveTo(-1.17,1.23,-1.48,-.94,-.09,-1.20);
  crescent.bezierCurveTo(.60,-1.37,1.01,-.93,1.13,-.55);crescent.bezierCurveTo(-.10,-.91,-.57,.49,.55,1.08);
  const moon=mesh(heavens,new T.ExtrudeGeometry(crescent,{depth:.16,bevelSize:.055,bevelThickness:.05,bevelSegments:3}),matte(0xffe3a3,{emissive:0xffcb73,emissiveIntensity:.85}),-6.65,15.15,-4.4);
  moon.rotation.z=-.14;moon.castShadow=false;
  const moonMap=texture(96,96,c=>{const g=c.createRadialGradient(48,48,0,48,48,48);g.addColorStop(0,'rgba(255,226,175,.42)');g.addColorStop(.3,'rgba(255,212,142,.20)');g.addColorStop(1,'rgba(255,200,115,0)');c.fillStyle=g;c.fillRect(0,0,96,96);});
  const halo=new T.Sprite(new T.SpriteMaterial({map:moonMap,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));halo.position.copy(moon.position);halo.scale.set(6.5,6.5,1);heavens.add(halo);
  const sparkMat=new T.SpriteMaterial({map:starMap,color:0xffedca,transparent:true,depthWrite:false});
  for(let i=0;i<42;i++){const a=random()*tau,r=3+random()*9,y=3+random()*11;if(r*r+(y-cy)**2>radius**2-5)continue;
    const sp=new T.Sprite(sparkMat);sp.position.set(Math.cos(a)*r,y,Math.sin(a)*r);const s=.17+random()*.37;sp.scale.set(s,s,1);heavens.add(sp);}
  const frostCoords=[];for(let i=0;i<220;i++){const a=random()*tau,r=3+random()*10.3;frostCoords.push(r*Math.sin(a),.30+random()*.025,r*Math.cos(a));}
  const frostGeo=new T.BufferGeometry();frostGeo.setAttribute('position',new T.Float32BufferAttribute(frostCoords,3));
  const frost=new T.Points(frostGeo,new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{phase:{value:0},pixels:{value:1}},
    vertexShader:`uniform float phase;uniform float pixels;varying float shine;void main(){vec4 p=modelViewMatrix*vec4(position,1.);shine=pow(max(0.,sin(phase+position.x*7.+position.z*11.)),14.);gl_PointSize=clamp(2.+pixels*.23/-p.z,3.,12.)*shine;gl_Position=projectionMatrix*p;}`,
    fragmentShader:`varying float shine;void main(){vec2 p=abs(gl_PointCoord-.5)*2.;float f=max(0.,1.-(p.x+p.y+8.*p.x*p.y));gl_FragColor=vec4(1.,.97,.80,f*shine);}`}));
  scene.add(frost);frost.onBeforeRender=r=>{frost.material.uniforms.pixels.value=r.getCurrentViewport(new T.Vector4()).w;};
  const flakes=[],count=310;for(let i=0;i<count;i++){const a=random()*tau,r=Math.sqrt(random())*13.0;flakes.push([r,a,random(),.15+random()*.31]);}
  const positions=new Float32Array(count*3),iceGeo=new T.BufferGeometry();iceGeo.setAttribute('position',new T.BufferAttribute(positions,3));
  const ice=new T.Points(iceGeo,new T.PointsMaterial({color:0xf5f6fa,size:.067,map:starMap,transparent:true,opacity:.83,depthWrite:false}));
  ice.frustumCulled=false;scene.add(ice);
  const table=mesh(scene,new T.CircleGeometry(42,96),new T.ShaderMaterial({transparent:true,depthWrite:false,vertexShader:`varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:`varying vec2 p;void main(){float r=length(p);gl_FragColor=vec4(vec3(.018,.029,.033),.83*(1.-smoothstep(14.,40.,r)));}`}),0,-3.52,0);
  table.rotation.x=-Math.PI/2;table.castShadow=false;
  // Custom materials also pass through the output transform on the direct, low-quality path.
  for(const material of [glass,sky,table.material]){
    material.fragmentShader=material.fragmentShader.trimEnd().slice(0,-1)+'\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}';
  }  let spin=0,fall=0,storm=0;
  return {starMap,warmth(value){moon.material.emissiveIntensity=.85+value*.8;halo.material.opacity=.6+.4*value;iceGeo.setDrawRange(0,Math.round(165+145*value));},
    storm(){storm=1;},night(on){frost.visible=!on;sky.uniforms.night.value=+on;stars.visible=heavens.visible=on;},
    update(dt,t,glassAmount,camera,clipTime){
      frost.material.uniforms.phase.value=t*2.9;uniform.strength.value=glassAmount;shell.visible=glassAmount>.004;table.visible=glassAmount>.01;
      dome.position.copy(camera.position);stars.position.copy(camera.position);
      if(clipTime===undefined){
        storm=Math.max(0,storm-dt*.19);spin+=dt*(.014+storm*.8);fall+=dt*(.023+storm*.12);
      }
      const snowAngle=clipTime===undefined?spin:clipTime*.018,snowFall=clipTime===undefined?fall:clipTime*.039;
      flakes.forEach(([r,a,y,s],i)=>{const angle=a+snowAngle*(.6+s);positions[i*3]=Math.cos(angle)*r+.18*Math.sin(t*.57+i);positions[i*3+2]=Math.sin(angle)*r;
        positions[i*3+1]=.25+((y-snowFall*s*2)%1+1)%1*(cy+Math.sqrt(radius**2-r*r)-.6);});
      iceGeo.attributes.position.needsUpdate=true;
    }};
}
