import {carols,defaultCarol} from './carols.js';
import {mixer,arrangement,noiseBuffer,chordAt,harmonize} from './arrangement.js';
import {recordings,keyTones,credit} from './recordings.js';
const songs=[...recordings,...carols],defaultSong=recordings[0];
// The score stores MIDI pitches so a carol ornament keeps its note when shared.
const pentatonic=[0,2,4,7,9];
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
  let ctx,bus,master,wind,fire,player,sessionAudio,muted=false,nextBell=8,lastBrush=-1;
  let enabled=true,volume=1,selected=defaultSong,rec=null,recGain=null,recTicket=0,recFor=null,recPaused=null,timer=null,generation=0,lastAmbience=-1;
  let filming=false;
  const levels=[.11,.20,.32],visuals=[];
  try{
    const prefs=JSON.parse(localStorage.getItem('noel-music')||'{}');
    selected=songs.find(c=>c.id===prefs.song)||defaultSong;
    enabled=prefs.enabled!==false;muted=!!prefs.muted;
    if([0,1,2].includes(prefs.volume))volume=prefs.volume;
  }catch{}
  const shared=new URLSearchParams(location.hash.slice(1));
  if(shared.has('t'))selected=songs.find(c=>c.id===shared.get('song'))||selected;
  const ios=/iPad|iPhone|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
  function save(){try{localStorage.setItem('noel-music',JSON.stringify({song:selected.id,enabled,volume,muted}));}catch{}}
  function audioSession(){
    if(!ios||muted)return;
    try{if(navigator.audioSession){navigator.audioSession.type='playback';return;}}catch{}
    if(!sessionAudio){
      const data=new Uint8Array(44+800),v=new DataView(data.buffer);
      const tag=(at,value)=>{for(let i=0;i<value.length;i++)data[at+i]=value.charCodeAt(i);};
      tag(0,'RIFF');v.setUint32(4,data.length-8,true);tag(8,'WAVE');tag(12,'fmt ');
      v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);
      v.setUint32(24,8000,true);v.setUint32(28,8000,true);v.setUint16(32,1,true);v.setUint16(34,8,true);
      tag(36,'data');v.setUint32(40,800,true);data.fill(128,44);
      sessionAudio=new Audio('data:audio/wav;base64,'+btoa(String.fromCharCode(...data)));sessionAudio.loop=true;
    }
    if(sessionAudio.paused)sessionAudio.play().catch(()=>{});
  }
  const recLevels=[.3,.52,.8];
  // Recorded tracks: one <audio> element routed through WebAudio so volume works on iOS too.
  function recElement(){
    if(rec)return rec;
    rec=new Audio();rec.preload='auto';rec.playsInline=true;rec.setAttribute('playsinline','');
    rec.addEventListener('ended',()=>{if(filming||recFor!==selected||!enabled)return;
      const next=recordings[(recordings.indexOf(selected)+1)%recordings.length];selected=next;save();playRecording(next,0);});
    return rec;
  }
  function routeRecording(){
    if(!ctx||recGain||!rec)return;
    try{const src=ctx.createMediaElementSource(rec);recGain=ctx.createGain();recGain.gain.value=0;src.connect(recGain).connect(master);}catch{}
  }
  function playRecording(song,at=null){
    const el=recElement();recTicket++;
    if(recFor!==song){el.src=song.file;recFor=song;recPaused=null;}
    if(at!=null)try{el.currentTime=at;}catch{}
    routeRecording();
    if(recGain){const g=recGain.gain,t=ctx.currentTime;g.cancelScheduledValues(t);g.setValueAtTime(Math.max(g.value,.0001),t);g.linearRampToValueAtTime(recLevels[volume],t+1.6);}
    else el.volume=recLevels[volume];
    const go=el.play();go?.catch?.(()=>{});
  }
  function pauseRecording(fade=.25){
    if(!rec||rec.paused)return;
    if(recGain&&ctx){const g=recGain.gain,t=ctx.currentTime;g.cancelScheduledValues(t);g.setValueAtTime(g.value,t);g.linearRampToValueAtTime(0,t+fade);}
    const el=rec,ticket=++recTicket;setTimeout(()=>{if(ticket===recTicket)el.pause();},fade*1000+30);
  }
  function unlock(){
    const C=window.AudioContext||window.webkitAudioContext;if(!C)return;
    audioSession();
    if(!ctx){
      ctx=new C();({bus,master}=mixer(ctx));if(muted)master.gain.value=0;
      const air=ctx.createBufferSource(),low=ctx.createBiquadFilter();
      air.buffer=noiseBuffer(ctx,3);air.loop=true;low.type='lowpass';low.frequency.value=750;wind=ctx.createGain();wind.gain.value=.015;
      air.connect(low).connect(wind).connect(bus);air.start();
      const embers=ctx.createBufferSource();embers.buffer=noiseBuffer(ctx,2.7);const data=embers.buffer.getChannelData(0);
      let amp=0;for(let i=0;i<data.length;i++){if(Math.random()<.00025)amp=Math.random();data[i]*=amp;amp*=.987;}
      embers.loop=true;fire=ctx.createGain();fire.gain.value=0;embers.connect(fire).connect(bus);embers.start();
    }
    // iOS only lets media start inside the tap itself, so start the recording before the async resume.
    if(enabled&&selected.recording&&!player&&(!rec||rec.paused))playRecording(selected);
    if(ctx.state!=='running')ctx.resume().then(wakeClock).catch(()=>{});else wakeClock();
  }
  function stop(){
    clearTimeout(timer);timer=null;generation++;visuals.length=0;
    if(!player)return;
    const old=player.channel;old.gain.cancelScheduledValues(ctx.currentTime);
    old.gain.setTargetAtTime(0,ctx.currentTime,.024);setTimeout(()=>old.disconnect(),200);player=null;
  }
  function begin(song,from=0,callback=null){
    stop();if(!ctx)return;
    if(song.recording){playRecording(song,recFor===song?null:0);return;}
    pauseRecording(callback?.4:.25);
    const channel=ctx.createGain();channel.connect(bus);const now=ctx.currentTime;
    channel.gain.setValueAtTime(.00001,now);channel.gain.linearRampToValueAtTime(levels[volume]*(callback?1.8:1),now+(callback ? .35 : 2));
    const seconds=60/song.tempo;
    player={song,seconds,origin:now+.035-from*seconds,channel,render:arrangement(ctx,channel),
      index:song.events.findIndex(e=>e.start>=from),cycle:0,callback};
    schedule();
  }
  function wakeClock(){
    if(document.hidden||filming)return;
    if(!player&&enabled&&!(selected.recording&&rec&&!rec.paused))begin(selected);
    else if(player&&timer==null)schedule();
  }
  function schedule(){
    clearTimeout(timer);timer=null;
    if(!player||document.hidden||ctx.state!=='running')return;
    const p=player,now=ctx.currentTime,events=p.song.events;
    while(!p.ending){
      const event=events[p.index],at=p.origin+(p.cycle*p.song.beats+event.start)*p.seconds;
      if(at>now+.12)break;
      if(at>=now-.025){
        p.render(event,Math.max(now,at),p.seconds);
        if(p.callback&&event.voice==='melody')visuals.push({at,midi:event.midi});
      }
      if(++p.index===events.length){
        p.index=0;p.cycle++;
        if(p.callback){p.ending=p.origin+p.song.beats*p.seconds;break;}
      }
    }
    if(p.ending){
      const ticket=generation;
      timer=setTimeout(()=>{if(generation===ticket){flush();endChorus();}},Math.max(10,(p.ending-now)*1000));return;
    }
    timer=setTimeout(schedule,25);
  }
  function flush(){
    while(player&&visuals.length&&visuals[0].at<=ctx.currentTime)player.callback?.(visuals.shift().midi);
  }
  function endChorus(){stop();if(ctx&&enabled)begin(selected);}
  function tapNote(m,kind,delay=0,volume=1,lift=0){
    let tones=null;
    if(player){
      const p=player,beat=(ctx.currentTime+delay-p.origin)/p.seconds;
      const snap=Math.ceil(beat*8)/8;
      delay+=(snap-beat)*p.seconds;
      tones=chordAt(p.song,(ctx.currentTime+delay-p.origin)/p.seconds);
      m=harmonize(m,tones,lift);
    }else if(enabled&&selected.recording&&rec&&!rec.paused){tones=keyTones(selected);m=harmonize(m,tones,lift);}
    rawNote(m,kind,delay,volume);
    return {midi:m,tones};

  }
  function partial(hz,amp,start,attack,decay,type='sine',end=hz){
    if(!ctx||ctx.state!=='running'||muted||document.hidden)return;
    const t=ctx.currentTime+start,o=ctx.createOscillator(),g=ctx.createGain();
    o.type=type;o.frequency.setValueAtTime(hz,t);if(end!==hz)o.frequency.exponentialRampToValueAtTime(end,t+attack+decay);
    g.gain.setValueAtTime(.00001,t);g.gain.exponentialRampToValueAtTime(Math.max(.0001,amp),t+attack);g.gain.exponentialRampToValueAtTime(.00001,t+attack+decay);
    o.connect(g).connect(bus);o.start(t);o.stop(t+attack+decay+.01);o.onended=()=>{o.disconnect();g.disconnect();};
  }
  function rawNote(m,kind,delay=0,volume=1){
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
  document.addEventListener('visibilitychange',()=>{
    if(!ctx)return;
    if(document.hidden){clearTimeout(timer);timer=null;sessionAudio?.pause();if(rec&&!rec.paused){rec.pause();recPaused=recFor;}ctx.suspend().catch(()=>{});}
    else{audioSession();if(recPaused&&recPaused===selected&&enabled&&!player)rec.play().catch(()=>{});recPaused=null;ctx.resume().then(wakeClock).catch(()=>{});}
  });
  function swell(major=false){
    let triad=player?chordAt(player.song,(ctx.currentTime-player.origin)/player.seconds):[60,64,67];
    if(major&&(triad[1]-triad[0]+12)%12===3){
      const root=triad[1];triad=[root,root+4,root+7];
    }
    for(const n of triad){partial(freq(n),.063,0,.24,1.5);partial(freq(n+12),.030,.12,.32,1.6);}
  }
  function clipAudio(){
    unlock();
    const sink=ctx.createMediaStreamDestination(),level=master.gain;
    const position=selected.recording?(rec?.currentTime||0):player?
      ((ctx.currentTime-player.origin)/player.seconds)%selected.beats:0;
    const wasMuted=muted;
    filming=true;muted=false;audioSession();stop();master.connect(sink);
    // Prime a previously disabled recording inside the original iOS tap.
    if(selected.recording&&(!rec||rec.paused))playRecording(selected,0);
    function start(){
      const now=ctx.currentTime;
      level.cancelScheduledValues(now);level.setValueAtTime(0,now);
      level.linearRampToValueAtTime(.74,now+.6);level.setValueAtTime(.74,now+23);
      level.linearRampToValueAtTime(0,now+25);
      if(selected.recording){
        playRecording(selected,0);
        if(recGain){recGain.gain.cancelScheduledValues(now);recGain.gain.setValueAtTime(recLevels[volume],now);}
      }else begin(selected,selected.chorusBeat);
    }
    function finish(){
      master.disconnect(sink);stop();recTicket++;rec?.pause();
      level.cancelScheduledValues(ctx.currentTime);level.setValueAtTime(0,ctx.currentTime);
    }
    function restore(){
      filming=false;muted=wasMuted;
      level.setTargetAtTime(muted?0:.74,ctx.currentTime,.04);
      if(muted)sessionAudio?.pause();
      if(!enabled)return;
      if(selected.recording)playRecording(selected,position);
      else begin(selected,Math.max(0,Math.floor(position)));
    }
    return {stream:sink.stream,start,finish,restore};
  }
  return {clipAudio,unlock,note:tapNote,ring:(m,k)=>rawNote(m,k,0,.28),pad,reaction,swell,flush,ios,carols,recordings,credit,
    get muted(){return muted;},get enabled(){return enabled;},get volume(){return volume;},get selected(){return selected;},
    get inChorus(){return !!player?.callback;},get recTime(){return rec&&!rec.paused?rec.currentTime:null;},get playing(){return !!player||!!(rec&&!rec.paused);},get beatSeconds(){return player?.seconds||60/(selected.tempo||(carols.find(c=>c.id===selected.carol)||defaultCarol).tempo);},
    get clock(){return ctx?.state==='running'?ctx.currentTime:performance.now()/1000;},
    nextBeat(){if(!player)return this.clock;const p=player;return p.origin+Math.ceil((this.clock-p.origin)/p.seconds)*p.seconds;},
    chorus(callback){const song=!enabled?defaultCarol:selected.recording?(carols.find(c=>c.id===selected.carol)||defaultCarol):selected;begin(song,song.chorusBeat,callback);return (song.beats-song.chorusBeat)*60/song.tempo;},
    endChorus(){if(player?.callback)endChorus();},
    lights(){partial(168,.13,0,.06,.68,'sine',63);swell(true);[72,76,79,84].forEach((n,i)=>tapNote(n,'flake',.24+i*.13,.48));},
    toggleMute(){muted=!muted;save();if(ctx)master.gain.setTargetAtTime(muted?0:.74,ctx.currentTime,.025);
      if(muted)sessionAudio?.pause();else audioSession();return muted;},
    select(id){const song=songs.find(c=>c.id===id);enabled=!!song;if(song)selected=song;save();
      if(!enabled||!song.recording)pauseRecording();if(enabled&&song.recording&&!player&&!ctx)return;
      if(ctx&&enabled)begin(selected);else stop();},
    stepVolume(){volume=(volume+1)%levels.length;save();if(rec&&!rec.paused){if(recGain)recGain.gain.setTargetAtTime(recLevels[volume],ctx.currentTime,.12);else rec.volume=recLevels[volume];}if(player){player.channel.gain.cancelScheduledValues(ctx.currentTime);player.channel.gain.setTargetAtTime(levels[volume],ctx.currentTime,.12);}return volume;},
    brush(height){if(!ctx||ctx.currentTime-lastBrush<.075)return;lastBrush=ctx.currentTime;const hz=freq(60+Math.max(0,Math.min(1,height))*19);partial(hz,.028,0,.04,.19,'sine',hz*1.09);},
    ambience(t,near,zoom){if(!ctx||ctx.state!=='running'||t-lastAmbience<.12)return;lastAmbience=t;wind.gain.setTargetAtTime(.012+.018*zoom+.004*Math.sin(t*.4),ctx.currentTime,.5);
      fire.gain.setTargetAtTime(near*.27,ctx.currentTime,.35);if(t>nextBell){nextBell=t+12+Math.random()*14;for(let i=0;i<3;i++)tapNote(86+i%2*3,'bell',i*.16,.09+.08*zoom);}}
  };
}
