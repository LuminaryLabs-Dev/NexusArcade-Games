import {initial,step,walls,bay} from './model.mjs';
const $=id=>document.getElementById(id),rig=$('rig'), keys={ArrowLeft:'left',ArrowRight:'right',ArrowUp:'up',ArrowDown:'down',q:'ccw',e:'cw'};
const names=Object.values(keys),held=new Set(),pointers=new Map();
let s=initial(),prev=null,dt=0;
$('walls').innerHTML=walls.map(({x,y,w,h})=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="url(#stripe)" stroke="#1a2521" stroke-width=".28"/>`).join('');
for(const [key,v] of Object.entries({x:bay.x,y:bay.y,width:bay.w,height:bay.h}))$('bay').setAttribute(key,v);
const active=k=>held.has(k)||[...pointers.values()].includes(k);
function mark(){for(const n of names)$(n).dataset.held=active(n);}
function clear(){held.clear();pointers.clear();mark();}
function render(){
 $('bench').setAttribute('transform',`translate(${s.x} ${s.y}) rotate(${s.a})`);
 $('bench').querySelector('rect').setAttribute('fill',s.hit?'#ff9378':s.phase==='won'?'#c0e7a3':'#d99755');
 Object.assign(rig.dataset,{phase:s.phase,tick:s.tick,x:s.x,y:s.y,a:s.a,hit:s.hit});
 $('start').disabled=s.phase==='running';$('start').textContent=s.phase==='won'?'Carry again':'Start';
 const t=s.phase==='won'?'Delivered. The whole bench is inside the bay.':s.hit?'The bench caught the frame. Back up or turn.':s.phase==='ready'?'The first opening is wide enough for the bench end, not its side.':s.x<49?'Turn the bench flat to thread the first door.':s.y<49?'Now turn lengthwise to enter the delivery bay.':'Slide the entire bench into the marked bay.';
 if($('status').textContent!==t)$('status').textContent=t;
}
function reset(){clear();s=initial();prev=null;dt=0;render();}
function start(){if(s.phase==='running')return;reset();s={...s,phase:'running'};render();}
function frame(t){
 if(s.phase==='running'&&prev!==null){
  dt+=Math.min(100,t-prev);
  while(dt>=50&&s.phase==='running'){
   dt-=50;
   const dx=Number(active('right'))-Number(active('left')),dy=Number(active('down'))-Number(active('up')),turn=Number(active('cw'))-Number(active('ccw'));
   if(dx||dy||turn){s=step(s,{dx,dy,turn});if(s.phase==='won')clear();render();}
  }
 }
 prev=t;requestAnimationFrame(frame);
}
addEventListener('keydown',e=>{const k=e.key.length===1?e.key.toLowerCase():e.key;if(keys[k]){e.preventDefault();held.add(keys[k]);mark();}
 else if(k==='Enter'&&!e.repeat&&!(e.target instanceof HTMLButtonElement)){e.preventDefault();start();}
 else if(k==='r'&&!e.repeat)reset();});
addEventListener('keyup',e=>{const k=e.key.length===1?e.key.toLowerCase():e.key;if(keys[k]){held.delete(keys[k]);mark();}});
addEventListener('blur',clear);document.addEventListener('visibilitychange',()=>{if(document.hidden){clear();prev=null;}});
for(const k of names){
 const e=$(k);e.addEventListener('pointerdown',p=>{if(p.button!==0)return;p.preventDefault();e.setPointerCapture(p.pointerId);pointers.set(p.pointerId,k);mark();});
 for(const ev of ['pointerup','pointercancel','lostpointercapture'])e.addEventListener(ev,p=>{pointers.delete(p.pointerId);mark();});
}
$('start').addEventListener('click',start);$('restart').addEventListener('click',reset);reset();requestAnimationFrame(frame);
