import * as T from 'three';
import {getPlacedTreeItems,onChange,state,viewing} from './state.js';
import {family} from './catalog.js';
import {pitch} from './music.js';

// One instanced draw for overlapping bursts, one point cloud for the fairy lights.
export function hangFeedback(app){
  const {editor,music,globe,village,scene}=app;
  const surface=village.surfaces.get('square-fir'),root=surface.anchor;
  const lights=new T.BufferGeometry(),coords=[];
  const lamps=64;
  for(let i=0;i<lamps;i++){
    const f=(i+.5)/lamps,a=f*Math.PI*12+.12*Math.sin(i*3.1);
    const y=T.MathUtils.lerp(surface.base,surface.tip*.97,f),r=surface.radiusAt(y,a)+.012;
    coords.push(r*Math.sin(a),y,r*Math.cos(a));
  }
  lights.setAttribute('position',new T.Float32BufferAttribute(coords,3));
  const fairy=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    uniforms:{power:{value:0},warm:{value:0},wave:{value:-2},time:{value:0},pixels:{value:844},spark:{value:globe.starMap}},
    vertexShader:`uniform float power,warm,wave,time,pixels; varying float glow;
      void main(){vec4 p=modelViewMatrix*vec4(position,1.);
      float crest=max(0.,1.-abs((position.y-.65)/3.07-wave)*5.);
      glow=power*(.31+.62*warm)*(.78+.22*sin(time*1.7+position.y*19.))+crest;
      gl_PointSize=clamp(pixels*(.10+.16*glow)/-p.z,2.,30.);
      gl_Position=projectionMatrix*p;}`,
    fragmentShader:`uniform sampler2D spark; varying float glow;
      void main(){gl_FragColor=vec4(1.,.77,.39,texture2D(spark,gl_PointCoord).a*glow);}`});
  const strand=new T.Points(lights,fairy);root.add(strand);
  const viewport=new T.Vector4();
  strand.onBeforeRender=r=>{fairy.uniforms.pixels.value=r.getCurrentViewport(viewport).w;};
  let waveAge=2,glow=0,value=0,lit=false,replayCount=viewing?0:null;
  function lightUp(){lit=true;glow=0;waveAge=0;music.lights();}
  function relight(){app.treeLight(value,glow);fairy.uniforms.warm.value=value;globe.warmth(value);}

  function warm(){
    const n=replayCount??getPlacedTreeItems(surface.id).filter(o=>family(o.kind)==='ornaments').length;
    value=1-Math.exp(-n/10);
    if(replayCount==null){
      lit=state.strokes.some(s=>s.parent===surface.id&&family(s.kind)==='lights');
      glow=lit?1:0;
    }
    relight();
  }
  warm();onChange(warm);

  const slots=Array.from({length:64},()=>({life:0,p:new T.Vector3(),v:new T.Vector3(),size:0}));
  const dust=new T.InstancedMesh(new T.OctahedronGeometry(1),new T.MeshBasicMaterial({color:0xffdf91,toneMapped:false}),slots.length);
  dust.frustumCulled=false;dust.visible=false;dust.instanceMatrix.setUsage(T.DynamicDrawUsage);scene.add(dust);
  const dummy=new T.Object3D();let cursor=0;
  function burst(p,strength=1){
    for(let i=0;i<8;i++){
      const slot=slots[cursor++%slots.length],a=i*2.4+cursor*.14;
      slot.life=.76;slot.v.set(Math.cos(a)*.85,.30+(i%4)*.30,Math.sin(a)*.85).multiplyScalar(strength);
      slot.p.copy(p).addScaledVector(slot.v,.23);
      slot.size=(.026+.009*(i%3))*strength;
    }
    dust.visible=true;
  }
  const dipPoint={value:new T.Vector3()},dip={value:0};
  const foliage=root.userData.foliage.material;
  foliage.onBeforeCompile=shader=>{
    shader.uniforms.dipPoint=dipPoint;shader.uniforms.dip=dip;
    shader.vertexShader='uniform vec3 dipPoint; uniform float dip;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\n transformed.y -= dip * exp(-22. * dot(position-dipPoint,position-dipPoint));');
  };
  let dipAge=2,lastHang=-Infinity,combo=0,welcomed=false,visited=false;
  function placed(item){
    const s=village.surfaces.get(item.parent);
    if(s?.type!=='tree')return;
    editor.flash(item.id);
    const point=editor.worldPoint(item.id),m=pitch(item,s);
    if(family(item.kind)!=='ornaments'){burst(point,1.5);music.note(m,item.kind);return;}
    const ms=performance.now();if(!item.companion){combo=ms-lastHang<=450?combo+1:1;lastHang=ms;}
    const lift=Math.min(5,Math.max(0,combo-1)+(item.companion?1:0));
    music.note(music.playing?m:pitch(item,s,lift),item.kind,0,item.companion?.68:1,lift);
    if(!item.companion&&!viewing){music.reaction('tink');navigator.vibrate?.(8);}
    burst(point);
    if(s!==surface)return;
    dipPoint.value.fromArray(item.position);dipAge=0;
    if(combo>=4&&!item.companion&&!viewing){
      waveAge=0;app.comboGlint?.(combo,point);
      if(combo===4)[0,4,7].forEach((n,i)=>music.note(76+n,'bell',.065*(i+1),.24));
    }
    if(viewing||item.companion)return;
    const items=getPlacedTreeItems(s.id).filter(o=>family(o.kind)==='ornaments'&&!o.companion);
    if(items.length>=4&&!welcomed){welcomed=true;village.peek();}
    if(items.length>=6&&!visited){
      visited=true;
      const low=items.reduce((a,b)=>a.position[1]<b.position[1]?a:b);
      const contact=s.anchor.worldToLocal(editor.worldPoint(low.id)),batPoint=new T.Vector3();
      village.visitCat(()=>s.anchor.localToWorld(batPoint.copy(contact)),()=>{if(!state.items.includes(low))return;editor.flash(low.id);music.note(pitch(low,s),low.kind,0,.55);});
    }
  }
  function garland(){[60,64,67,72,76].forEach((n,i)=>music.note(n,'bell',i*.14,.48));}
  function clipLights(){
    const before={lit,glow,waveAge};
    return {
      set(power,wave){lit=power>0;glow=power;waveAge=wave;relight();},
      restore(){({lit,glow,waveAge}=before);relight();}
    };
  }
  return {clipLights,get lightsReady(){return glow>=1;},placed,burst,lightUp,garland,replay(n){replayCount=n;warm();},shimmer(){waveAge=0;},update(dt,t){
    if(lit&&glow<1){glow=Math.min(1,glow+dt/1.2);relight();}
    fairy.uniforms.power.value=glow;strand.visible=glow>0||waveAge<1.3;
    lights.setDrawRange(0,lit?Math.ceil(lamps*glow):lamps);
    waveAge+=dt;dipAge+=dt;dip.value=.13*Math.exp(-dipAge*5)*Math.sin(dipAge*18);
    fairy.uniforms.wave.value=waveAge<1.3?waveAge-.12:-2;fairy.uniforms.time.value=t;
    if(!dust.visible)return;
    let live=0;
    for(const s of slots){
      if(s.life<=0)continue;
      s.life-=dt;if(s.life<=0)continue;
      s.v.y-=1.45*dt;s.p.addScaledVector(s.v,dt);dummy.position.copy(s.p);
      const size=s.size*Math.min(1,s.life*5);dummy.scale.set(size,size*1.75,size);
      dummy.rotation.z=s.life*3;dummy.updateMatrix();dust.setMatrixAt(live++,dummy.matrix);
    }
    dust.count=live;dust.visible=live>0;dust.instanceMatrix.needsUpdate=true;
  }};
}
