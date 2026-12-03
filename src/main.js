import {createScene,setNight,setLightsOn,wakeSanta,showGift,snowOutside,focusOn,getPlacedTreeItems} from './scene.js';
import {performanceFor} from './performance.js';
import {interfaceFor} from './interface.js';
import {state,serialize,deserialize,applyState} from './state.js';
const app=createScene(document.querySelector('#world'));app.performance=performanceFor(app);
const ui=interfaceFor(app);
window.noel={setNight,setLightsOn,wakeSanta,showGift,snowOutside,focusOn,getPlacedTreeItems,serialize,deserialize,applyState};
if(new URLSearchParams(location.search).has('debug')){
  window.review={app,ui,state};let lights=false,flakes=false;
  window.addEventListener('keydown',e=>{
    if(document.body.classList.contains('clip-open')||e.repeat||e.altKey||e.ctrlKey||e.metaKey)return;
    if(e.key==='1')setLightsOn(lights=!lights);
    if(e.key==='2')wakeSanta();if(e.key==='3')showGift();if(e.key==='4')snowOutside(flakes=!flakes);
    if(e.key==='Enter')ui.enter(true);
  });
}
