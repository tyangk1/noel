import {group,oval,cord,lathe,ring,felt,gold,batch} from './craft.js';

const wool=[felt(0xb73544),felt(0x29765c),felt(0xffe8c8)];
const ivory=wool[2],twig=felt(0x995637);

export function cap(p,elf=false){
  const g=group(p),cloth=wool[elf?1:0];
  lathe(g,cloth,[[.34,0],[.33,.08],[.28,.18],[.19,.28],[.10,.35],[.035,.38]]);
  oval(g,elf?gold:ivory,.08,.37,.02,.066);
  oval(g,elf?wool[0]:ivory,0,.032,0,.357,.069,.32);
  if(elf)for(const s of [-1,1])oval(g,gold,s*.18,.052,.276,.025);
  return g;
}
export function antlers(p){
  const g=group(p);
  cord(g,wool[0],[[-.32,-.12,0],[-.24,.015,0],[0,.065,0],[.24,.015,0],[.32,-.12,0]],.028);
  for(const s of [-1,1]){
    cord(g,twig,[[s*.21,.02,0],[s*.3,.17,0],[s*.30,.32,-.02],[s*.37,.43,-.01]],.034);
    cord(g,twig,[[s*.29,.17,0],[s*.43,.23,.01],[s*.48,.31,.02]],.028);
    cord(g,twig,[[s*.31,.30,0],[s*.23,.40,.02]],.025);
    oval(g,ivory,s*.37,.43,-.01,.032);
    oval(g,wool[0],s*.20,.053,.02,.041);
  }
  return g;
}
export function scarf(p,colour){
  const g=group(p),cloth=wool[colour],stripe=colour===2?wool[0]:ivory;
  oval(g,cloth,0,0,0,.34,.083,.31);
  const tail=group(g,.235,-.10,.263);tail.rotation.z=.32;
  oval(tail,cloth,0,-.045,0,.088,.195,.047);
  for(const y of [-.125,-.164])oval(tail,stripe,0,y,.016,.077,.012,.039);
  for(const x of [-.045,0,.045])oval(tail,cloth,x,-.218,.004,.012,.044,.018);
  return g;
}
export function bow(p,m){
  for(const s of [-1,1]){
    oval(p,m,s*.105,.027,0,.115,.077,.045).rotation.z=s*.35;
    oval(p,m,s*.071,-.065,-.01,.047,.091,.024).rotation.z=-s*.38;
  }
  oval(p,gold,0,0,.032,.047,.054,.04);
}
export function sack(p){
  const g=group(p,.36,.29,-.14),linen=felt(0x966644);
  oval(g,linen,0,.01,0,.24,.31,.20);
  lathe(g,linen,[[.12,.20],[.058,.26],[.132,.33]]);
  oval(g,gold,0,.252,0,.089,.021,.086);
  for(const s of [-1,1])ring(g,wool[0],s*.042,.25,.085,.045,.011).scale.y=.57;
  return g;
}
// Build each garment once. A shared look uses exactly the same animated mount.
export function fitting(){
  const slots=new Map();
  return (name,choice,make,finish)=>{
    let slot=slots.get(name);
    if(!slot){slot=new Map();slots.set(name,slot);}
    if(!slot.has(choice)){
      const model=make();
      if(model){batch(model);finish?.(model);}
      slot.set(choice,model);
    }
    for(const [key,model] of slot)if(model)model.visible=key===choice;
  };
}
