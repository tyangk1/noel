import * as T from 'three';
import {instrument} from './music.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {createPost} from './post.js';
import {village} from './village.js';
import {makeGlobe} from './globe.js';
import {navigation} from './navigation.js';
import {decoration} from './editor.js';
import {state,onChange,setNight,getPlacedTreeItems} from './state.js';
export {setNight,getPlacedTreeItems};
export {getAttachPoints,getStarSocket} from './tree.js';
import {sizes} from './scale.js';
let live;
// Match the studio highlights on software WebGL without compiling a separate
// physical shader for every combination of clear coat, sheen and instancing.
function softwareFinish(reflection){
  const materials=new WeakMap();
  return root=>root.traverse(part=>{
    const source=part.material;
    if(!source?.isMeshStandardMaterial)return;
    if(!materials.has(source)){
      const polished=source.metalness>.20||source.clearcoat>.4;
      const m=new T.MeshPhongMaterial({
        map:source.map,side:source.side,vertexColors:source.vertexColors,
        specular:polished?0xc2aba3:0x22232a,shininess:polished?52:9,
        envMap:polished?reflection:null,combine:T.MixOperation,reflectivity:.14,
        emissiveIntensity:source.emissiveIntensity,
      });
      m.transparent=source.transparent;m.opacity=source.opacity;m.depthWrite=source.depthWrite;
      m.name=source.name;m.color=source.color;m.emissive=source.emissive;materials.set(source,m);
    }
    part.material=materials.get(source);
  });
}
export const wakeSanta=()=>live?.wake();
export const showGift=()=>live?.village.gift();
export const setLightsOn=on=>live?.lights(on);
export const snowOutside=on=>{live?.village.snow(on);if(on)live?.globe.storm();};
export const focusOn=object=>live?.focusOn(object);
export function createScene(canvas){
  const renderer=new T.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance'});
  renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=.94;
  renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true;
  const gl=renderer.getContext(),driver=gl.getExtension('WEBGL_debug_renderer_info');
  const software=driver&&/swiftshader|llvmpipe|software rasterizer/i.test(gl.getParameter(driver.UNMASKED_RENDERER_WEBGL));
  if(software)renderer.setPixelRatio(1);
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(43,1,.028,500);
  const reflection=software?new T.WebGLCubeRenderTarget(64):null;
  function reflections(){
    const studio=new RoomEnvironment();
    if(software)new T.CubeCamera(.1,100,reflection).update(renderer,studio);
    else{
      const pmrem=new T.PMREMGenerator(renderer);
      scene.environment=pmrem.fromScene(studio,.04,.1,100,{size:128}).texture;pmrem.dispose();
    }
    studio.dispose();
  }
  reflections();canvas.addEventListener('webglcontextrestored',()=>{reflections();renderer.shadowMap.needsUpdate=true;});
  const sky=new T.HemisphereLight(0xd3e8ff,0x807687,1.25);
  const key=new T.DirectionalLight(0xffe2bd,2.0);key.castShadow=true;
  key.shadow.mapSize.setScalar(software?512:1024);Object.assign(key.shadow.camera,{left:-16,right:16,top:16,bottom:-16,near:1,far:80});
  key.shadow.bias=-.0003;key.shadow.normalBias=.023;
  const rim=new T.DirectionalLight(0xa5d7ff,1.52);rim.position.set(-9,9,-8);
  const uplight=new T.PointLight(0xffcc89,0,12,1.4);uplight.position.set(1.8,1.0,3.1);
  scene.add(sky,key,key.target,rim,uplight);
  let warmth=0,treeGlow=0;
  function treeLighting(){
    const night=state.night;
    uplight.intensity=night?5+warmth*4+treeGlow*8:0;
    rim.intensity=night?1.16:.65;
    sky.intensity=night?.78-treeGlow*.10:1.12;
    const needles=world.big.userData.foliage.material;
    needles.emissive.setHex(night?0x123d2a:0x000000);
    needles.emissiveIntensity=.42+.18*warmth;
    composer.passes[1].strength=.16+(night?treeGlow*.20:0);
  }
  const world=village(scene),globe=makeGlobe(scene),nav=navigation(camera,world.surfaces);
  const finish=software?softwareFinish(reflection.texture):null;
  finish?.(scene);
  if(software)scene.add(new T.AmbientLight(0xffe6d1,.72));
  const music=instrument(),editor=decoration(scene,world,camera,canvas,finish,music),composer=createPost(renderer,scene,camera,software?0:4);
  if(software)composer.passes[1].enabled=false;
  let time=0,last=0,slow=0,frames=0,quality=software?3:0,first=true,theme=null,festive=0;
  let capturing=false,recentFps=60;
  function resize(){if(capturing)return;const w=canvas.clientWidth,h=canvas.clientHeight;nav.resize(w/h);renderer.setSize(w,h,false);composer?.setSize(w,h);}
  resize();window.addEventListener('resize',resize);
  const lightOffset=new T.Vector3();
  function lighting(){
    const n=state.night;lightOffset.set(n?-10:-17,n?21:10,n?14:8);globe.night(n);world.night(n);theme=n;
    sky.color.setHex(n?0xaccef3:0xb4dcff);sky.groundColor.setHex(n?0x776e86:0x91aaca);sky.intensity=n?.64:1.12;
    key.color.setHex(n?0xbbcdf2:0xffdf9b);key.intensity=(n?1.02:2.65)+festive*.48;
    scene.environmentIntensity=n?.24:.62;rim.intensity=n?.78:.65;treeLighting();document.body.classList.toggle('day',!n);
  }
  onChange(()=>{renderer.shadowMap.needsUpdate=true;if(theme!==state.night)lighting();});lighting();
  function cottage(){
    world.open(true);nav.focusOn(world.cottagePoint,Math.max(7.3,3.18/(Math.tan(camera.fov*Math.PI/360)*camera.aspect)),{yaw:world.cottageAngle,pitch:.24,duration:1.05});
  }
  function frameBounds(box){
    if(!box||box.isEmpty())return;
    const span=box.getSize(new T.Vector3()),halfWidth=.5*Math.hypot(span.x,span.z);
    const fit=Math.max(span.y*.64,halfWidth*1.18/camera.aspect)/Math.tan(camera.fov*Math.PI/360);
    nav.focusOn(box.getCenter(new T.Vector3()),Math.max(1.1,fit+halfWidth),{pitch:.20});
  }
  function focusOn(object){
    if(typeof object==='number'){frameBounds(editor.itemBounds(object));return;}
    if(object==='cottage'){cottage();return;}
    const s=typeof object==='string'?world.surfaces.get(object):null;
    const o=s?.anchor||object;if(!o)return;
    if(o.isVector3){nav.focusOn(o);return;}
    if(o.isObject3D){
      const p=o.getWorldPosition(new T.Vector3());
      if(s?.type==='tree'){
        const scale=o.getWorldScale(new T.Vector3()),height=s.tip*scale.y,radius=s.radius*scale.x;
        const halfFov=Math.tan(camera.fov*Math.PI/360);
        p.y+=height*.55;
        nav.focusOn(p,Math.max(height*.69,radius*1.16/camera.aspect)/halfFov+radius*.32,{pitch:.18});
      }else if(s)frameBounds(new T.Box3().setFromObject(s.object));
      else nav.focusOn(p,sizes.cottage);
    }
  }
  function clipViewport(){
    const ratio=renderer.getPixelRatio(),near=camera.near;
    capturing=true;
    function size(width,height){
      renderer.setPixelRatio(1);renderer.setSize(width,height,false);
      composer.setPixelRatio(1);composer.setSize(width,height);
      camera.aspect=width/height;camera.near=.07;camera.updateProjectionMatrix();
    }
    return {software,weak:software||recentFps<24||navigator.deviceMemory<=2,size,restore(){
      capturing=false;camera.near=near;renderer.setPixelRatio(ratio);composer.setPixelRatio(ratio);
      resize();nav.update(0);renderer.shadowMap.needsUpdate=true;
    }};
  }
  const view={clipViewport,treeLight(value,glow){warmth=value;treeGlow=glow;treeLighting();},finish,music,scene,camera,renderer,editor,nav,globe,village:world,cottage,focusOn,home(){world.open(false);nav.home();},
    wake(){world.wake(time);},lights(on){festive=+!!on;lighting();},frame:null};
  live=view;
  // A software GL driver can queue several expensive interior frames before
  // finishing the first. Keep one frame in flight without blocking touch input.
  let fence=null;
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();fence=null;});
  // iOS can drop the GL context while the share sheet or another app is in front; the village is saved in localStorage, so reload to rebuild it.
  canvas.addEventListener('webglcontextrestored',()=>location.reload());
  function render(ms){
    if(view.clipPreview)return;
    if(software&&fence){
      const status=gl.clientWaitSync(fence,0,0);
      if(status===gl.TIMEOUT_EXPIRED)return;
      gl.deleteSync(fence);fence=null;
    }
    if(view.clipFrame&&ms-last<1000/30-1)return;
    const elapsed=last?(ms-last)/1000:0;last=ms;const dt=Math.min(elapsed,.16);time+=dt;
    if(view.clipFrame){
      view.clipFrame(dt,time,()=>composer.render());
      if(software){fence=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);gl.flush();}
      return;
    }
    nav.update(dt);const nearPlane=T.MathUtils.clamp(nav.distance*.006,.035,.45);if(Math.abs(camera.near-nearPlane)>.004){camera.near=nearPlane;camera.updateProjectionMatrix();}const near=nav.focus.distanceTo(world.cottagePoint);
    const approach=nav.destination.distanceTo(world.cottagePoint);
    if(nav.mode==='world'&&approach<2.2&&nav.targetDistance<22)world.open(true);
    else if(approach>4.6||nav.targetDistance>nav.overview*.86)world.open(false);
    view.tick?.(dt,time);music.ambience(time,Math.max(0,1-near/5)*Math.max(0,1-nav.distance/nav.overview),Math.min(1,nav.distance/nav.overview));
    world.update(time,dt);view.discoveryTick?.(dt,time);globe.update(dt,time,nav.glass,camera);editor.update(time);
    if(software)key.target.position.set(0,sizes.cottage*.5,0);else key.target.position.copy(nav.focus);
    key.position.copy(key.target.position).add(lightOffset);
    const span=software?17:T.MathUtils.clamp(nav.distance*.55,3.2,17);
    if(Math.abs(key.shadow.camera.right-span)>.2){Object.assign(key.shadow.camera,{left:-span,right:span,top:span,bottom:-span});key.shadow.camera.updateProjectionMatrix();}
    if(!software&&(shadowFocus.distanceToSquared(nav.focus)>.035||Math.abs(shadowRange-nav.distance)>.3||time-lastShadow>.4)){renderer.shadowMap.needsUpdate=true;shadowFocus.copy(nav.focus);shadowRange=nav.distance;lastShadow=time;}
    composer.render();if(software){fence=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);gl.flush();}view.frame?.();
    if(first){first=false;document.body.classList.add('ready');}
    if(elapsed>0){
      slow+=elapsed;frames++;
      if(slow>=2.3&&frames>=7){
        recentFps=frames/slow;
        if(quality<3&&recentFps<32){
          quality++;const ratio=Math.min(renderer.getPixelRatio(),[0,1.5,1,.85][quality]);
          renderer.setPixelRatio(ratio);composer.setPixelRatio(ratio);
          key.shadow.mapSize.setScalar(quality===1?768:512);key.shadow.map?.dispose();key.shadow.map=null;
          if(quality===3){
            composer.passes[1].enabled=false;
            for(const buffer of [composer.renderTarget1,composer.renderTarget2]){buffer.samples=2;buffer.dispose();}
          }
          renderer.setSize(canvas.clientWidth,canvas.clientHeight,false);composer.setSize(canvas.clientWidth,canvas.clientHeight);
        }slow=frames=0;
      }
    }
  }
  const shadowFocus=new T.Vector3();let shadowRange=0,lastShadow=-1;
  renderer.setAnimationLoop(render);
  document.addEventListener('visibilitychange',()=>{last=0;slow=frames=0;renderer.setAnimationLoop(document.hidden?null:render);});
  return view;
}
