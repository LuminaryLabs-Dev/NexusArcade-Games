import {initial,step,ring,limit} from './model.mjs';
const $=id=>document.getElementById(id),tank=$('tank'),ns='http://www.w3.org/2000/svg';
const ids=['up','left','down','right'],kb=new Set(),touch=new Map(),on=id=>kb.has(id)||[...touch.values()].includes(id);
const fish=initial().fish.map((_,i)=>{
 const seg=document.createElementNS(ns,'path');
 seg.setAttribute('d','M-13 0l-8 -7v14zM-13 0Q-1 -12 13 0Q-1 12 -13 0Z');
 seg.setAttribute('fill',['#f1aee1','#b1e8d4','#ffd98c'][i]);seg.setAttribute('stroke','#192e35');seg.setAttribute('stroke-width','2');$('fish').append(seg);return seg;
});
let s=initial(),started=false,last=null,acc=0;
function draw(){
 Object.assign(tank.dataset,{x:s.x,y:s.y,tick:s.tick,phase:s.phase,fed:s.fed,started:String(started),positions:s.fish.map(f=>[f.x,f.y])});
 $('lure').setAttribute('transform',`translate(${s.x*6} ${s.y*3.7})`);
 $('schoolRange').setAttribute('cx',s.x*6);$('schoolRange').setAttribute('cy',s.y*3.7);
 let waiting=0;
 s.fish.forEach((f,i)=>{
  const angle=Math.atan2(f.vy*3.7,f.vx*6)*180/Math.PI,d=f.done?0:Math.hypot(f.x-s.x,f.y-s.y);
  if(d>=27)waiting++;
  const x=f.done?ring.x+5*(i-1):f.x,y=f.done?ring.y+2*(i%2):f.y;
  fish[i].setAttribute('transform',`translate(${x*6} ${y*3.7}) rotate(${f.done?-8:angle})`);
  fish[i].setAttribute('opacity',d>=27?.6:1);
 });
 $('meter').textContent=`Fed: ${s.fed}/3 · ${Math.ceil((limit-s.tick)/20)} seconds left`;
 const message=s.phase==='won'?'Three fish fed. Shift complete.':s.phase==='lost'?'The feeding shift ended. Restart and let the school catch up.':waiting>0?`${waiting} out of range. Move back toward the school.`:'Stay close and keep the lure in the gap.';
 if($('note').textContent!==message)$('note').textContent=message;
 $('start').disabled=started;
 for(const id of ids)$(id).setAttribute('aria-pressed',String(on(id)));
}
function clear(){kb.clear();touch.clear();}
function reset(){clear();s=initial();started=false;last=null;acc=0;draw();}
function start(){started=true;draw();}
$('start').addEventListener('click',start);$('restart').addEventListener('click',reset);
const keys={ArrowUp:'up',ArrowLeft:'left',ArrowDown:'down',ArrowRight:'right'};
addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.tagName!=='BUTTON'){e.preventDefault();start();}else if(e.key.toLowerCase()==='r'&&!e.repeat)reset();else if(keys[e.key]){e.preventDefault();kb.add(keys[e.key]);draw();}});
addEventListener('keyup',e=>{kb.delete(keys[e.key]);draw();});addEventListener('blur',()=>{clear();draw();});
document.addEventListener('visibilitychange',()=>{if(document.hidden){clear();last=null;acc=0;draw();}});
for(const id of ids){
 const b=$(id);b.addEventListener('pointerdown',e=>{e.preventDefault();touch.set(e.pointerId,id);b.setPointerCapture(e.pointerId);draw();});
 for(const ev of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(ev,e=>{touch.delete(e.pointerId);draw();});
}
function frame(now){
 if(started&&last!==null&&!document.hidden&&['ready','running'].includes(s.phase)){
  acc+=Math.min(now-last,100);
  while(acc>=50){acc-=50;s=step(s,Number(on('right'))-Number(on('left')),Number(on('down'))-Number(on('up')));}
  draw();
 }
 last=now;requestAnimationFrame(frame);
}
draw();requestAnimationFrame(frame);
