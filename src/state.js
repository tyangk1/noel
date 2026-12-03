import {kinds,family,palette} from './catalog.js';

import {sizeSteps} from './scale.js';

const version=6;
const empty=()=>({v:version,items:[],strokes:[],paint:{},looks:{},night:true});
export const state=empty();
const listeners=new Set(), past=[], future=[];
export let viewing=false;
export let recipient='';
export function cleanRecipient(value){
  return Array.from(String(value||'').normalize('NFC')
    .replace(/<[^>]*>/gu,' ').replace(/\S*(?:[:/@.]|www\.)\S*/giu,' ')
    .replace(/[^\p{L}\p{M}\p{N} '’-]/gu,' ').replace(/\s+/gu,' ').trim()).slice(0,24).join('').trim();
}
const storage='noel-village-2';
export const onChange=fn=>(listeners.add(fn),()=>listeners.delete(fn));
export const canUndo=()=>past.length>0;
export const canRedo=()=>future.length>0;
export const getPlacedTreeItems=id=>state.items.filter(item=>item.parent===id);

// Signed centimetres, unit normals in signed bytes, shared surface-name dictionary.
export function serialize(value=state){
  const bytes=[], byte=n=>bytes.push(n&255), word=n=>{byte(n);byte(n>>8);};
  const ids=[...new Set([...value.items,...value.strokes].map(o=>o.parent).concat(Object.keys(value.paint),Object.keys(value.looks||{})))];
  const ref=new Map(ids.map((s,i)=>[s,i])), encoder=new TextEncoder();
  byte(version);byte(+value.night);word(ids.length);
  for(const id of ids){const chars=encoder.encode(id);byte(chars.length);bytes.push(...chars);}
  const pos=p=>p.forEach(n=>word(Math.round(n*100)));
  word(value.items.length);
  for(const o of value.items){
    word(o.id);byte(kinds.indexOf(o.kind));byte(o.colour+16*o.size);byte(o.rotation|(o.companion?128:0));
    byte(o.note??255);
    word(ref.get(o.parent));pos(o.position);o.normal.forEach(n=>byte(Math.round(n*127)));
  }
  word(value.strokes.length);
  for(const s of value.strokes){
    word(s.id??0);byte(kinds.indexOf(s.kind));byte(s.colour);word(ref.get(s.parent));word(s.points.length);s.points.forEach(pos);
  }
  word(Object.keys(value.paint).length);
  for(const [id,col] of Object.entries(value.paint)){word(ref.get(id));byte(col);}
  const looks=Object.entries(value.looks||{});word(looks.length);
  for(const [id,choice] of looks){word(ref.get(id));byte(choice);}
  let chars='';for(const b of bytes)chars+=String.fromCharCode(b);
  return btoa(chars).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');
}
// V2/V3 encoded an index into fixed world-space multipliers. Preserve the
// author's relative size choice on each host, including resized planted firs.
const legacySteps=[.65,.82,1,1.28,1.62].map(old=>
  sizeSteps.reduce((best,n,i)=>Math.abs(n-old)<Math.abs(sizeSteps[best]-old)?i:best,0));
export function deserialize(code){
  if(typeof code!=='string'||code.length>300000)throw Error('Invalid village');
  const data=atob(code.replaceAll('-','+').replaceAll('_','/'));let i=0;
  const byte=()=>{if(i>=data.length)throw Error('Incomplete village');return data.charCodeAt(i++);};
  const word=()=>byte()+(byte()<<8),signed=n=>n>32767?n-65536:n;
  const pos=()=>[signed(word())/100,signed(word())/100,signed(word())/100];
  const version=byte();if(![2,3,4,5,6].includes(version))throw Error('Unknown village');
  const v=empty();v.night=!!byte();const names=[];
  for(let n=word();n--;){const len=byte();names.push(new TextDecoder().decode(Uint8Array.from({length:len},byte)));}
  const parent=()=>{const s=names[word()];if(!s)throw Error('Unknown surface');return s;};
  const parents=new Map();
  for(let n=word();n--;){
    const id=word(),kind=kinds[byte()],cs=byte(),flags=byte(),rotation=version>=6?flags&127:flags;
    if(!['ornaments','props','toppers'].includes(family(kind))||!id||parents.has(id)||cs%16>=palette.length||(cs>>4)>4||rotation>11||v.items.length>=300)throw Error('Invalid item');
    const note=version>=3?byte():255;
    if(note!==255&&(note<48||note>96))throw Error('Invalid note');
    v.items.push({...(version>=6&&flags&128?{companion:true}:{}),...(note===255?{}:{note}),id,kind,colour:cs%16,size:version<4?legacySteps[cs>>4]:cs>>4,rotation,parent:parent(),position:pos(),normal:Array.from({length:3},()=>{const b=byte();return (b>127?b-256:b)/127;})});
    parents.set(id,v.items.at(-1).parent);
  }
  for(const [id,surface] of parents){
    const seen=new Set([id]);let host=surface;
    while(host.startsWith('@')){
      const next=Number(host.slice(1));
      if(!parents.has(next)||seen.has(next))throw Error('Invalid attachment');
      seen.add(next);host=parents.get(next);
    }
  }
  for(let n=word();n--;){
    const strokeId=version>=6?word():0,kind=kinds[byte()],colour=byte(),id=parent(),points=Array.from({length:word()},pos);
    if(!['lights','garlands','snow'].includes(family(kind))||kind==='eraser'||colour>=palette.length||points.length<2||v.items.length+v.strokes.length>=300)throw Error('Invalid stroke');
    v.strokes.push({id:strokeId,kind,colour,parent:id,points});
  }
  for(let n=word();n--;){const id=parent(),colour=byte();if(colour>=palette.length)throw Error('Invalid paint');v.paint[id]=colour;}
  if(version>=5)for(let n=word();n--;){
    const id=parent(),bits=byte();
    const host=id.startsWith('@')&&v.items.find(o=>'@'+o.id===id)?.kind;
    const tree=['square-fir','indoor-fir'].includes(id)||host==='pine';
    const scarf=(bits>>2&3)<3;
    const valid=(tree&&bits<8)||(id==='cat'&&bits<32)||(id==='santa'&&bits<64&&scarf)
      ||(host&&host.startsWith('snowman')&&bits<64&&scarf&&(bits&3)<3);
    if(!valid||Object.hasOwn(v.looks,id))throw Error('Invalid appearance');
    v.looks[id]=bits;
  }
  if(i!==data.length)throw Error('Trailing village data');
  return v;
}
function notify(){
  try{if(!viewing)localStorage.setItem(storage,serialize());}catch{}
  listeners.forEach(fn=>fn(state));
}
export function applyState(value){
  const next=typeof value==='string'?deserialize(value):deserialize(serialize(value));
  Object.assign(state,next);past.length=future.length=0;notify();
}
export function edit(fn){
  const before=serialize();fn(state);if(before===serialize())return;
  past.push(before);if(past.length>75)past.shift();future.length=0;notify();
}
function restore(from,to){if(from.length){to.push(serialize());Object.assign(state,deserialize(from.pop()));notify();}}
export const undo=()=>restore(past,future), redo=()=>restore(future,past);
export const clear=()=>edit(s=>Object.assign(s,empty(),{night:s.night}));
export const setNight=night=>edit(s=>{s.night=!!night;});
const archiveKey='noel-village-archive';
export function archivedVillages(){
  if(viewing)return [];
  return JSON.parse(localStorage.getItem(archiveKey)||'[]');
}
export function switchVillage(entry){
  if(viewing)return false;
  const archive=archivedVillages();
  if(entry&&!archive.some(row=>row.code===entry.code&&row.date===entry.date))return false;
  if(entry)deserialize(entry.code);
  const next=entry?.code??serialize(empty()),current=serialize();
  const previous=archive.filter(row=>!entry||row.code!==entry.code||row.date!==entry.date);
  previous.unshift({date:Date.now(),count:state.items.length+state.strokes.length,code:current});
  localStorage.setItem(archiveKey,JSON.stringify(previous.slice(0,3)));
  try{localStorage.setItem(storage,next);}
  catch(error){localStorage.setItem(archiveKey,JSON.stringify(archive));throw error;}
  return true;
}
export function shareCode(){
  let strokes=state.strokes;
  let code=serialize();
  while(code.length+3>6000 && strokes.some(s=>s.points.length>2)){
    strokes=strokes.map(s=>({...s,points:s.points.filter((_,i,a)=>i%2===0||i===a.length-1)}));
    code=serialize({...state,strokes});
  }
  return code;
}
try{if(location.hash.startsWith('#t=')){
  const hash=new URLSearchParams(location.hash.slice(1));
  Object.assign(state,deserialize(hash.get('t')));recipient=cleanRecipient(hash.get('to'));viewing=true;
}}catch{}
try{const saved=!viewing&&localStorage.getItem(storage);if(saved)Object.assign(state,deserialize(saved));}catch{}
