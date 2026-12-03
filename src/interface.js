import * as T from 'three';

import {categories,palette,family,atlasKinds,secrets,advent} from './catalog.js';
import {icon} from './icons.js';
import {sharing} from './sharing.js';
import {archivedVillages,switchVillage,viewing,getPlacedTreeItems,state,setNight,undo,redo,clear,canUndo,canRedo,onChange} from './state.js';

import {found,available,treasures,season} from './discoveries.js';
import {guidance,hand} from './guide.js';
import {firstMinute} from './first-minute.js';

const kindNames={bauble:'Quả châu',onion:'Củ hành',drop:'Giọt lệ',glitter:'Ánh kim',matte:'Châu lì',cane:'Kẹo gậy',cookie:'Bánh gừng',bird:'Chim',cone:'Quả thông',flake:'Hoa tuyết',bell:'Chuông',hat:'Mũ',icicle:'Băng',parcel:'Gói quà',warm:'Đèn ấm',rainbow:'Cầu vồng',twinkle:'Lấp lánh',chase:'Đuổi sáng',tinsel:'Kim tuyến',beads:'Chuỗi hạt',holly:'Lá nhựa ruồi',goldStar:'Sao vàng',silverStar:'Sao bạc',snowStar:'Sao tuyết',powder:'Rắc tuyết',eraser:'Tẩy tuyết',paint:'Tô màu',snowman:'Người tuyết',gifts:'Hộp quà',lamp:'Đèn phố',bench:'Ghế dài',sled:'Xe trượt',deer:'Tuần lộc',pine:'Cây thông',
  snowmanS:'Người tuyết bé',snowmanL:'Người tuyết lớn',giftLarge:'Quà lớn',bakery:'Tiệm bánh',arch:'Cổng',lantern:'Đèn lồng',wreath:'Vòng lá',stocking:'Tất',candles:'Nến',mail:'Hòm thư',skates:'Giày trượt',
  crystalDeer:'Hươu pha lê',glassSanta:'Ông Noel',snowGlobe:'Cầu tuyết',goldCone:'Thông vàng',aurora:'Cực quang',
  ribbon:'Ruy băng',soldier:'Lính chì',cocoa:'Ca cao',mitten:'Găng tay',starCookie:'Bánh sao',hollySprig:'Nhành lá',miniLantern:'Đèn nhỏ',train:'Tàu hoả',rocker:'Ngựa gỗ',snowFairy:'Tiên tuyết',peppermint:'Kẹo bạc hà',blueJay:'Chim xanh',gingerHouse:'Nhà bánh',silverBell:'Chuông bạc',velvetBow:'Nơ nhung',candleCup:'Cốc nến',stripedMitten:'Găng sọc',nightTrain:'Tàu đêm',icedStar:'Sao phủ tuyết',pearlDrop:'Ngọc trai',winterRobin:'Chim cổ đỏ',brassBell:'Chuông đồng',plumSoldier:'Lính áo tím',mistletoe:'Tầm gửi',wishStar:'Sao ước'};
