// The score stores MIDI pitches so a carol ornament keeps its note when shared.
const pentatonic=[0,2,4,7,9];
const jingle=[64,64,64,64,64,64,64,67,60,62,64,65,65,65,65,65,64,64,64,64,62,62,64,62,67,
  64,64,64,64,64,64,64,67,60,62,64,65,65,65,65,65,64,64,64,67,67,65,62,60];
export function pitch(item,surface,lift=0){
  if(item.note!=null){
    if(!lift)return item.note;
    let note=item.note;
    while(lift>0){note++;if(pentatonic.includes(note%12))lift--;}
    return note;
  }
  const tip=surface?.tip||3.72,base=tip*.16;
  const step=Math.round(Math.max(0,Math.min(1,(item.position[1]-base)/(tip-base)))*13)+lift;
  return 48+pentatonic[step%5]+12*Math.floor(step/5);
}
const voices={
  glass:[.005,.89,[[1,1],[2.76,.23],[4.1,.08]]],
  cane:[.008,.62,[[1,1],[2,.30],[3,.09]]],
  wood:[.006,.31,[[1,1],[4,.28]]],
  bird:[.085,.52,[[1,1],[2,.12],[3,.05]]],
  bell:[.006,1.45,[[1,1],[2.4,.41],[3.01,.18],[4.2,.12]]],
  ice:[.016,1.25,[[1,1],[3,.21],[6.02,.15]]],
  box:[.004,.53,[[1,1],[2,.45],[4,.17]]]
};
const voiceFor=k=>({cookie:'wood',cone:'wood',flake:'ice',icicle:'ice',parcel:'box',hat:'box',cane:'cane',bird:'bird',bell:'bell'}[k]||'glass');
const freq=m=>440*2**((m-69)/12);
export function instrument(){
  let ctx,bus,master,wind,fire,muted=false,carol=false,beat=0,nextBell=8,lastBrush=-1;
  function noise(seconds,decay=0){
    const buf=ctx.createBuffer(decay?2:1,Math.ceil(ctx.sampleRate*seconds),ctx.sampleRate);
    for(let c=0;c<buf.numberOfChannels;c++){
      const data=buf.getChannelData(c);
      for(let i=0;i<data.length;i++)data[i]=(Math.random()*2-1)*(1-i/data.length)**decay;
    }return buf;
  }
  function unlock(){
    const C=window.AudioContext||window.webkitAudioContext;if(!C)return;
    if(!ctx){
      ctx=new C();bus=ctx.createGain();master=ctx.createGain();
      const comp=ctx.createDynamicsCompressor(),reverb=ctx.createConvolver(),wet=ctx.createGain();
      comp.threshold.value=-19;comp.ratio.value=3;wet.gain.value=.18;
      reverb.buffer=noise(1.55,3.1);bus.connect(reverb).connect(wet).connect(comp);bus.connect(comp).connect(master).connect(ctx.destination);
      master.gain.value=muted?0:.66;
      const air=ctx.createBufferSource(),low=ctx.createBiquadFilter();
      air.buffer=noise(3);air.loop=true;low.type='lowpass';low.frequency.value=750;wind=ctx.createGain();wind.gain.value=.015;
      air.connect(low).connect(wind).connect(bus);air.start();
      const embers=ctx.createBufferSource();embers.buffer=noise(2.7);const data=embers.buffer.getChannelData(0);
      let amp=0;for(let i=0;i<data.length;i++){if(Math.random()<.00025)amp=Math.random();data[i]*=amp;amp*=.987;}
      embers.loop=true;fire=ctx.createGain();fire.gain.value=0;embers.connect(fire).connect(bus);embers.start();
    }
    if(ctx.state!=='running')ctx.resume().catch(()=>{});
  }
  function partial(hz,amp,start,attack,decay,type='sine',end=hz){
    if(!ctx||ctx.state!=='running'||muted||document.hidden)return;
    const t=ctx.currentTime+start,o=ctx.createOscillator(),g=ctx.createGain();
    o.type=type;o.frequency.setValueAtTime(hz,t);if(end!==hz)o.frequency.exponentialRampToValueAtTime(end,t+attack+decay);
    g.gain.setValueAtTime(.00001,t);g.gain.exponentialRampToValueAtTime(Math.max(.0001,amp),t+attack);g.gain.exponentialRampToValueAtTime(.00001,t+attack+decay);
    o.connect(g).connect(bus);o.start(t);o.stop(t+attack+decay+.01);o.onended=()=>{o.disconnect();g.disconnect();};
  }
  function note(m,kind,delay=0,volume=1){
    const [a,d,harmonics]=voices[voiceFor(kind)];
    for(const [ratio,level] of harmonics)partial(freq(m)*ratio,.11*level*volume,delay,a,d/(1+.09*(ratio-1)));
  }
  function pad(m,duration=1){
    const root=[48,53,55].find(r=>[0,4,7,9].includes((m-r+24)%12))||48;
    for(const n of [root-12,root+4,root+7])partial(freq(n),.018,0,.22,duration);
  }
  function reaction(id){
    if(id==='tink')partial(2060,.032,.025,.002,.16,'sine',1920);
    else if(id==='creak'){partial(134,.024,0,.045,.24,'triangle',82);partial(218,.012,.07,.035,.14,'triangle',143);}
    else if(id==='undo'||id==='whoosh')partial(id==='undo'?690:220,.045,0,.10,.32,'triangle',id==='undo'?145:970);
    else if(id==='santa'){for(let i=0;i<3;i++){partial(142-i*9,.09,i*.22,.035,.16,'triangle',103);partial(430-i*20,.024,i*.22,.04,.13,'sine',292);}}
    else if(id==='cat'){partial(235,.07,0,.084,.21,'triangle',475);partial(475,.045,.26,.01,.14,'sine',290);}
    else if(id==='shutter'){partial(1250,.05,0,.004,.035,'triangle',180);partial(700,.025,.065,.003,.03);}
    else if(id==='hearth')partial(113,.05,0,.012,.17,'sawtooth',42);
    else{partial(850,.037,0,.021,.12,'sine',1460);partial(1390,.03,.13,.012,.11,'sine',960);}
  }
  document.addEventListener('visibilitychange',()=>{if(ctx){if(document.hidden)ctx.suspend().catch(()=>{});else ctx.resume().catch(()=>{});}});
  return {unlock,note,pad,reaction,toggleMute(){muted=!muted;if(ctx)master.gain.setTargetAtTime(muted?0:.66,ctx.currentTime,.025);return muted;},
    toggleCarol(){carol=!carol;beat=0;return carol;},stamp(){return carol?jingle[beat++%jingle.length]:undefined;},
    brush(height){if(!ctx||ctx.currentTime-lastBrush<.075)return;lastBrush=ctx.currentTime;const hz=freq(60+Math.max(0,Math.min(1,height))*19);partial(hz,.028,0,.04,.19,'sine',hz*1.09);},
    ambience(t,near,zoom){if(!ctx||ctx.state!=='running')return;wind.gain.setTargetAtTime(.012+.018*zoom+.004*Math.sin(t*.4),ctx.currentTime,.5);
      fire.gain.setTargetAtTime(near*.27,ctx.currentTime,.35);if(t>nextBell){nextBell=t+12+Math.random()*14;for(let i=0;i<3;i++)note(86+i%2*3,'bell',i*.16,.09+.08*zoom);}}
  };
}
