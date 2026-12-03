// The live transport and the offline score review use the same instrument graph.
export const frequency=m=>440*2**((m-69)/12);
export function noiseBuffer(ctx,seconds,decay=0){
  const buffer=ctx.createBuffer(decay?2:1,Math.ceil(ctx.sampleRate*seconds),ctx.sampleRate);
  for(let c=0;c<buffer.numberOfChannels;c++){
    const data=buffer.getChannelData(c);
    for(let i=0;i<data.length;i++)data[i]=(Math.random()*2-1)*(1-i/data.length)**decay;
  }
  return buffer;
}
export function mixer(ctx){
  const bus=ctx.createGain(),master=ctx.createGain(),comp=ctx.createDynamicsCompressor();
  const reverb=ctx.createConvolver(),wet=ctx.createGain();
  comp.threshold.value=-18;comp.knee.value=10;comp.ratio.value=4;master.gain.value=.74;
  reverb.buffer=noiseBuffer(ctx,2.2,3);wet.gain.value=.19;
  bus.connect(reverb).connect(wet).connect(comp);bus.connect(comp).connect(master).connect(ctx.destination);
  return {bus,master};
}
export function arrangement(ctx,out){
  const bells=noiseBuffer(ctx,.24),felt=ctx.createBiquadFilter(),jingle=ctx.createBiquadFilter();
  felt.type='lowpass';felt.frequency.value=1050;felt.Q.value=.45;felt.connect(out);
  jingle.type='highpass';jingle.frequency.value=5900;jingle.connect(out);
  function strike(hz,time,attack,release,gain,type='sine',dest=out,cents=0,hold=0){
    const source=ctx.createOscillator(),env=ctx.createGain();source.type=type;
    source.frequency.value=hz;source.detune.value=cents;
    envelope(source,env,time,attack,release,gain,dest,hold);
  }
  function envelope(source,env,time,attack,release,gain,dest,hold=0){
    env.gain.setValueAtTime(.00001,time);env.gain.exponentialRampToValueAtTime(gain,time+attack);
    if(hold)env.gain.exponentialRampToValueAtTime(gain*.77,time+attack+hold);
    env.gain.exponentialRampToValueAtTime(.00001,time+attack+hold+release);
    source.connect(env).connect(dest);source.start(time);source.stop(time+attack+hold+release+.003);
    source.onended=()=>{source.disconnect();env.disconnect();};
  }
  return function render(event,time,seconds){
    const hz=frequency(event.midi),duration=event.length*seconds;
    switch(event.voice){
      case 'melody':
        strike(hz,time,.014,Math.min(1.8,.68+duration),.115);
        strike(hz*2.76,time,.009,.46,.024);strike(hz*5.43,time,.007,.22,.009);break;
      case 'chords':
        const attack=Math.min(.30,duration*.34);
        for(const detune of [-5,5])strike(hz,time,attack,.42,.012,'sawtooth',felt,detune,duration-attack);
        break;
      case 'bass':strike(hz,time,.012,Math.min(1.4,duration+.18),.10);strike(hz*2,time,.008,.32,.031);strike(hz*3,time,.01,.18,.009);break;
      case 'counter':strike(hz,time,.009,.65,.030);strike(hz*3.97,time,.007,.25,.008);break;
      case 'bells':{
        const source=ctx.createBufferSource();source.buffer=bells;
        envelope(source,ctx.createGain(),time,.006,.16,.072,jingle);
        strike(3920,time+.026,.004,.10,.006);break;
      }
    }
  };
}
export function chordAt(song,beat){
  const local=((beat%song.beats)+song.beats)%song.beats;
  return song.harmony.findLast(bar=>bar.start<=local).tones;
}
export function harmonize(midi,tones,lift=0){
  const register=[];
  for(let m=48;m<=92;m++)if(tones.some(n=>(m-n)%12===0))register.push(m);
  const nearest=register.reduce((a,b)=>Math.abs(a-midi)<=Math.abs(b-midi)?a:b);
  return register[Math.min(register.length-1,register.indexOf(nearest)+lift)];
}
