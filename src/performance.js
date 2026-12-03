import * as T from 'three';
import {pitch} from './music.js';
import {family} from './catalog.js';
import {getPlacedTreeItems,setNight,state,viewing} from './state.js';
import {celebrationEffects,treeLights} from './celebration.js';
import {hangFeedback} from './hang-feedback.js';

import {sizes,plinthRadius} from './scale.js';

export function performanceFor(app){
  const {scene,village,globe,music,nav,editor}=app;
  let sky,loading=false;
  const effects=celebrationEffects(scene,globe.starMap);
  const ribbon=treeLights(scene,globe.starMap);
  const speed=new URLSearchParams(location.search).has('debug')?2.8:1;
  let finale=null,time=0,completed=false,stormQueue=[],stormAge=0;
  const square='square-fir';
  function sing(item,volume=1,delay=0){
    const surface=village.surfaces.get(item.parent);
    if(surface?.type!=='tree')return;
    music.note(pitch(item,surface),item.kind,delay,volume);editor.flash(item.id);
    if(volume>.5)effects.pulse(editor.worldPoint(item.id));
  }
  const feedback=hangFeedback(app);
  editor.events.placed=feedback.placed;
  editor.events.garland=feedback.garland;editor.events.lights=feedback.lightUp;
  const sharedItems=viewing?state.items.slice():[],sharedStrokes=viewing?state.strokes.slice():[];
  if(viewing)editor.hideReplay(sharedItems,sharedStrokes);
  let replay=null,replayStarted=false;
  function rebuild(){
    if(replayStarted)return;replayStarted=true;
    const lastItem=Math.max(0,...sharedItems.filter(o=>family(o.kind)!=='toppers').map(o=>o.id));
    // Older links have no stroke ids. Place their strokes between the last bauble and the star.
    const ordered=[...sharedItems,...sharedStrokes].sort((a,b)=>(a.id||lastItem+.5)-(b.id||lastItem+.5));
    // Group adjacent ornaments into chords. Reserve a beat for each ribbon and the crown.
    const groups=[];
    for(const o of ordered){
      const accent=o.points||family(o.kind)==='toppers',last=groups.at(-1);
      if(!accent&&last&&!last.accent&&last.items.length<4)last.items.push(o);
      else groups.push({accent,items:[o]});
    }
    const total=groups.reduce((n,g)=>n+(g.accent?2:1),0);
    let offset=0;
    const events=groups.flatMap(g=>{
      const at=offset*5.25/total;offset+=g.accent?2:1;
      return g.items.map((o,i)=>({o,at,quiet:i>0}));
    });
    replay={events,start:performance.now()/1000,next:0,count:0,end:ordered.length?6.1:.6};
  }
  function endRebuild(){
    if(!replay)return;replay=null;editor.finishReplay(sharedStrokes);feedback.replay(null);start();
  }
  function rebuildFrame(){
    if(!replay)return;
    const r=replay,age=performance.now()/1000-r.start;
    while(r.next<r.events.length&&age>=r.events[r.next].at){
      const {o,quiet}=r.events[r.next++];
      if(o.points){
        editor.revealStroke(o);
        if(family(o.kind)==='lights'&&o.parent===square)feedback.lightUp();
        if(family(o.kind)==='garlands')feedback.garland();
      }else{
        editor.drop(o,0,quiet);
        if(o.parent===square&&family(o.kind)==='ornaments')feedback.replay(++r.count);
      }
    }
    if(age>=r.end)endRebuild();
  }
  function tree(){
    if(nav.glass>.08||nav.distance>nav.overview*.66)return square;
    let nearest=null,best=Infinity;
    for(const s of village.surfaces.values()){
      if(s.type!=='tree'||(s.id==='indoor-fir'&&!village.cottage.interior.visible))continue;
      const point=s.anchor.localToWorld(new T.Vector3(0,s.tip*.5,0)),distance=nav.focus.distanceTo(point);
      if(distance<best&&distance<(s.id===square?4.2:2.3)){best=distance;nearest=s.id;}
    }return nearest;
  }
  function eligible(){
    const items=getPlacedTreeItems(square);
    return items.some(o=>family(o.kind)==='toppers')&&items.filter(o=>family(o.kind)!=='toppers').length>=8;
  }
  function play(id){
    const surface=village.surfaces.get(id);if(!surface)return 0;
    const items=getPlacedTreeItems(id).sort((a,b)=>pitch(a,surface)-pitch(b,surface));
    ribbon.start(surface);
    return music.chorus(midi=>{
      if(!items.length)return;
      const index=Math.round(T.MathUtils.clamp((midi-55)/25,0,1)*(items.length-1));
      const item=items[index],point=editor.worldPoint(item.id);
      if(!point)return;
      editor.flash(item.id);effects.pulse(point);music.ring(midi,item.kind);
    });
  }
  function cascade(){for(let i=0;i<3;i++)village.cascade(i);}
  async function prepareSky(){return sky??=(await import('./finale-sky.js')).celebrationSky(scene,globe.starMap);}
  async function start(){
    if(finale||loading)return;
    loading=true;
    try{await prepareSky();}
    finally{loading=false;}

    stormQueue=[];completed=false;sky.reveal(-1);village.begin();village.open(false);setNight(true);app.lights(true);
    app.focusOn(square);editor.chase(true);
    const songLength=play(square),length=viewing?14:songLength;
    finale={age:0,started:music.clock,length,parade:false,lights:0,wide:false,written:false};
    document.body.classList.add('performing');
  }
  function finish(skip=false){
    if(!finale)return;
    if(skip){village.wake(time);cascade();village.settle();nav.pullBack(.001);}
    music.endChorus();sky.reveal(1);village.gift();editor.chase(false);finale=null;completed=true;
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
    time=t;music.flush();rebuildFrame();
    if(finale){
      const f=finale;f.age=music.clock-f.started;
      const after=f.age-f.length*.54;
      if(after>=0&&!f.parade){f.parade=true;village.wake(t);
        nav.focusOn(new T.Vector3(-1.5,sizes.hero*.36,.6),Math.max(sizes.hero*1.9,(plinthRadius+2.6)/(Math.tan(app.camera.fov*Math.PI/360)*app.camera.aspect)),{pitch:.31,yaw:.17,duration:2.1/speed});}
      while(f.lights<3&&after>=f.lights*.47)village.cascade(f.lights++);
      if(f.age>=f.length*.68&&!f.wide){f.wide=true;nav.pullBack(viewing?2.2:5/speed);}
      if(f.age>=f.length*.78){
        if(!f.written){f.written=true;music.swell();}
        sky.reveal(Math.min(1,(f.age-f.length*.78)/Math.max(1,f.length*.18)));
      }
      if(f.age>=(viewing?f.length*(.78+.18/1.12):f.length+.35))finish();
    }
    if(stormQueue.length){stormAge+=dt;while(stormAge>=.035&&stormQueue.length){stormAge-=.035;sing(stormQueue.shift(),.25);}}
    sky?.update(t,app.camera);effects.update(dt);ribbon.update(t,music.inChorus||!!finale);feedback.update(dt,t);
  };
  return {prepareSky,tree,eligible,play,start,rebuild,get rebuilding(){return !!replay;},skip:()=>replay?endRebuild():finish(true),storm,react,itemTap,feedback,get sky(){return sky;},burst:p=>effects.burst(p,true),
    get active(){return !!finale;},get age(){return finale?.age;},get completed(){return completed;},get playing(){return music.inChorus;}};
}
