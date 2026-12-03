// Traditional melodies in movable scale degrees. A suffix gives the duration in beats.
// Each bar has its harmony alongside it, including pickups and the shortened last bar.
const intervals=[0,2,4,5,7,9,11];
const triads={I:[0,4,7],IV:[5,9,0],V:[7,11,2],ii:[2,5,9],vi:[9,0,4],iii:[4,7,11]};
function arrange(id,name,vi,key,tonic,tempo,upbeat,verse,chorus){
  const melody=[],bass=[],chords=[],counter=[],bells=[],harmony=[];
  let beat=0,chorusBeat=0;
  for(const [section,score] of [verse,chorus].entries()){
    if(section)chorusBeat=beat;
    for(const bar of score.trim().split('|')){
      const [symbol,...tokens]=bar.trim().split(/\s+/),start=beat;
      for(const token of tokens){
        const [degree,length=1]=token.split(':').map(Number);
        const index=degree-1,offset=intervals[((index%7)+7)%7]+12*Math.floor(index/7);
        melody.push([tonic+offset,beat,length]);beat+=length;
      }
      const duration=beat-start,tones=triads[symbol].map(pc=>tonic+pc);
      harmony.push({start,tones});
      for(const n of tones)chords.push([n,start,duration]);
      const root=tones[0]-24;
      bass.push([root,start,Math.min(duration,upbeat?1.25:2.5)]);
      if(duration>=3)bass.push([root+7,start+2,Math.min(1.5,duration-2)]);
      if(section&&duration>=2)counter.push([tones[2]+12,start+duration-1,.5],[tones[1]+12,start+duration-.5,.5]);
      if(upbeat)for(let b=start;b<beat;b++)bells.push([0,b,.18]);
    }
  }
  const events=Object.entries({melody,bass,chords,counter,bells}).flatMap(([voice,track])=>
    track.map(([midi,start,length])=>({voice,midi,start,length}))).sort((a,b)=>a.start-b.start);
  return {id,name,vi,key,tempo,melody,bass,chords,harmony,events,beats:beat,chorusBeat};
}

const wishA='V 5 | I 8 8:.5 9:.5 8:.5 7:.5 | IV 6 6 6 | ii 9 9:.5 10:.5 9:.5 8:.5 | V 7 5 5 | iii 10 10:.5 11:.5 10:.5 9:.5 | vi 8 6 5:.5 5:.5 | IV 6 9 7 | I 8:2';
const wishB='V 5 | I 8 8 8 | V 7:2 7 | I 8 7 6 | V 5:2 5 | IV 6 9 9 | I 8:2 8 | V 7 6 7 | I 8:2';
const deckA='I 5:1.5 4:.5 3 2 | I 1 2 3 1 | V 2:.5 3:.5 4:.5 2:.5 3:1.5 2:.5 | I 1 0 1:2';
const deckB='V 2:1.5 3:.5 4 2 | I 3:1.5 4:.5 5 2 | I 3:.5 4:.5 5 6:.5 7:.5 8 | V 7 6 5:2 | I 5:1.5 4:.5 3 2 | I 1 2 3 1 | IV 6:.5 6:.5 6:.5 6:.5 5:1.5 4:.5 | I 3 2 1:2';
const firA='V 5 | I 8:1.5 8:.5 8 | I 9 10:1.5 10:.5 | V 10 9 10 | I 11:1.5 7:.5 9 | I 8:2';
const firB='I 12:.5 12:.5 | V 10:.5 13:.5 12:1.5 12:.5 | I 11:.5 11:.5 11:1.5 11:.5 | V 9:.5 12:.5 11:1.5 11:.5 | I 10:.5 10:.5 10:2';
const silentA='I 5:1.5 6:.5 5 | I 3:3 | I 5:1.5 6:.5 5 | I 3:3 | V 9:2 9 | V 7:3 | I 8:2 8 | I 5:3';
const silentB='IV 6:2 6 | IV 8:1.5 7:.5 6 | I 5:1.5 6:.5 5 | I 3:3';
export const carols=[
  arrange('jingle','Jingle Bells','Tiếng chuông ngân','C',60,138,true,
    'I -2 3 2 1 | I -2:3 -2:.5 -2:.5 | I -2 3 2 1 | IV -1:3 -1 | IV -1 4 3 2 | V 0:3 5 | V 5 5 4 2 | I 3:3 -2 | I -2 3 2 1 | I -2:3 -2 | I -2 3 2 1 | IV -1:3 -1 | IV -1 4 3 2 | V 5 5 5 5 | V 6 5 4 2 | I 1:4',
    'I 3 3 3:2 | I 3 3 3:2 | I 3 5 1:1.5 2:.5 | I 3:4 | IV 4 4 4:1.5 4:.5 | I 4 3 3 3:.5 3:.5 | V 3 2 2 3 | V 2:2 5:2 | I 3 3 3:2 | I 3 3 3:2 | I 3 5 1:1.5 2:.5 | I 3:4 | IV 4 4 4:1.5 4:.5 | I 4 3 3 3:.5 3:.5 | V 5 5 4 2 | I 1:4'),
  arrange('wish','We Wish You a Merry Christmas','Chúc mừng Giáng sinh','F',53,114,true,wishA+' | '+wishA,wishB),
  arrange('deck','Deck the Halls','Trang hoàng đón Noel','G',55,116,true,deckA+' | '+deckA,deckB),
  arrange('fir','O Christmas Tree','Ôi cây thông xanh','F',53,86,false,firA+' | '+firA,firB+' | '+firA),
  arrange('silent','Silent Night','Đêm thánh vô cùng','C',60,78,false,silentA,
    silentB+' | '+silentB+' | V 9:2 9 | V 11:1.5 9:.5 7 | I 8:3 | I 10:3 | I 8 5 3 | V 5:1.5 4:.5 2 | I 1:3 | I 1:3')
];
export const defaultCarol=carols[0];
