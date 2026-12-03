import * as T from 'three';
import {pitch} from './music.js';
import {family} from './catalog.js';
import {getPlacedTreeItems,setNight,viewing} from './state.js';
import {celebrationEffects,treeLights} from './celebration.js';

import {sizes,plinthRadius} from './scale.js';

export function performanceFor(app){
  const {scene,village,globe,music,nav,editor}=app;
  let sky,loading=false;
  const effects=celebrationEffects(scene,globe.starMap);
  const ribbon=treeLights(scene,globe.starMap);
  const speed=new URLSearchParams(location.search).has('debug')?2.8:1;
  let score=null,finale=null,time=0,completed=false,earned=false,stormQueue=[],stormAge=0;
  if(!viewing){try{earned=localStorage.getItem('noel-finale-unlocked')==='1';}catch{}}
  const square='square-fir';
  function sing(item,volume=1,delay=0){
    const surface=village.surfaces.get(item.parent);
    if(surface?.type!=='tree')return;
    music.note(pitch(item,surface),item.kind,delay,volume);editor.flash(item.id);
    if(volume>.5)effects.pulse(editor.worldPoint(item.id));
  }
  editor.events.placed=sing;
  function tree(){
    if(nav.glass>.08||nav.distance>nav.overview*.66)return square;
    let nearest=null,best=Infinity;
    for(const s of village.surfaces.values()){
      if(s.type!=='tree'||(s.id==='indoor-fir'&&!village.cottage.interior.visible))continue;
      const point=s.anchor.localToWorld(new T.Vector3(0,s.tip*.5,0)),distance=nav.focus.distanceTo(point);
      if(distance<best&&distance<(s.id===square?4.2:2.3)){best=distance;nearest=s.id;}
    }return nearest;
  }
  function eligible(){if(earned)return true;
    const items=getPlacedTreeItems(square);earned=items.some(o=>family(o.kind)==='toppers')&&items.filter(o=>family(o.kind)!=='toppers').length>=8;
    if(earned&&!viewing){try{localStorage.setItem('noel-finale-unlocked','1');}catch{}}return earned;
  }
  function play(id,limit=Infinity){
    const items=getPlacedTreeItems(id).slice();if(!items.length){score=null;return;}
    ribbon.start(village.surfaces.get(id));score={items,age:0,step:Math.min(.25,limit/Math.max(1,items.length-1)),next:0};
  }
  function cascade(){for(let i=0;i<3;i++)village.cascade(i);}
  async function start(){
    if(finale||loading)return;
    loading=true;
    try{sky??=(await import('./finale-sky.js')).celebrationSky(scene,globe.starMap);}
    finally{loading=false;}

    score=null;stormQueue=[];completed=false;sky.reveal(-1);village.begin();village.open(false);setNight(true);app.lights(true);
    app.focusOn(square);editor.chase(true);
    const length=Math.max(0,getPlacedTreeItems(square).length-1);
    finale={age:0,played:false,parade:false,lights:0,wide:false,endSong:1.25+Math.min(6,length*.25)};
    document.body.classList.add('performing');
  }
  function finish(skip=false){
    if(!finale)return;
    if(skip){village.wake(time);cascade();village.settle();nav.pullBack(.001);}
    sky.reveal(1);village.gift();editor.chase(false);score=null;finale=null;completed=true;
    document.body.classList.remove('performing');app.onFinaleEnd?.();
  }
  function storm(){
    globe.storm();stormQueue=[...village.surfaces.keys()].filter(id=>village.surfaces.get(id).type==='tree').flatMap(getPlacedTreeItems);
    stormAge=0;for(const o of stormQueue)editor.flash(o.id);
  }
  function react(id){
    if(!village.react(id,time))return false;
    if(id==='final-gift'){
      music.pad(64,1.4);[72,76,79,84].forEach((m,i)=>music.note(m,'flake',i*.09,.7));
      const p=village.giftObject.getWorldPosition(new T.Vector3());p.y+=.94;effects.burst(p);
      nav.focusOn(p,Math.max(5,2/(Math.tan(app.camera.fov*Math.PI/360)*app.camera.aspect)),{pitch:.23,yaw:.16});
    }else if(id==='hearth'){
      effects.burst(village.surfaces.get('hearth').anchor.localToWorld(new T.Vector3(0,.36,.45)),true);music.reaction(id);
    }else music.reaction(id);
    return true;
  }
  function itemTap(o){if(!o)return;
    if(o.kind.startsWith('snowman')){editor.flash(o.id);music.reaction('snowman');}
    else if(o.kind==='lamp'||o.kind==='lantern'){editor.toggleLamp(o.id);music.note(79,'bell',0,.3);}
    else sing(o);
  }
  app.tick=(dt,t)=>{
    time=t;const delta=dt*(finale?speed:1);
    if(finale){
      const f=finale;f.age+=delta;
      if(f.age>=1.25&&!f.played){f.played=true;play(square,6);}
    }
    if(score){
      score.age+=delta;while(score.next<score.items.length&&score.next*score.step<=score.age){
        const index=score.next++,o=score.items[index];sing(o,score.step<.08?.42:1);
        if(index%Math.max(4,Math.round(1/score.step))===0)music.pad(pitch(o,village.surfaces.get(o.parent)));
      }if(score.next>=score.items.length)score=null;
    }
    if(finale){
      const f=finale,after=f.age-f.endSong;
      if(after>=0&&!f.parade){f.parade=true;village.wake(t);
        nav.focusOn(new T.Vector3(-1.5,sizes.hero*.36,.6),Math.max(sizes.hero*1.9,(plinthRadius+2.6)/(Math.tan(app.camera.fov*Math.PI/360)*app.camera.aspect)),{pitch:.31,yaw:.17,duration:2.1/speed});}
      while(f.lights<3&&after>=f.lights*.47)village.cascade(f.lights++);
      if(f.age>=11&&!f.wide){f.wide=true;nav.pullBack(5/speed);}
      if(f.age>=15)sky.reveal(Math.min(1,(f.age-15)/5.6));
      if(f.age>=22.5)finish();
    }
    if(stormQueue.length){stormAge+=dt;while(stormAge>=.035&&stormQueue.length){stormAge-=.035;sing(stormQueue.shift(),.25);}}
    sky?.update(t);effects.update(dt);ribbon.update(t,!!score||!!finale);
  };
  return {tree,eligible,play,start,skip:()=>finish(true),storm,react,itemTap,get sky(){return sky;},burst:p=>effects.burst(p,true),
    get active(){return !!finale;},get age(){return finale?.age;},get completed(){return completed;},get playing(){return !!score;}};
}
