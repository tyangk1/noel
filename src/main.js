import {createScene,setLightsOn,wakeSanta,showGift,snowOutside} from './scene.js';

createScene(document.querySelector('canvas'));
let festive=false,snowing=false;
window.addEventListener('keydown',event=>{
  if(event.repeat || event.altKey || event.ctrlKey || event.metaKey)return;
  switch(event.key){
    case '1': setLightsOn(festive=!festive);break;
    case '2': wakeSanta();break;
    case '3': showGift();break;
    case '4': snowOutside(snowing=!snowing);break;
  }
});
