import { texture, rng, tau } from './craft.js';

export function flake(c,x,y,r) {
  c.save();c.translate(x,y);c.lineWidth=r*.085;c.lineCap='round';
  for(let i=0;i<6;i++){
    c.rotate(Math.PI/3);c.beginPath();c.moveTo(0,0);c.lineTo(0,-r);
    c.moveTo(-r*.22,-r*.66);c.lineTo(0,-r*.48);c.lineTo(r*.22,-r*.66);c.stroke();
  }
  c.restore();
}
export function wallpaper(){
  const map=texture(256,256,(c,w,h)=>{
    c.fillStyle='#ab6357';c.fillRect(0,0,w,h);
    const r=rng(66);
    for(let i=0;i<15000;i++){c.fillStyle=r()>.5?'rgba(255,231,179,.055)':'rgba(68,28,27,.045)';c.fillRect(r()*w,r()*h,1.5,2);}
    for(const [x,y] of [[64,65],[192,193]]){
      c.save();c.translate(x,y);c.strokeStyle='rgba(239,200,145,.32)';c.fillStyle='rgba(237,198,146,.32)';c.lineWidth=2;
      for(const s of [-1,1]){
        c.beginPath();c.moveTo(0,26);c.bezierCurveTo(s*3,8,s*20,-2,s*17,-19);c.stroke();
        for(let i=0;i<3;i++){
          c.beginPath();c.ellipse(s*(7+i*4),13-i*10,2.6,7,s*-.72,0,tau);c.fill();
        }
        c.beginPath();c.ellipse(s*21,-13,3,6,s*.6,0,tau);c.fill();
      }
      c.beginPath();c.ellipse(0,-12,3,10,0,0,tau);c.fill();c.restore();
    }
  },true);
  return map;
}
export function rugMap(){
  return texture(1024,1024,(c,w,h)=>{
    c.fillStyle='#873e43';c.fillRect(0,0,w,h);
    const ring=(r,color,weight)=>{c.strokeStyle=color;c.lineWidth=weight;c.beginPath();c.arc(512,512,r,0,tau);c.stroke();};
    for(const [r,color,b] of [[506,'#dfbf8d',9],[498,'#533d3a',6],[488,'#b98968',10],[476,'#d2ae7b',3],[457,'#585d45',31],[437,'#dcb582',4],[425,'#aa6860',8],[394,'#c29b74',3]]) ring(r,color,b);
    c.save();c.translate(512,512);
    for(let i=0;i<88;i++){
      c.rotate(tau/88);c.fillStyle='#dab989';c.beginPath();c.moveTo(-7,-457);c.lineTo(0,-466);c.lineTo(7,-457);c.lineTo(0,-448);c.fill();
    }
    for(let i=0;i<28;i++){c.rotate(tau/28);c.strokeStyle='#d0a780';flake(c,0,-372,14);}
    c.restore();
    c.strokeStyle='rgba(216,162,127,.45)';
    for(let y=180;y<850;y+=61)for(let x=170;x<870;x+=65){const xx=x+(y%2)*27;if(Math.hypot(xx-512,y-512)<333) flake(c,xx,y,7);}
    const r=rng(2);
    for(let y=0;y<h;y+=3){
      c.strokeStyle=y%2?'rgba(245,214,178,.12)':'rgba(40,26,33,.19)';c.lineWidth=1.4;c.beginPath();
      for(let x=-3;x<=w+3;x+=3)c.lineTo(x,y+((x+y)%2)*1.3);c.stroke();
    }
    for(let i=0;i<34000;i++){c.fillStyle=r()>.5?'rgba(255,229,201,.09)':'rgba(29,24,21,.11)';c.fillRect(r()*w,r()*h,2,1);}
  });
}
export function nightMap(){
  return texture(768,1024,(c,w,h)=>{
    const bg=c.createLinearGradient(0,0,0,h);bg.addColorStop(0,'#13223e');bg.addColorStop(.47,'#355479');bg.addColorStop(.85,'#90a8bc');bg.addColorStop(1,'#a9bece');
    c.fillStyle=bg;c.fillRect(0,0,w,h);
    const r=rng(120);
    for(let i=0;i<145;i++){const x=50+r()*(w-100),y=r()*h*.74,s=r()*2.7+.6;
      c.fillStyle='rgba(242,231,206,'+(.24+r()*.7)+')';c.beginPath();c.arc(x,y,s,0,tau);c.fill();
      if(i%16===0){c.fillRect(x-.7,y-6,1.4,12);c.fillRect(x-4,y-.6,8,1.2);}
    }
    const mx=246,my=283;
    const halo=c.createRadialGradient(mx,my,7,mx,my,125);halo.addColorStop(0,'rgba(246,223,171,.24)');halo.addColorStop(1,'rgba(246,223,171,0)');
    c.fillStyle=halo;c.fillRect(mx-125,my-125,250,250);
    c.beginPath();c.arc(mx,my,47,0,tau);c.fillStyle='#f6e1ad';c.fill();
    for(const [y,col,amp] of [[640,'#677d98',52],[685,'#4d6785',45],[800,'#aac0ce',30],[910,'#d1dbe0',30]]){
      c.fillStyle=col;c.beginPath();c.moveTo(0,h);
      for(let x=0;x<=w;x+=4)c.lineTo(x,y+amp*Math.sin(x*.008+y)+17*Math.sin(x*.019+.8));
      c.lineTo(w,h);c.fill();
    }
    for(let layer=0;layer<2;layer++)for(let i=0;i<85;i++){
      const x=r()*w,y=layer===0?730+29*Math.sin(x*.009):890+47*Math.sin(x*.007),size=(layer===0?45:82)*(.3+r());
      c.fillStyle=layer?'#344f66':'#4b637b';
      c.beginPath();c.moveTo(x,y-size);for(let j=1;j<=5;j++){c.lineTo(x+j*size*.034,y-size+size*j*.18);c.lineTo(x+j*size*.023,y-size+size*j*.173);}
      c.lineTo(x,y);for(let j=5;j>=1;j--){c.lineTo(x-j*size*.034,y-size+size*j*.18);c.lineTo(x-j*size*.019,y-size+size*(j-1)*.18);}
      c.fill();
    }
  });
}
export function botanical(){
  return texture(384,512,(c,w,h)=>{
    c.fillStyle='#e5cda5';c.fillRect(0,0,w,h);
    c.strokeStyle='#ab8865';c.lineWidth=2;c.strokeRect(16,16,w-32,h-32);c.strokeRect(22,22,w-44,h-44);
    const r=rng(48);
    function sprig(x,y,a,l){
      c.save();c.translate(x,y);c.rotate(a);c.strokeStyle='#604f38';c.lineWidth=3;
      c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(8,-l*.46,0,-l);c.stroke();
      for(let i=2;i<20;i++){const t=i/20;for(const s of [-1,1]){const len=l*.18*(1-t*.76)*(.8+.34*r());
        c.strokeStyle=r()>.45?'#365846':'#62765a';c.lineWidth=2.5;c.beginPath();c.moveTo(3*Math.sin(t*Math.PI),-l*t);
        c.quadraticCurveTo(s*len*.75,-l*t-len*.26,s*len,-l*t-len*.78);c.stroke();}}
      c.restore();
    }
    sprig(155,415,.24,312);sprig(167,341,-.60,156);sprig(183,289,.75,116);sprig(192,239,-.38,111);
    for(const [x,y] of [[176,311],[184,319],[170,325],[187,303],[164,315],[173,336]]){
      c.fillStyle='#8a3740';c.beginPath();c.arc(x,y,8,0,tau);c.fill();c.fillStyle='#daa078';c.fillRect(x-3,y-3,2,2);}
    c.strokeStyle='#a17d47';flake(c,81,92,10);flake(c,306,372,10);
  });
}
