import * as T from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { createRoom,createTray } from './room.js';
import { createTree } from './tree.js';
import { createSanta } from './santa.js';
import { createCat } from './cat.js';
import { createGift } from './ornaments.js';
import { createPost } from './post.js';
export {getAttachPoints,getStarSocket} from './tree.js';

let controls;
export const setLightsOn = value => controls?.lights(Boolean(value));
export const wakeSanta = () => controls?.wake();
export const showGift = () => controls?.gift();
export const snowOutside = value => controls?.snow(Boolean(value));

export function createScene(canvas){
  const renderer=new T.WebGLRenderer({canvas,powerPreference:'high-performance',alpha:false});
  renderer.outputColorSpace=T.SRGBColorSpace;
  renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=.90;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio,2));
  renderer.shadowMap.enabled=true;
  // r187 aliases the retired PCFSoftShadowMap to its filtered PCF implementation.
  renderer.shadowMap.type=T.PCFShadowMap;
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(34,1,.12,65);
  scene.background=new T.Color(0x976f5a);
  const studio=new RoomEnvironment(),pmrem=new T.PMREMGenerator(renderer);
  const reflections=pmrem.fromScene(studio,.04);
  scene.environment=reflections.texture;scene.environmentIntensity=.38;
  studio.dispose();pmrem.dispose();

  const sky=new T.HemisphereLight(0xffe6d2,0x9d7464,.85);scene.add(sky);
  const key=new T.DirectionalLight(0xffddac,2.45);
  key.position.set(-3.8,6.5,4.4);key.target.position.set(0,.8,0);
  key.castShadow=true;key.shadow.mapSize.set(1024,1024);
  Object.assign(key.shadow.camera,{left:-4.6,right:4.6,top:4.7,bottom:-3.2,near:.3,far:18});
  key.shadow.bias=-.00022;key.shadow.normalBias=.012;key.shadow.radius=3;
  scene.add(key,key.target);
  const fill=new T.DirectionalLight(0xffbf96,.61);fill.position.set(3.6,2.7,3.6);scene.add(fill);
  const moon=new T.DirectionalLight(0xa9caff,.91);moon.position.set(-1.6,4.7,-1.9);scene.add(moon);
  const festive=new T.PointLight(0xffc674,0,8);festive.position.set(0,2.8,1.4);scene.add(festive);
  const room=createRoom(scene),tree=createTree(scene),santa=createSanta(room.chair),cat=createCat(room.chair);
  santa.root.position.set(-.167,.60,.057);santa.root.rotation.y=.12;
  cat.root.position.set(.324,.642,.345);cat.root.rotation.y=.27;cat.root.scale.setScalar(1.14);
  const gift=createGift(.51);scene.add(gift);gift.visible=false;
  const composer=createPost(renderer,scene,camera);
  let t=0,mix=0,from=0,to=0,lightStart=-2,giftStart=-1,tray,previousNarrow;
  controls={
    lights(on){from=mix;to=Number(on);lightStart=t;},
    wake(){santa.wake(t);},
    gift(){if(!gift.visible){giftStart=t;gift.visible=true;}},
    snow(on){room.snow.visible=on;}
  };
  const trays=new Map();
  function resize(){
    const width=canvas.clientWidth,height=canvas.clientHeight,aspect=width/Math.max(height,1);
    const narrow=aspect<.83;
    if(narrow!==previousNarrow){
      if(tray)tray.visible=false;
      if(!trays.has(narrow))trays.set(narrow,createTray(scene,narrow));
      tray=trays.get(narrow);tray.visible=true;previousNarrow=narrow;
    }
    room.layout(narrow);
    tree.position.set(narrow?-.58:-.52,.01,-.12);
    gift.position.set(tree.position.x+.43,.045,.61);
    tray.position.set(0,0,narrow?2.55:1.78);
    tray.scale.setScalar(narrow?.909:1);
    camera.aspect=aspect;
    const distance=9.4, viewHeight=narrow?Math.max(6.55,3.80/aspect):Math.max(5.65,5.72/aspect);
    camera.fov=T.MathUtils.radToDeg(2*Math.atan(viewHeight/(2*distance)));
    const targetY=narrow?1.84:1.77,pitch=narrow?.29:.235;
    camera.position.set(0,targetY+distance*Math.sin(pitch),distance*Math.cos(pitch));
    camera.lookAt(0,targetY,0);camera.updateProjectionMatrix();
    renderer.setSize(width,height,false);composer.setSize(width,height);
  }
  resize();window.addEventListener('resize',resize);
  let last=null,frames=0,measure=0,stage=0;
  function quality(dt){
    if(stage>=2)return;
    measure+=dt;frames++;
    if(measure<2.1)return;
    if(frames/measure<40){
      const ratio=Math.min(renderer.getPixelRatio(),stage===0?1.5:1);
      renderer.setPixelRatio(ratio);composer.setPixelRatio(ratio);
      key.shadow.mapSize.setScalar(stage===0?768:512);
      key.shadow.map?.depthTexture?.dispose();key.shadow.map?.dispose();key.shadow.map=null;resize();stage++;
    }
    measure=0;frames=0;
  }
  document.addEventListener('visibilitychange',()=>{last=null;measure=0;frames=0;});
  renderer.setAnimationLoop(ms=>{
    if(document.hidden)return;
    const dt=last===null?0:(ms-last)/1000;last=ms;t+=dt;
    const f=T.MathUtils.smoothstep(t-lightStart,0,1.5);mix=T.MathUtils.lerp(from,to,f);
    key.intensity=1.26+mix*.64;sky.intensity=.32+mix*.13;
    festive.intensity=mix*2.6;fill.intensity=.24+mix*.14;
    scene.environmentIntensity=.21+mix*.09;
    room.update(t);santa.update(t);cat.update(t);
    if(gift.visible){
      const age=t-giftStart;gift.scale.setScalar(.001+.999*T.MathUtils.smoothstep(age,0,.6));
      gift.userData.lid.rotation.x=-1.75*T.MathUtils.smoothstep(age,.75,1.85);
    }
    composer.render();if(dt>0)quality(dt);
  });
  return {scene,camera,tree};
}
