import {advent} from './catalog.js';
import {doors,season} from './discoveries.js';

export function calendar(panel,button,thumb,collect){
  const day=season(),grid=document.createElement('div');grid.className='door-grid';panel.append(grid);
  for(const [i,kind] of advent.entries()){
    const d=i+1,b=button(grid,'door-'+d,()=>{
      if(season()<d||b.classList.contains('opening'))return;
      doors.add(i);b.classList.add('opening');b.setAttribute('aria-pressed','true');
      setTimeout(()=>{if(b.isConnected)collect(kind);},420);
    },null);
    b.disabled=d>day;if(d===day)b.setAttribute('aria-current','date');
    b.append(thumb(kind));const leaf=document.createElement('span');leaf.textContent=d;b.append(leaf);
    b.setAttribute('aria-pressed',doors.has(i));
  }
}
