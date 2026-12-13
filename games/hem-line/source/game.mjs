import {edge,seam,initial,step,inBend,limit,finish,maxMiss,brakeZones} from './model.mjs';
const $=x=>document.querySelector(x),ctx=$('canvas').getContext('2d');
const W=800,H=500,pin=[365,350],stepMs=115;
let s=initial(),previous=s,began=0,running=false,frame=0,ac,enabled=false;
const reduced=matchMedia('(prefers-reduced-motion: reduce)'),pass=3,keys=new Set(),touches=new Map();
const controls={left:'ArrowLeft',right:'ArrowRight',slow:'Space'};
if(pass>=3)document.body.classList.add('audio');
const held=k=>keys.has(controls[k])||[...touches.values()].includes(k);
function color(c,x,y,w,h){ctx.fillStyle=c;ctx.fillRect(x,y,w,h);}
function line(c,w,p){ctx.strokeStyle=c;ctx.lineWidth=w;ctx.lineJoin='round';ctx.lineCap='round';ctx.beginPath();p.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.stroke();}
function pill(c,x,y,w,h,r=6){ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fillStyle=c;ctx.fill();}
function dot(c,x,y,r){ctx.beginPath();ctx.arc(x,y,r,0,7);ctx.fillStyle=c;ctx.fill();}
function text(c,size,word,x,y){ctx.fillStyle=c;ctx.font='700 '+size+'px system-ui';ctx.fillText(word,x,y);}
function beep(freq,secs=.075){
 if(!enabled||ac?.state!=='running')return;
 const t=ac.currentTime,o=ac.createOscillator(),g=ac.createGain();
 o.frequency.value=freq;g.gain.setValueAtTime(.055,t);g.gain.exponentialRampToValueAtTime(.001,t+secs);
 o.connect(g);g.connect(ac.destination);o.start(t);o.stop(t+secs);
}
$('#audio').onclick=async()=>{try{if(!ac)ac=new AudioContext();enabled=!enabled;if(enabled){await ac.resume();beep(590);}
 $('#audio').setAttribute('aria-pressed',enabled);}catch{enabled=false;$('#audio').setAttribute('aria-pressed','false');}};
