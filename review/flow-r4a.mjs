import assert from 'node:assert/strict';
import {tmpdir} from 'node:os';
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';

// Generated with edb50e1's serializer: five size steps, notes, topper and a wire.
const legacy='AwEBAApzcXVhcmUtZmlyFAABAAAAADwAAKn_ZAAwAJEsPQIABRMAPQAAGABwAFwAICx7AwABKgA-AADP_3sATQC8LGsEAAoxAD8AADwAhwA_AFcsXAUABkAAQAAA-_-SAFIA-Cx_BgAAAwBBAADE_54AMgCeLFEHAAUaADwAACAAqQBDADcscwgAASEAPQAA5_-1AEEA0ix2CQAKMAA-AAA2AMAAJgBnLEoKAAZDAD8AAAgAzAA9ABEsfgsAAAoAQAAA3P_XACwAsCxiDAAFEQBBAAAgAOMAKwBMLGYNAAEgADwAAPf_7gAwAOksfQ4ACjMAPQAA2v_6ABgAlSxFDwAGSgA-AAANAAUBJgApLHgQAAABAD8AAO__EQEgAMQscBEABRAAQAAAGAAcARYAXixWEgABIwBBAAAAACgBHAACLH8TAAo6ADwAAO__MwEQAKQsWBQAFyAAPAAAAAB0AQAAAH8AAQAOAAAACACp_2QAMAAYAHAAXADP_3sATQA8AIcAPwD7_5IAUgDE_54AMgAgAKkAQwDn_7UAQQAAAA';

