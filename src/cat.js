import * as T from 'three';
import { group, mesh, oval, cord, felt, matte, batch } from './craft.js';

import {cap,antlers,scarf,bow,fitting} from './accessories.js';
export function createCat(p){
  const root=group(p),fixed=group(root),fur=felt(0xd69459),cream=felt(0xffdfb4),stripe=felt(0x98603f),dark=matte(0x50312f);
  oval(fixed,fur,0,.13,0,.244,.157,.16);
  oval(fixed,cream,.083,.062,.091,.154,.061,.09);
  const ears=group();const head=group(fixed,-.132,.205,.077);head.rotation.z=-.18;
  oval(head,fur,0,0,0,.163,.139,.129);
  for(const sign of [-1,1]){
    const ear=new T.Shape();ear.moveTo(-.058,0);ear.quadraticCurveTo(-.042,.065,-.008,.118);
    ear.quadraticCurveTo(.006,.134,.018,.112);ear.lineTo(.060,0);ear.closePath();
    for(const [mat,s,z] of [[fur,1,.006],[matte(0xe3a097),.58,.049]]){
      const e=mesh(ears,new T.ExtrudeGeometry(ear,{depth:.018,bevelThickness:.011,bevelSize:.009,bevelSegments:3}),mat,sign*.093,.077,z);
      e.scale.setScalar(s);e.rotation.z=-sign*.22;
    }
    oval(head,cream,sign*.037,-.032,.115,.048,.035,.024);
    cord(head,dark,[[sign*.039,.013,.124],[sign*.064,.003,.12],[sign*.087,.014,.111]],.006,10);
    for(let k=0;k<2;k++) cord(head,cream,[[sign*.076,-.035-k*.011,.121],[sign*.14,-.027-k*.021,.125],[sign*.176,-.018-k*.03,.119]],.0025,8,5);
  }
  oval(head,matte(0xb77b73),0,-.022,.143,.016,.011,.008);
  for(let i=-1;i<=1;i++) oval(head,stripe,.033*i,.081,.097,.009,.03,.007).rotation.z=-.18*i;
  for(let i=0;i<3;i++) cord(fixed,stripe,[[.012+i*.056,.276-i*.008,-.032],[.028+i*.058,.277-i*.013,.009],[.061+i*.053,.252-i*.014,.078]],.012,12);
  batch(fixed);head.add(ears);batch(ears);
  const tail=group(root,.154,.098,-.028);
  cord(tail,fur,[[0,.07,0],[.107,.035,.062],[.11,-.012,.166],[.012,-.037,.218],[-.099,-.035,.215]],.052,28,12);
  oval(tail,cream,-.105,-.034,.214,.061,.05,.051);
  batch(tail);
  let stirAt=-5;
  const fit=fitting(),bowColours=[null,felt(0xc03c4b),felt(0x2e8d76),felt(0xdca853)];
  function dress(bits,finish){
    fit('bow',bits&3,()=>{
      if(!(bits&3))return;
      const g=group(head,.045,-.097,.10);g.scale.setScalar(.41);bow(g,bowColours[bits&3]);return g;
    },finish);
    fit('hat',bits&4,()=>{if(!(bits&4))return;const g=cap(head);g.position.set(-.025,.11,0);g.scale.setScalar(.34);g.rotation.z=.24;return g;},finish);
    fit('antlers',bits&8,()=>{if(!(bits&8))return;const g=antlers(head);g.scale.setScalar(.46);g.position.y=.13;return g;},finish);
    fit('scarf',bits&16,()=>{if(!(bits&16))return;const g=scarf(head,1);g.position.set(.008,-.086,.012);g.scale.setScalar(.43);return g;},finish);
  }
  return {root,dress,stir(t){stirAt=t;},update(t){const age=Math.max(0,t-stirAt),f=Math.min(1,age/1.16);fixed.rotation.z=Math.PI*2*f;ears.rotation.z=.29*(1-f)*Math.sin(age*32);tail.rotation.y=.115*Math.sin(t*1.12);fixed.scale.y=1+.012*Math.sin(t*1.7);}};
}
