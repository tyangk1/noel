import { chromium } from 'playwright';
import { mkdir, writeFile } from 'node:fs/promises';

// Bake the actual toy meshes once so opening or scrolling the tray on a phone
// never interrupts the village render with synchronous GPU readbacks.
const browser = await chromium.launch({channel:'chromium',args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try {
  const page = await browser.newPage();
  await page.route('**/__tray', route => route.fulfill({contentType:'text/html',body:'<!doctype html><body></body>'}));
  await page.goto(new URL('/__tray',process.env.REVIEW_URL || 'http://127.0.0.1:4317/').href);
  const extra=process.argv.includes("--collectibles");
  const url = await page.evaluate(async extra => {
    const T = await import('/node_modules/three/build/three.module.js');
    const {toy} = await import('/src/toys.js');
    const {atlasKinds,advent,secrets,palette} = await import('/src/catalog.js');
    const kinds=extra?[...secrets,...advent]:atlasKinds,columns=extra?1:palette.length;
    const size=extra?64:56, atlas=document.createElement('canvas');
    atlas.width=size*columns;atlas.height=size*kinds.length;
    const ctx=atlas.getContext('2d',{willReadFrequently:true}),renderer=new T.WebGLRenderer({alpha:true,antialias:true});
    const gl=renderer.getContext(),pixels=new Uint8Array(size*size*4),tile=ctx.createImageData(size,size);
    renderer.setSize(size,size);renderer.setClearColor(0,0);
    const scene=new T.Scene(),camera=new T.PerspectiveCamera(32,1,.01,100);
    const key=new T.DirectionalLight(0xffe6bf,2.5);key.position.set(-2,4,3);
    scene.add(key,new T.HemisphereLight(0xf4faff,0xb9a69e,1.75));
    const lightMaterials=new WeakMap(),view=new T.Vector3(.38,.26,1).normalize();
    for(const [row,kind] of kinds.entries()) {
      for(let col=0;col<columns;col++) {
        const model=toy(kind,col);scene.add(model);
        model.traverse(o=>{
          if(!o.isMesh)return;
          const m=o.material;
          if(!lightMaterials.has(m))lightMaterials.set(m,new T.MeshPhongMaterial({
            color:m.color,map:m.map,emissive:m.emissive,side:m.side,
            shininess:Math.max(5,100*(1-m.roughness)),specular:0x796851,
          }));
          o.material=lightMaterials.get(m);
        });
        const sphere=new T.Box3().setFromObject(model).getBoundingSphere(new T.Sphere());
        camera.position.copy(sphere.center).addScaledVector(view,sphere.radius*3.7);camera.lookAt(sphere.center);
        renderer.render(scene,camera);
        gl.readPixels(0,0,size,size,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
        if(gl.isContextLost()||!pixels.some((v,i)=>i%4===3&&v>0))throw Error('Blank tray cell '+kind+' '+col);
        for(let y=0;y<size;y++)tile.data.set(pixels.subarray(y*size*4,(y+1)*size*4),(size-y-1)*size*4);
        ctx.putImageData(tile,col*size,row*size);
        model.removeFromParent();
        model.traverse(o=>{if(o.isMesh)o.geometry.dispose();});
      }
    }
    renderer.dispose();return atlas.toDataURL('image/webp',.66);
  },extra);
  const assets=new URL('../src/assets/',import.meta.url);await mkdir(assets,{recursive:true});
  await writeFile(new URL(extra?'collectibles.webp':'toy-tray.webp',assets),Buffer.from(url.split(',')[1],'base64'));
} finally {await browser.close();}