export async function reviewScale({page,url,dir,press,focus,fold,waitFrames,errors,freshPage}){
  const idle=()=>page.waitForFunction(()=>!review.app.nav.flying);
  const count=()=>page.evaluate(()=>review.state.items.length);
  async function shot(name){
    await waitFrames(2);
    const path=dir+'r4a-'+name+'.png';
    const image=await page.screenshot();
    assert.equal(await page.evaluate(()=>review.app.renderer.getContext().isContextLost()),false);
    assert.deepEqual(errors,[]);await writeFile(path,image);console.log(name);
  }
  await page.goto(url);await page.waitForSelector('body.ready');
  await page.keyboard.press('Enter');await idle();await shot('1-overview');
  await focus('square-fir');await press('ornaments');
  async function batch(kind,colour){
    await press(kind);await press('swatch-'+colour);await press('auto-sprinkle');
  }
  await batch('bauble',0);assert.equal(await count(),12);
  await press('undo');assert.equal(await count(),0);await press('redo');assert.equal(await count(),12);
  await batch('onion',10);await batch('cane',3);
  await fold();
  await page.evaluate(()=>{
    const {app,ui}=review,s=app.village.surfaces.get('square-fir'),e=app.editor;
    function branch(a,y){
      const r=s.radiusAt(y,a),p=ui.pointOnScreen(s.anchor.localToWorld(app.nav.focus.clone().set(r*Math.sin(a),y,r*Math.cos(a))));
      return e.hit(p.x,p.y);
    }
    for(let i=0;i<32;i++){const h=branch(-1.35+i*.083,1.72+.17*i/31-.13*Math.sin(i*Math.PI/31));if(h?.surface===s)e.brush('warm',3,h);}
    e.finishBrush();
    for(const kind of ['bird','bell','cookie','goldStar']){
      let placed=false;
      for(let j=0;j<24&&!placed;j++)placed=e.place(kind,kind==='bird'?0:10,branch(-.92+(j%7)*.27,1.51+.25*(j%6)));
      if(!placed)throw Error('Failed to place '+kind);
    }
  });
  assert.equal(await count(),40);
  assert.equal(await page.evaluate(()=>review.state.strokes.length),1);
  await shot('2-tree-40');
  await press('ornaments');
  async function turn(yaw,zoom=1){
    await page.evaluate(([yaw,zoom])=>{
      const {nav}=review.app;
      nav.focusOn(nav.focus.clone(),nav.distance*zoom,{yaw,pitch:.19,duration:.12});
    },[yaw,zoom]);await idle();
  }
  for(const [kind,colour,yaw] of [['glitter',3,1.1],['bell',10,2.2],['parcel',0,3.1],['bird',1,-1.9],['matte',2,-.8]]){
    await turn(yaw);await batch(kind,colour);
  }
  await turn(-.2,1.10);
  await fold();assert.equal(await count(),100);await shot('3-tree-full');
  await focus('cottage');await page.waitForFunction(()=>!review.app.village.cottage.front.visible);
  await shot('5-cottage');
  await page.evaluate(()=>{
    const {app}=review,e=app.editor,up=app.nav.focus.clone().set(0,1,0);
    function hang(parent){
      const surface=app.village.surfaces.get(parent);
      const h={surface,normal:up,point:surface.anchor.localToWorld(up.clone().set(0,surface.tip/2,.3))};
      if(!e.place('bauble',3,h)||e.place('bauble',3,h))throw Error('Drop or overlap handling on '+parent);
      return review.state.items.at(-1).id;
    }
    function globeWidth(id){
      let width;
      app.scene.traverse(mesh=>{
        if(mesh.geometry?.type!=='SphereGeometry'||!mesh.userData.ids?.includes(id))return;
        const matrix=mesh.matrixWorld.clone();
        mesh.getMatrixAt(mesh.userData.ids.indexOf(id),matrix);
        width=2*up.clone().setFromMatrixScale(matrix.premultiply(mesh.matrixWorld)).x;
      });
      if(!width)throw Error('Missing rendered bauble');
      return width;
    }
    const indoor=globeWidth(hang('indoor-fir'));
    if(Math.abs(indoor-2.76/14)>.016)throw Error('Indoor bauble diameter '+indoor);
    e.place('pine',4,{surface:app.village.surfaces.get('island'),normal:up,point:up.clone().set(1,.05,6)});
    const pine=review.state.items.at(-1).id,ornament=hang('@'+pine),before=globeWidth(ornament);
    e.action(pine,'size');
    if(Math.abs(globeWidth(ornament)/before-1.25)>.001)throw Error('Planted tree resize');
  });
  // Start the scale comparison on an open lawn, with the tree in its undecorated state.
  page=await freshPage();await page.goto(url);await page.waitForSelector('body.ready');
  await page.keyboard.press('Enter');await idle();
  await page.evaluate(()=>{
    const {app}=review;app.village.open(false);noel.wakeSanta();app.village.settle();
    const s=app.village.surfaces.get('square'),normal=app.nav.focus.clone().set(0,1,0);
    for(const [k,x,z] of [['gifts',-.42,3.93],['giftLarge',.25,4.02],['snowmanS',1.25,3.75],['snowmanL',2.30,3.05],['lamp',2.96,2.25]]){
      const point=normal.clone().set(x,.29,z);
      if(!app.editor.place(k,k==='gifts'?4:0,{surface:s,point,normal}))throw Error('Failed to place '+k);
    }
    app.nav.focusOn(normal.clone().set(.05,1.28,3.7),22.3,{yaw:-.21,pitch:.17});
  });await idle();await shot('4-square-props');
  // A new navigation exercises normal shared-viewer startup and the finale.
  const link=new URL(url);link.hash='t='+legacy;
  page=await freshPage();await page.goto(link.href);await page.waitForSelector('body.viewer.performing');
  await page.waitForFunction(()=>review.app.performance.age>2);
  assert.equal(await count(),20);
  assert.deepEqual(await page.evaluate(()=>[review.state.v,review.state.items[4].size,review.state.items[4].note,atob(noel.serialize().replaceAll('-','+').replaceAll('_','/')).charCodeAt(0)]),[4,4,64,4]);
  await shot('6-old-link');
  await page.waitForSelector('[data-action="own"]:visible',{timeout:240000});
  page=await freshPage({viewport:{width:1280,height:720}});
  await page.goto(url);await page.waitForSelector('body.ready');await page.keyboard.press('Enter');await idle();
  await page.evaluate(()=>{const r=review.app.renderer;r.setAnimationLoop(null);r.getContext().finish();});
  await page.screenshot({path:join(tmpdir(),'noel-r4a-desktop.png')});
  assert.deepEqual(errors,[]);console.log('Desktop and mobile console verified.');

}
