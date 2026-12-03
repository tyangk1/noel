import {icon} from './icons.js';

export function guidance({setCategory,category,branch,finale}){
  let stop;
  return function play(first=false){
    if(first){try{if(localStorage.getItem('noel-guide-r4b'))return;}catch{}}
    stop?.();
    try{localStorage.setItem('noel-guide-r4b','1');}catch{}
    const previous=category();setCategory('ornaments');
    const layer=document.createElement('div');layer.id='guide';layer.setAttribute('aria-label','Dismiss gesture guide');
    document.querySelector('main').append(layer);
    const hand='<svg viewBox="0 0 60 72" aria-hidden="true"><path d="M19 40V10q0-8 7-7 4 1 4 7v23-8q1-7 7-4l2 4q2-6 7-3l2 5q7-3 9 5l-1 16q-2 12-8 19H25q-2-8-9-14L5 40q-4-8 3-9 3-1 11 9Z"/></svg>';
    const sprite=(cls,art)=>{const el=document.createElement('i');el.className=cls;el.innerHTML=art;layer.append(el);return el;};
    const palm=sprite('palm',hand),second=sprite('palm',hand);
    const globe=sprite('sample-bauble',''),parcel=sprite('sample-gift',icon('props'));
    const center=el=>{const b=el.getBoundingClientRect();return [b.x+b.width/2,b.y+b.height/2];};
    const move=(el,x,y,opacity)=>{el.style.left=x+'px';el.style.top=y+'px';el.style.opacity=opacity;};
    let elapsed=0,last=performance.now(),raf;
    function frame(t){
      elapsed+=Math.min(80,t-last);last=t;
      const phase=Math.floor(elapsed/2300),f=Math.min(1,(elapsed%2300)/1800),k=f*f*(3-2*f);
      if(phase>=3){stop();return;}
      const start=center(document.querySelector('[data-action="bauble"]')),end=branch();
      const x=start[0]+(end.x-start[0])*k,y=start[1]+(end.y-start[1])*k;
      const anchor=finale.hidden?center(document.querySelector('[data-action="camera"]')||document.querySelector('#actions button:last-child')):center(finale);
      if(finale.hidden)anchor[1]=document.querySelector('#actions').getBoundingClientRect().top+22;
      move(globe,x,y,phase===0?1:0);
      move(parcel,...anchor,phase===2?1:0);
      if(phase===0){move(palm,x+6,y+5,.9);second.style.opacity=0;}
      if(phase===1){move(palm,end.x+20+42*k,end.y-35*k,.88);move(second,end.x-20-42*k,end.y+35*k,.88);second.style.transform='scaleX(-1) rotate(-24deg)';}
      if(phase===2){move(palm,anchor[0]+8,anchor[1]+6+32*(1-k),.9);second.style.opacity=0;}
      raf=requestAnimationFrame(frame);
    }
    stop=()=>{cancelAnimationFrame(raf);layer.remove();setCategory(previous);stop=null;};
    layer.addEventListener('click',()=>stop?.(),{once:true});raf=requestAnimationFrame(frame);
  };
}
