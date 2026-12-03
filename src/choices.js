import {edit,state} from './state.js';
import {icon} from './icons.js';

const tree=['classic','frosted','pink','golden'];
const colours=['#ab384c','#4c916e','#f6e7d5'];
// Bit zero in an old village restores its original model.
const layouts={
  tree:[['tree-style',0,3,tree,['#497554','#deedf1','#e7aac1','#dfb55c']],['fullness',2,1,['full','slim']]],
  santa:[['hat',0,3,['classic-hat','elf','antlers','none']],['scarf',2,3,['red','green','striped'],colours],['glasses',4,1],['sack',5,1]],
  cat:[['bow',0,3,['none','red','green','gold'],[null,...colours.slice(0,2),'#d7b260']],['classic-hat',2,1],['antlers',3,1],['scarf',4,1]],
  snowman:[['hat',0,3,['top-hat','beanie','classic-hat']],['scarf',2,3,['base','green','cream'],colours],['nose',4,1,['carrot','button']],['arms',5,1]]
};
export function choices(panel,button,target,type){
  const rows=[];
  for(const [field,shift,mask,options,tints] of layouts[type]){
    const row=document.createElement('div');row.className='fit-row';panel.append(row);
    const label=document.createElement('i');label.innerHTML=icon(field);row.append(label);
    for(const [i,name] of (options||[field]).entries()){
      const b=button(row,options?field+'-'+name:field,()=>{
        edit(s=>{
          const before=s.looks[target]||0;
          const next=options?(before&~(mask<<shift))|(i<<shift):before^(1<<shift);
          if(next)s.looks[target]=next;else delete s.looks[target];
        });refresh();
      },options?(field==='tree-style'?'tree-style':tints&&name!=='none'?field:name):field);
      if(tints?.[i])b.style.setProperty('--thread',tints[i]);
      rows.push({b,i,shift,mask,options,field});
    }
  }
  function refresh(){
    for(const {b,i,shift,mask,options,field} of rows){
      const val=((state.looks[target]||0)>>shift)&mask;
      b.setAttribute('aria-pressed',options?i===val:field==='arms'||field==='glasses'?!val:!!val);
    }
  }
  refresh();return refresh;
}