function draw(now){
 const f=running&&!reduced.matches?Math.max(0,Math.min(1,(now-began)/stepMs)):1;
 const px=previous.x+(s.x-previous.x)*f,pY=previous.y+(s.y-previous.y)*f;
 const place=(x,y)=>[pin[0]+(x-px)*51,pin[1]-(y-pY)*15.2];
 color('#382a2b',0,0,W,H);
 for(let i=0;i<9;i++){const y=i*57;color(i%2?'#4c3531':'#463231',0,y,W,55);line('#68443a',1,[[0,y+15],[270,y+16],[520,y+13],[800,y+16]]);}
 const left=place(-5.7,pY)[0],right=place(5.7,pY)[0],finishY=place(0,finish+2)[1],startY=place(0,-4)[1];
 const top=Math.max(-2,finishY),bottom=Math.min(H+2,startY);
 if(bottom>top){
  const cloth=ctx.createLinearGradient(left,0,right,0);cloth.addColorStop(0,'#657f8a');cloth.addColorStop(.24,'#34586d');cloth.addColorStop(.82,'#254c65');cloth.addColorStop(1,'#6f8190');color(cloth,left,top,right-left,bottom-top);
  ctx.save();ctx.beginPath();ctx.rect(left,top,right-left,bottom-top);ctx.clip();
  for(let y=Math.floor(pY)-11;y<pY+25;y++){const [x,yy]=place(-5.7,y);line('#e2eeea17',1,[[x,yy],[right,yy+1.6]]);}
  for(let i=-5.4;i<=5.5;i+=.60){const [x]=place(i,pY);line('#132f4b48',1,[[x,top],[x,bottom]]);}
  line('#c0aba384',2,[[left+7,top],[left+7,bottom]]);
  line('#c0aba384',2,[[right-7,top],[right-7,bottom]]);
  const points=[[-4,0],...seam,[65,0]].map(([y,x])=>place(x,y));
  if(pass>=2){
   for(const [a,b] of brakeZones){
    const [x,y]=place(-5.7,b),end=place(-5.7,a)[1];
    color('#f4bd6e48',x,y,23,end-y);color('#f4bd6e48',right-23,y,23,end-y);
    for(let j=y+7;j<end;j+=12){line('#ffd091',2,[[x+5,j+4],[x+15,j-3]]);line('#ffd091',2,[[right-16,j+4],[right-6,j-3]]);}
   }
  }
  line('#172b3c',10,points);
  ctx.setLineDash([7,6]);line('#fff0c7',3,points);ctx.setLineDash([]);
  if(pass>=2){
   // Sewn thread is drawn over the chalk, with longer links only between clean punctures.
   let last;
   for(const stitch of s.marks){
    if(stitch.y>pY+.01||stitch.y<pY-13)continue;
    const spot=place(stitch.x,stitch.y);
    if(last&&stitch.ok)line('#251d22',6,[last,spot]);
    if(last&&stitch.ok)line('#ffc76f',3.2,[last,spot]);
    last=stitch.ok?spot:null;
   }
  }
  for(const mark of s.marks){
   if(mark.y>pY+.01||mark.y<pY-12)continue;
   const [x,y]=place(mark.x,mark.y);
   if(mark.ok)line('#ffe69d',2,[[x-4,y+1],[x+4,y-1]]);
   else{dot('#211a23',x,y,6);line('#ffb3a0',2.5,[[x-4,y-4],[x+4,y+4]]);line('#ffb3a0',2.5,[[x+4,y-4],[x-4,y+4]]);}
  }
  const [,fy]=place(0,finish);
  ctx.setLineDash([6,5]);line('#efbb7c',2,[[left+10,fy],[right-10,fy]]);ctx.setLineDash([]);
  if(pass>=2&&fy>32&&fy<H){pill('#21232b',left+31,fy-27,78,20,3);text('#ffe4b4',13,'FINISH',left+42,fy-12);}
  ctx.restore();
 }
 // The machine is fixed and the cloth goes under its presser foot.
 pill('#221b22',499,294,318,94,13);pill('#b47959',511,276,318,90,13);pill('#dea987',518,281,312,15);
 pill('#120e17',676,305,81,40);text('#ffda9e',17,!running?'STOP':s.slow?'FEATHER':'FEED',684,331);
 if(pass>=3){
  const life=(limit-s.tick)/limit;
  pill('#372830',546,311,105,28,5);
  for(let j=0;j<10;j++)pill(j+.3<life*10?'#ffd18a':'#6a504e',556+j*8.7,320,6,10,2);
 }
 line('#fbe0b8',5,[[512,330],[455,330],[402,343],[375,345]]);
 line('#17202b',11,[[402,343],[371,345]]);line('#d4d4cc',3,[[399,338],[373,341],[365,350]]);
 dot('#221a21',pin[0],pin[1],7);dot('#f9dba0',pin[0],pin[1],3.3);
 if(pass>=3){
  const last=s.marks.at(-1);
  if(last&&!last.ok&&running){
   line('#ffbbad',3,[[355,341],[375,361]]);line('#ffbbad',3,[[375,341],[355,361]]);
  }
  pill('#2b2630',15,14,150,35);text('#ffe1b5',16,running?(s.slow?'LOW GEAR':'RUN GEAR'):(s.phase==='won'?'HEM COMPLETE':s.phase==='lost'?'RUN ENDED':'MOTOR OFF'),24,37);
 }
 if(running&&!reduced.matches)frame=requestAnimationFrame(draw);
}
function view(){
 $('#length').textContent=Math.floor(s.y)+' / '+finish+' cm';
 $('#damage').textContent=s.miss+' / '+maxMiss+' holes';
 $('#time').textContent=((limit-s.tick)*stepMs/1000).toFixed(1)+' s left';
 const label=s.phase==='ready'?'Follow the chalk. Slow down for the sharp turns.':s.phase==='won'?'Hem complete. Ready for another cut?':s.phase==='lost'?(s.miss>=maxMiss?'Too many holes. Slow before sharp bends.':'Out of time. Use full speed on the straights.'):s.marks.at(-1)&&!s.marks.at(-1).ok?'Missed the chalk. Steer back under the needle.':pass>=2&&inBend(s.y,2)?s.slow?'Low gear. Follow the corner.':'Tight turn ahead. Hold to slow.':s.slow?'Low gear. Release to run faster.':'Stitching the chalk line.';
 if($('#status').textContent!==label)$('#status').textContent=label;
 if(!running||reduced.matches)draw(performance.now());
 $('#start').textContent=running?'Reset':s.phase==='ready'?'Start':'Again';
 document.body.dataset.hem=JSON.stringify(s);
}
function buttons(){for(const k of Object.keys(controls))$('#'+k).setAttribute('aria-pressed',String(held(k)));}
function reset(){running=false;s=initial();previous=s;keys.clear();touches.clear();buttons();cancelAnimationFrame(frame);view();}
function start(){reset();running=true;began=performance.now();view();frame=requestAnimationFrame(draw);}
$('#start').onclick=()=>running?reset():start();
for(const k of Object.keys(controls)){
 const b=$('#'+k);b.onpointerdown=e=>{if(e.button!==0||!running)return;b.setPointerCapture(e.pointerId);touches.set(e.pointerId,k);buttons();};
 b.onpointerup=b.onpointercancel=b.onlostpointercapture=e=>{touches.delete(e.pointerId);buttons();};
}
window.addEventListener('keydown',e=>{
 if(e.altKey||e.metaKey||e.ctrlKey)return;
 if(running&&Object.values(controls).includes(e.code)){e.preventDefault();keys.add(e.code);buttons();return;}
 if(e.repeat)return;
 if(e.code==='KeyR')reset();
 if(e.code==='Enter'&&!running&&e.target.tagName!=='BUTTON'){e.preventDefault();start();}
});
window.addEventListener('keyup',e=>{keys.delete(e.code);buttons();});
window.addEventListener('blur',()=>{keys.clear();touches.clear();buttons();});
setInterval(()=>{
 if(!running)return;
 previous=s;s=step(s,{turn:Number(held('right'))-Number(held('left')),slow:held('slow')});began=performance.now();
 if(s.phase==='won'||s.phase==='lost'){running=false;keys.clear();touches.clear();buttons();cancelAnimationFrame(frame);beep(s.phase==='won'?720:218,.20);}
 else if(s.miss>previous.miss)beep(265);
 view();
},stepMs);
view();