export function interfaceFor(app){
  const {editor,nav,camera,village,globe}=app,by=id=>document.getElementById(id),canvas=by('world');
  let category=null,kind=null,colour=0,entered=false,selected=null;
  const guided=!viewing&&!(state.items.length||state.strokes.length||Object.keys(state.looks).length||Object.keys(state.paint).length);
  const variety=[['bauble',0],['drop',10],['bauble',6],['cane',0],['bird',3],['bauble',9],['bell',10],['drop',7],['onion',0],['flake',11],['cookie',2],['bell',3],['glitter',0],['onion',10]];
  let auto=true,sequence=0;
  const show=app.performance,music=app.music;
  let lastShake=0,motionRequested=false,viewerTouched=false,unlockTap=false;
  const now=()=>performance.now();
  function button(parent,name,fn,art=name,label){
    const b=document.createElement('button');b.type='button';b.dataset.action=name;b.setAttribute('aria-label',name);if(art)b.innerHTML=icon(art);
    if(label){const span=document.createElement('span');span.textContent=label;b.append(span);b.setAttribute('aria-label',label);}
    if(fn)b.addEventListener('click',fn);parent.append(b);return b;
  }
  const tone=(hz=520)=>music.note(Math.round(69+12*Math.log2(hz/440)),'parcel',0,.35);
  let notified=false;
  function unlock(){
    music.unlock();
    if(music.ios&&!notified){
      notified=true;const hint=button(document.querySelector('main'),'silent-hint',()=>hint.remove(),null,'🔔 Tắt chế độ im lặng để nghe cây hát');
      hint.setAttribute('aria-label','🔔 Tắt chế độ im lặng để nghe cây hát · Đóng');setTimeout(()=>hint.remove(),5000);
    }
  }
  function requestMotion(){
    if(!motionRequested&&!viewing&&window.DeviceMotionEvent?.requestPermission){
      motionRequested=true;window.DeviceMotionEvent.requestPermission().catch(()=>{});
    }
  }
  document.addEventListener('pointerdown',unlock,{capture:true,once:true});
  document.addEventListener('touchend',unlock,{capture:true,once:true});
  document.addEventListener('keydown',unlock,{capture:true,once:true});
  window.addEventListener('devicemotion',e=>{const a=e.acceleration||e.accelerationIncludingGravity;
    if(a&&Math.hypot(a.x||0,a.y||0,a.z||0)>17&&now()-lastShake>1100){lastShake=now();if(!app.clipFrame&&!show.active&&!viewing)show.storm();}});
  const back=button(by('history'),'undo',()=>{undo();music.reaction('undo');},'undo','Hoàn tác');
  button(by('history'),'home',()=>{setCategory(null);app.home();},'home','Về toàn cảnh');
  button(by('history'),'music',musicSheet,null,'♪ Nhạc').setAttribute('aria-label','Nhạc');
  const entry=button(by('entry'),'enter',()=>enter(nav.mode==='entering'),'enter',viewing?'Mở quà 🎁':'Vào làng');
  function enter(skip=false){
    if(!entered){entered=true;unlock();if(!viewing){requestMotion();tone(523);}}
    nav.enter(skip,guided||viewing);entry.lastElementChild.textContent='Bỏ qua';entry.setAttribute('aria-label','Bỏ qua');
    if(skip)inside();
  }
  function inside(){
    if(viewing)show.rebuild();
    by('entry').hidden=true;by('tools').hidden=by('top').hidden=viewing;
    document.body.classList.add('inside');
    if(!viewing){setCategory('ornaments');by('drawer').hidden=true;}
    minute.enter();
  }
  const panel=document.createElement('aside');panel.id='choice-panel';panel.hidden=true;by('tools').before(panel);
  let panelRefresh=null,panelGeneration=0;
  function closePanel(){more.setAttribute('aria-expanded','false');panelGeneration++;panel.hidden=true;panel.replaceChildren();panelRefresh=null;}
  function closeMenu(){selected=null;by('menu').hidden=true;closePanel();}
  function pointOnScreen(point){const p=point.clone().project(camera);return {x:(p.x*.5+.5)*canvas.clientWidth,y:(.5-p.y*.5)*canvas.clientHeight};}
  function menuPoint(id){
    if(typeof id==='number')return editor.worldPoint(id);
    const s=village.surfaces.get(id);
    return s?.object.localToWorld(new T.Vector3(0,s.type==='tree'?s.tip*.54:0,0));
  }
  function targetType(id){
    if(id==='cat'||id==='santa')return id;
    if(id==='square-fir'||id==='indoor-fir')return 'tree';
    const k=state.items.find(o=>o.id===id)?.kind;
    return k==='pine'?'tree':k?.startsWith('snowman')?'snowman':null;
  }
  function openPanel(mode){
    closeMenu();panel.hidden=false;panel.dataset.mode=mode;
    button(panel,'close-panel',closePanel,'close').setAttribute('aria-label','Đóng');
    return panelGeneration;
  }
  async function customize(id,type){
    setCategory(null);const generation=openPanel('fitting');
    if(typeof id==='number'||type!=='tree')app.focusOn(id);
    heading(type==='tree'?'Kiểu cây':'Trang phục');
    const {choices}=await import('./choices.js');
    if(generation!==panelGeneration)return;
    panelRefresh=choices(panel,button,typeof id==='number'?'@'+id:id,type);
  }
  function menu(id){
    closeMenu();if(!menuPoint(id))return;selected=id;const el=by('menu');el.replaceChildren();el.hidden=false;
    const type=targetType(id),actions=typeof id==='number'?['colour','size','rotate','duplicate','delete']:[];
    const choice=type==='tree'?'tree-style':'wardrobe';
    if(type)actions.unshift(choice);
    const labels={colour:'Màu',size:'To/nhỏ',rotate:'Xoay',duplicate:'Nhân đôi',delete:'Xoá','tree-style':'Kiểu cây',wardrobe:'Trang phục'};
    actions.forEach((action,i)=>{const a=(i/actions.length)*Math.PI*2-Math.PI/2,b=button(el,action,()=>{
      if(action===choice){customize(id,type);return;}
      editor.action(id,action);tone(440+i*70);if(action==='delete')closeMenu();
    },action,labels[action]);b.style.setProperty('--x',Math.cos(a)*66+'px');b.style.setProperty('--y',Math.sin(a)*66+'px');});alignMenu();
  }
  function alignMenu(){
    if(selected==null)return;const p=menuPoint(selected);if(!p){closeMenu();return;}
    const xy=pointOnScreen(p),el=by('menu');el.style.left=T.MathUtils.clamp(xy.x,98,canvas.clientWidth-98)+'px';el.style.top=T.MathUtils.clamp(xy.y,155,by('drawer').hidden?canvas.clientHeight-175:by('drawer').getBoundingClientRect().top-95)+'px';
  }
  const photos=sharing(app,button);
  const minute=firstMinute(app,{guided,project:pointOnScreen,button});
  const gift=button(by('actions'),'finale',()=>{setCategory(null);photos.dismiss();show.start();},null,'🎁 Xem điều kỳ diệu');
  const skip=button(by('end-controls'),'skip-finale',()=>show.skip(),'skip',viewing?'Bỏ qua ›':'Bỏ qua');
  const own=button(by('end-controls'),'own',()=>{historyReplace();location.reload();},'paint','Tạo cây của bạn');
  function historyReplace(){window.history.replaceState(null,'',location.pathname+location.search);}
  const resend=button(by('end-controls'),'viewer-share',shareSheet,'share','Chia sẻ');
  own.hidden=resend.hidden=skip.hidden=true;
  function collect(k){
    setCategory('ornaments');kind=k;auto=false;highlight();
    const tray=by('tray'),b=tray.querySelector('[data-action="'+k+'"]');
    if(b){tray.scrollLeft=b.offsetLeft-tray.clientWidth/2+b.clientWidth/2;b.classList.add('received');}
  }
  const hiddenGifts=treasures(app,k=>{collect(k);progress();});
  const guide=guidance({setCategory,category:()=>category,finale:gift,branch:()=>{
    const s=village.surfaces.get('square-fir');return pointOnScreen(s.anchor.localToWorld(new T.Vector3(0,s.tip*.6,.4)));
  }});
  function heading(title){
    const h=document.createElement('h2');h.textContent=title;panel.append(h);
  }
  function progress(){
    openPanel('journal');heading('Quà bí mật');
    const strip=document.createElement('div');strip.className='progress-gifts';panel.append(strip);
    secrets.forEach((_,i)=>{const pip=document.createElement('i');pip.innerHTML=icon('props');pip.classList.toggle('found',found.has(i));strip.append(pip);});
    const count=document.createElement('p');count.textContent='Đã tìm thấy '+secrets.filter((_,i)=>found.has(i)).length+' / '+secrets.length;panel.append(count);
  }
  function shareSheet(){
    setCategory(null);openPanel('share');heading('Chia sẻ');
    photos.controls(panel,()=>{const id=show.tree();closePanel();show.play(getPlacedTreeItems(id).length?id:'square-fir');});
  }
  function musicSheet(){
    if(guided&&!category&&!show.completed)setCategory('ornaments');
    by('drawer').hidden=true;openPanel('music');heading('Nhạc Giáng sinh');
    const select=id=>{const keep=panel.scrollTop;music.select(id);musicSheet();panel.scrollTop=keep;};
    const group=text=>{const h=document.createElement('p');h.className='music-group';h.textContent=text;panel.append(h);};
    const list=songs=>{for(const song of songs){
      const row=button(panel,'song-'+song.id,()=>select(song.id),null,song.name);
      row.title=song.vi;row.setAttribute('aria-pressed',music.enabled&&music.selected===song);
    }};
    group('Bản thu nhạc Noel');list(music.recordings);
    group('Hộp nhạc · nốt treo đồ hoà theo nhịp');list(music.carols);
    button(panel,'music-off',()=>select(null),null,'Tắt nhạc').setAttribute('aria-pressed',!music.enabled);
    const volume=button(panel,'volume',()=>{music.stepVolume();refreshVolume();},null,'Âm lượng');
    function refreshVolume(){volume.lastChild.textContent='Âm lượng · '+['Nhỏ','Vừa','Lớn'][music.volume];}
    refreshVolume();
    const note=document.createElement('p');note.className='music-credit';note.textContent=music.credit;panel.append(note);
  }
  function moreSheet(){
    if(!panel.hidden&&panel.dataset.mode==='more'){closePanel();return;}
    setCategory(null);openPanel('more');heading('Thêm');more.setAttribute('aria-expanded','true');
    const row=(id,label,fn,art=id)=>button(panel,id,fn,art,label);
    row('snow','Tuyết',()=>setCategory('snow'));
    row('paint','Tô màu',()=>setCategory('paint'));
    row('tree-style','Kiểu cây',()=>{
      const focused=show.tree(),id=focused==='indoor-fir'||focused?.startsWith('@')?focused:'square-fir';
      app.focusOn(id);customize(id,'tree');
    });
    row('calendar','Lịch',openCalendar);
    row('discoveries','Quà bí mật',progress,'journal');
    row('guide','Hướng dẫn',()=>{closePanel();guide();},'help');
    row('carol','Nhạc',musicSheet).setAttribute('aria-pressed',music.enabled);
    const sound=row('sound','Âm thanh',()=>{unlock();music.toggleMute();sound.setAttribute('aria-pressed',!music.muted);if(!music.muted)tone();});
    sound.setAttribute('aria-pressed',!music.muted);
    const day=row('day-night','Ngày / Đêm',()=>setNight(!state.night),state.night?'moon':'sun');
    row('share','Chia sẻ',shareSheet);
    row('new-tree','🌱 Cây mới',()=>{
      openPanel('confirm');heading('Bắt đầu cây mới? Cây hiện tại được cất lại.');
      row('start-tree','Bắt đầu',()=>switchTree(),null);
      row('cancel-tree','Huỷ',moreSheet,null);
    },null);
    row('archive','Cây đã cất',()=>{
      openPanel('archive');heading('Cây đã cất');
      try{
        const entries=archivedVillages();
        if(!entries.length)panelNote('Chưa có cây đã cất.');
        for(const entry of entries){
          const b=row('restore-tree',new Date(entry.date).toLocaleString('vi-VN'),()=>switchTree(entry),null);
          const count=document.createElement('small');count.textContent=entry.count+' món';b.append(count);
        }
      }catch{panelNote('Chưa mở được cây đã cất.');}
    },'tree-style');
    const forward=row('redo','Làm lại',redo);
    const trash=row('clear','Xoá hết',()=>{openPanel('confirm');heading('Xoá hết trang trí?');
      row('cancel','Giữ lại',moreSheet,'close');row('confirm-clear','Xoá hết',()=>{clear();closeMenu();},'delete');
    },'delete');
    panelRefresh=()=>{forward.disabled=!canRedo();trash.disabled=!(state.items.length||state.strokes.length||Object.keys(state.paint).length||Object.keys(state.looks).length);
      day.firstElementChild.outerHTML=icon(state.night?'moon':'sun');day.setAttribute('aria-pressed',state.night);};panelRefresh();
  }
  function panelNote(message){const line=document.createElement('p');line.textContent=message;panel.append(line);}
  function switchTree(entry){
    try{
      if(!switchVillage(entry))return;
      history.replaceState({...history.state,enterTree:true},'');location.reload();
    }catch{panelNote('Chưa lưu được cây. Hãy thử lại.');}
  }
  async function openCalendar(){
    setCategory(null);const generation=openPanel('calendar');heading('Lịch');
    const {calendar}=await import('./advent.js');
    if(generation===panelGeneration)calendar(panel,button,thumb,collect);
  }
  let lastDay=season(),lastTime=0;
  app.discoveryTick=(dt,t)=>{
    minute.update(dt,t);
    hiddenGifts.update(dt,t);
    if(t-lastTime<1)return;lastTime=t;
    const day=season();if(day===lastDay)return;lastDay=day;
    if(category==='ornaments')paintTray();
    if(!panel.hidden&&panel.dataset.mode==='calendar')openCalendar();
  };
  onChange(()=>panelRefresh?.());
  app.onFinaleEnd=()=>{
    own.hidden=resend.hidden=!viewing;
    if(viewing)return;
    setCategory(null);openPanel('explore');heading('Khám phá làng');
    const line=document.createElement('p');line.textContent='🎁 5 quà bí mật · 📅 quà mỗi ngày · 👕 thay đồ cho Ông già Noel';panel.append(line);
    button(panel,'explore',()=>{closePanel();app.home();hiddenGifts.highlight();},null,'Khám phá');
    button(panel,'share-friends',shareSheet,null,'Gửi cho bạn bè');
  };
  app.frame=()=>{skip.hidden=!show.active&&!show.rebuilding;if(entered&&nav.mode==='world'&&!by('entry').hidden)inside();alignMenu();};
  const catButtons=new Map();
  for(const [cat,label] of Object.entries({ornaments:'Trang trí',lights:'Đèn',garlands:'Kim tuyến',toppers:'Ngôi sao',props:'Đồ vật'}))
    catButtons.set(cat,button(by('categories'),cat,()=>setCategory(category===cat&&!by('drawer').hidden?null:cat),cat,label));
  const more=button(by('categories'),'more',moreSheet,'more','Thêm');more.setAttribute('aria-expanded','false');
  const hint=by('hint'),caption=hint.querySelector('span');hint.querySelector('i').innerHTML=hand;
  let hintStage;
  function dismissed(stage){try{return !!localStorage.getItem('noel-hint-'+stage);}catch{return false;}}
  button(hint,'dismiss-hint',()=>{try{localStorage.setItem('noel-hint-'+hintStage,'1');}catch{}hint.hidden=true;},'close').setAttribute('aria-label','Ẩn gợi ý');
  function status(){
    const eligible=show.eligible();gift.hidden=!eligible||!minute.readyForGift;back.disabled=!canUndo();
    hintStage=state.items.length?'progress':'empty';
    caption.textContent=state.items.length?'Thêm ngôi sao trên đỉnh và ít nhất 8 món để mở quà':'Kéo đồ trang trí thả lên cây 🎄';
    hint.firstElementChild.hidden=!!state.items.length;hint.hidden=guided||show.completed||eligible||dismissed(hintStage);
  }
  status();onChange(status);
  document.addEventListener('pointerdown',e=>{
    if(e.target.closest('#clip-layer'))return;
    if(selected!==null&&!by('menu').contains(e.target))closeMenu();
    else if(!panel.hidden&&!panel.contains(e.target)&&!more.contains(e.target)&&!by('photo-overlay').contains(e.target))closePanel();
  },true);
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!document.body.classList.contains('clip-open'))closeMenu();});
  function thumb(k){
    const img=document.createElement('i');img.className='toy-thumb';
    const extra=[...secrets,...advent],base=atlasKinds.includes(k),rows=base?atlasKinds:extra;
    if(!base)img.classList.add('collectible-thumb');
    img.style.backgroundPosition='0% '+rows.indexOf(k)*100/(rows.length-1)+'%';
    img.style.backgroundSize=(base?palette.length:1)*100+'% '+rows.length*100+'%';
    return img;
  }
  function paintTray(){
    const tray=by('tray'),sw=by('swatches');tray.replaceChildren();sw.replaceChildren();
    for(let i=0;i<palette.length;i++){const b=button(sw,'swatch-'+i,()=>{auto=false;colour=i;for(const [j,swatch] of [...sw.children].entries())swatch.setAttribute('aria-pressed',j===i);highlight();},null);b.setAttribute('aria-pressed',colour===i);b.setAttribute('aria-label',['Đỏ','San hô','Cam','Kem','Xanh lá nhạt','Xanh thông','Xanh ngọc','Xanh lam','Tím','Hồng','Vàng','Bạc'][i]);const disk=document.createElement('i');disk.style.backgroundColor=palette[i];b.append(disk);}
    if(category==='ornaments')button(tray,'auto-sprinkle',()=>editor.sprinkle(kind,colour,show.tree()||'square-fir'),'sparkle','Rắc nhanh');
    const day=season();
    for(const k of categories[category].filter(k=>available(k,day))){
      const b=button(tray,k,null,null);b.setAttribute('aria-pressed',k===kind);
      const img=thumb(k);b.append(img);
      const name=kindNames[k];
      if(name){const label=document.createElement('span');label.textContent=name;b.append(label);b.setAttribute('aria-label',name);if(label.scrollWidth>label.clientWidth)label.hidden=true;}
      if(secrets.includes(k))b.classList.add('secret-prize');
      if(atlasKinds.includes(k))b._render=()=>{img.style.backgroundPositionX=(colour*100/(palette.length-1))+'%';};
      b._render?.();
      let start;
      b.addEventListener('pointerdown',e=>{closeMenu();start={x:e.clientX,y:e.clientY,scroll:tray.scrollLeft,mode:null};b.setPointerCapture(e.pointerId);});
      b.addEventListener('pointermove',e=>{
        if(!start)return;const dx=e.clientX-start.x,dy=e.clientY-start.y;
        if(!start.mode&&Math.hypot(dx,dy)>7)start.mode=Math.abs(dx)>Math.abs(dy)*1.35?'scroll':'drag';
        if(start.mode==='scroll')tray.scrollLeft=start.scroll-dx;
        if(start.mode==='drag'){kind=k;highlight();if(!isBrush(k)&&k!=='paint')editor.ghost(k,colour,e.clientX,e.clientY);}
      });
      b.addEventListener('pointerup',e=>{
        if(!start)return;const mode=start.mode;start=null;
        if(mode==='scroll')return;if(category==='ornaments')auto=false;kind=k;highlight();
        if(mode==='drag'){
          const h=editor.hit(e.clientX,e.clientY),insideCanvas=e.clientY<by('drawer').getBoundingClientRect().top;
          let ok=false;if(insideCanvas){if(isBrush(k)){editor.brush(k,colour,h);editor.finishBrush();ok=!!h;}
            else if(k==='paint'){editor.paint(h,colour);ok=editor.valid(k,h);}else ok=editor.place(k,colour,h);}
          editor.dropPreview();if(!ok){
            const returnImg=img.cloneNode();returnImg.classList.add('returning');document.body.append(returnImg);returnImg.style.left=e.clientX-24+'px';returnImg.style.top=e.clientY-24+'px';
            const rect=b.getBoundingClientRect();requestAnimationFrame(()=>requestAnimationFrame(()=>{returnImg.style.transform='translate('+ (rect.x+rect.width/2-e.clientX)+'px,'+(rect.y+rect.height/2-e.clientY)+'px) scale(.5)';returnImg.style.opacity=0;}));setTimeout(()=>returnImg.remove(),400);
          }
        }
      });
      b.addEventListener('pointercancel',()=>{start=null;editor.dropPreview();});
      b.addEventListener('click',e=>{if(e.detail===0){if(category==='ornaments')auto=false;kind=k;highlight();}});
    }
  }
  function highlight(){for(const b of by('tray').children){const current=b.dataset.action===kind;b.setAttribute('aria-pressed',current);b._render?.();}}
  function setCategory(cat){
    closeMenu();category=cat;kind=cat?categories[cat][0]:null;
    for(const [c,b] of catButtons)b.setAttribute('aria-pressed',cat===c);by('drawer').hidden=!cat;
    if(cat){by('tray').scrollLeft=0;paintTray();}
  }
  for(const strip of [by('swatches')]){
    let start=null,suppress=false;
    strip.addEventListener('pointerdown',e=>{start={x:e.clientX,scroll:strip.scrollLeft};suppress=false;});
    strip.addEventListener('pointermove',e=>{if(start&&Math.abs(e.clientX-start.x)>8){suppress=true;strip.setPointerCapture(e.pointerId);strip.scrollLeft=start.scroll+start.x-e.clientX;}});
    strip.addEventListener('pointerup',()=>start=null);strip.addEventListener('pointercancel',()=>start=null);
    strip.addEventListener('click',e=>{if(suppress){e.stopImmediatePropagation();suppress=false;}},true);
  }
  const isBrush=k=>['lights','garlands','snow'].includes(family(k));
  const pointers=new Map();let gesture=null,timer=null,tapTimer=null,previousTap=null;
  const clearHold=()=>{clearTimeout(timer);timer=null;};
  const pair=()=>{const [a,b]=[...pointers.values()];return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:Math.max(2,Math.hypot(a.x-b.x,a.y-b.y))};};
  function singleTap(x,y){
    const id=editor.pick(x,y),h=editor.hit(x,y);
    if(h?.surface.type==='secret'){hiddenGifts.open(h.surface.id);return;}
    if(kind&&h&&id!=null&&h.surface.item===id&&h.surface.type==='tree'&&editor.valid(kind,h)&&editor.place(kind,colour,h))return;
    if(id!=null){show.itemTap(state.items.find(o=>o.id===id));menu(id);return;}
    closeMenu();
    if(kind==='paint'){editor.paint(h,colour);return;}
    if(kind&&!isBrush(kind)&&editor.place(kind,colour,h)){return;}
    if(h?.surface.house==='cottage'){show.react('cottage');setCategory(null);app.cottage();return;}
    if(h&&targetType(h.surface.id)){
      if(h.surface.type==='tree')app.focusOn(h.surface.id);else show.react(h.surface.id);
      menu(h.surface.id);return;
    }
    if(h?.surface.item&&targetType(h.surface.item)){menu(h.surface.item);return;}
    if(h&&show.react(h.surface.house||h.surface.id))return;
    if(h?.surface.type==='tree'){app.focusOn(h.surface.id);return;}
    if(!h||nav.glass>.1)show.storm();
  }
  function doubleTap(x,y){
    closeMenu();const id=editor.pick(x,y),h=editor.hit(x,y);
    if(id!=null){app.focusOn(id);return;}
    if(h?.surface.house==='cottage'){app.cottage();return;}
    if(h?.surface.type==='tree'){app.focusOn(h.surface.id);return;}
    if(h&&['animal','lamp','gift','prop','pond'].includes(h.surface.type)){app.focusOn(h.surface.id);return;}
    if(h)nav.focusOn(h.point,Math.max(.55,Math.min(nav.distance*.36,5)));
  }
  canvas.addEventListener('contextmenu',e=>e.preventDefault());
  canvas.addEventListener('pointerdown',e=>{
    e.preventDefault();canvas.setPointerCapture(e.pointerId);
    unlockTap=viewing&&!viewerTouched;viewerTouched=true;
    if(!entered||nav.glass>.5)requestMotion();
    if(viewing||show.active||!entered||nav.mode==='entering')return;
    minute.stopMotion();
    const x=e.clientX,y=e.clientY;pointers.set(e.pointerId,{x,y});
    if(pointers.size>1){clearHold();clearTimeout(tapTimer);previousTap=null;if(gesture?.mode==='brush')editor.finishBrush(true);if(gesture?.mode==='wrap')editor.cancelWrap();editor.dropPreview();const middle=pair();gesture={mode:'pair',pair:middle,pivot:editor.hit(middle.x,middle.y)?.point};closeMenu();return;}
    const id=editor.pick(x,y);
    gesture={x,y,lastX:x,lastY:y,lastAt:now(),mode:e.button===2?'pan':'pending',id,
      turnable:id==null&&minute.near()&&editor.hit(x,y)?.surface.id!=='square-fir'};
    if(e.button===2)return;
    if(minute.lighting()&&(category==='ornaments'||!category)){
      gesture.mode='wrap';gesture.length=0;gesture.over=0;gesture.dir=1;return;
    }
    if(id!=null)timer=setTimeout(()=>{if(gesture?.mode==='pending'){gesture.mode='move';closeMenu();}},440);
    else if(isBrush(kind)){closeMenu();gesture.mode='brush';editor.brush(kind,colour,editor.hit(x,y));}
  });
  canvas.addEventListener('pointermove',e=>{
    if(!pointers.has(e.pointerId)||!gesture)return;
    const x=e.clientX,y=e.clientY;pointers.set(e.pointerId,{x,y});
    if(pointers.size>=2){const p=pair(),last=gesture.pair;if(last){nav.pan(p.x-last.x,p.y-last.y,canvas.clientHeight);nav.zoom(last.d/p.d,gesture.pivot);}gesture.pair=p;return;}
    const g=gesture,dx=x-g.lastX,dy=y-g.lastY;
    if(g.mode==='wrap'){
      const distance=Math.hypot(dx,dy);g.length+=distance;
      if(editor.hit((x+g.lastX)/2,(y+g.lastY)/2)?.surface.id==='square-fir')g.over+=distance;
      if(g.over>6){
        if(Math.abs(x-g.x)>10)g.dir=Math.sign(x-g.x);
        editor.previewWrap(village.surfaces.get('square-fir'),g.dir,Math.min(1,g.over/120));
      }
    }
    if(g.mode==='pending'&&Math.hypot(x-g.x,y-g.y)>6){clearHold();g.mode=g.turnable&&Math.abs(x-g.x)>Math.abs(y-g.y)*1.25?'turn':'orbit';if(g.mode==='turn')minute.startTurn();closeMenu();}
    if(g.mode==='turn'){const at=now();minute.turn(dx,(at-g.lastAt)/1000);g.lastAt=at;}
    if(g.mode==='orbit')nav.orbit(dx,dy);if(g.mode==='pan')nav.pan(dx,dy,canvas.clientHeight);
    if(g.mode==='brush')editor.brush(kind,colour,editor.hit(x,y));
    if(g.mode==='move'){const item=state.items.find(o=>o.id===g.id);if(item)editor.ghost(item.kind,item.colour,x,y,g.id);}
    g.lastX=x;g.lastY=y;
  });
  function release(e,cancel=false){
    if(!pointers.has(e.pointerId))return;clearHold();const g=gesture;pointers.delete(e.pointerId);
    if(g?.mode==='pair'||g?.mode==='wait'){gesture=pointers.size?{mode:'wait'}:null;return;}
    gesture=null;if(!g)return;
    const x=e.clientX,y=e.clientY;
    if(g.mode==='wrap'){
      if(!cancel&&g.length>=120&&g.over>=g.length*.55)editor.wrap(village.surfaces.get('square-fir'),g.dir);
      else editor.cancelWrap();return;
    }
    if(g.mode==='turn'){minute.stopTurn();return;}
    if(g.mode==='move'){
      const item=state.items.find(o=>o.id===g.id);if(item&&!cancel)editor.place(item.kind,item.colour,editor.hit(x,y,g.id),g.id);editor.dropPreview();
    }else if(g.mode==='brush')editor.finishBrush(cancel);
    else if(g.mode==='pending'&&!cancel){
      if(minute.tapTop(x,y))return;
      if(category==='ornaments'){
        const h=editor.hit(x,y);
        if(minute.near()&&h?.surface.id!=='square-fir'){minute.glint(x,y,'✧');return;}
        if(h?.surface.type==='tree'){
          const [toy,tint]=auto?variety[sequence%variety.length]:[kind,colour];
          const cluster=h.surface.id==='square-fir'&&minute.clustering?{variety,number:minute.count+1}:null;
          if(editor.tapHang(toy,tint,h,x,y,cluster)){
            if(auto){
              sequence++;[kind,colour]=variety[sequence%variety.length];highlight();
              for(const [i,b] of [...by('swatches').children].entries())b.setAttribute('aria-pressed',i===colour);
            }
          }
          else minute.glint(x,y,'✧');
          return;
        }
      }
      if(previousTap&&now()-previousTap.t<330&&Math.hypot(x-previousTap.x,y-previousTap.y)<28){
        clearTimeout(tapTimer);previousTap=null;doubleTap(x,y);
      }else{
        clearTimeout(tapTimer);if(previousTap)singleTap(previousTap.x,previousTap.y);
        previousTap={x,y,t:now()};tapTimer=setTimeout(()=>{previousTap=null;singleTap(x,y);},330);
      }
    }
  }
  canvas.addEventListener('pointerup',e=>{if(show.active){if(!unlockTap)show.skip();return;}if(viewing&&entered)return;if(!entered||nav.mode==='entering'){if(!entered&&!viewing)show.storm();enter(entered);}else release(e);});canvas.addEventListener('pointercancel',e=>release(e,true));
  canvas.addEventListener('wheel',e=>{e.preventDefault();if(entered&&!show.active&&!viewing){closeMenu();nav.zoom(Math.exp(T.MathUtils.clamp(e.deltaY,-350,350)*.002),editor.hit(e.clientX,e.clientY)?.point);}},{passive:false});
  if(viewing)document.body.classList.add('viewer');
  if(!viewing&&history.state?.enterTree){
    const {enterTree,...rest}=history.state;history.replaceState(rest,'');enter(true);
  }
  return {enter,setCategory,pointOnScreen,menu};
}
