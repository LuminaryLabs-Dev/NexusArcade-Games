import {gates,windBands,initial,step} from './model.mjs';
const $=id=>document.getElementById(id), air=$('air'), rig=$('rig');
const keyboard=new Set(), pointers=new Map(), trail=[];
const compact=matchMedia('(max-width:560px)');
let s=initial(), previous=null, elapsed=0, running=false;
const windNames=['SINK','LIFT'];
$('wind').innerHTML=windBands.map(({lo,hi,sink},n)=>{
 const color=sink>0?'#ffce81':'#91ebdd', dy=sink>0?2:-2;
 return `<rect x="${lo}" y="7" width="${hi-lo}" height="76" fill="${color}" opacity=".075"/><path d="M${lo} 8v74M${hi} 8v74" stroke="${color}" opacity=".36" stroke-width=".25" stroke-dasharray="1 2"/><text x="${lo+1}" y="12" fill="${color}" font-size="2.1" font-weight="700">${windNames[n]}</text>`+
 [20,30,40,50,60,70,78].flatMap(y=>[lo+4,(lo+hi)/2,hi-4].map(x=>`<path d="M${x} ${y-dy}v${2*dy}m-1 ${-Math.sign(dy)} 1 ${Math.sign(dy)} 1 ${-Math.sign(dy)}" stroke="${color}" stroke-width=".34" opacity=".56" fill="none"/>`)).join('');
}).join('');
$('gates').innerHTML=gates.map(({x,lo,hi},i)=>`<g id="gate-${i}"><path class="opening" d="M${x} ${lo}v${hi-lo}" stroke="#b4dac4" stroke-width=".4" stroke-dasharray="1 1"/><path d="M${x-1.25} 7h2.5v${lo-7}h-2.5zM${x-1.25} ${hi}h2.5v${83-hi}h-2.5z" fill="url(#stripe)"/><path d="M${x-2} ${lo}h4M${x-2} ${hi}h4" stroke="#ffd382" stroke-width=".55"/><text x="${x+2.6}" y="${lo-1}" fill="#ffdc96" font-size="2.8" font-weight="700">${i+1}</text></g>`).join('');
function render(message){
 const view=compact.matches?65:122;
 air.setAttribute('viewBox',`${view===65?Math.max(-4,Math.min(s.x-14,55)):-4} 0 ${view} 90`);
 $('craft').setAttribute('transform',`translate(${s.x} ${s.y}) rotate(${Math.atan2(s.vy,s.vx)*22})`);
 $('trail').setAttribute('d',trail.map(([x,y],i)=>`${i?'L':'M'}${x} ${y}`).join(' '));
 gates.forEach((_,i)=>{$('gate-'+i).querySelector('.opening').setAttribute('stroke',i<s.next?'#94fbb4':'#b4dac4');$('gate-'+i).style.opacity=i<s.next?'.62':'1';});
 Object.assign(rig.dataset,{phase:s.phase,tick:s.tick,x:s.x,y:s.y,gate:s.next,last:s.last});
 $('count').textContent=`Gate ${s.next} / 3`; $('speed').textContent=`Speed ${s.vx.toFixed(2)}`;
 if(message)$('status').textContent=message;
 $('start').textContent=s.phase==='won'||s.phase==='lost'?'Fly again':'Launch';
 $('start').disabled=running;
}
function clear(){keyboard.clear();pointers.clear();paintControls();}
function active(key){return keyboard.has(key)||[...pointers.values()].includes(key);}
function paintControls(){for(const key of ['pull','dive'])$(key).dataset.held=active(key);}
function reset(){running=false;elapsed=0;previous=null;s=initial();trail.length=0;clear();render('Gate 1 is above you. The amber band pushes down; the teal one lifts.');}
function launch(){if(running)return;reset();running=true;s={...s,phase:'running'};render('In flight. Release both controls to level out.');}
function frame(now){
 if(running&&previous!==null){
  elapsed+=Math.min(100,now-previous);
  while(elapsed>=50&&running){
   elapsed-=50;
   s=step(s,Number(active('pull'))-Number(active('dive')));
   trail.push([s.x,s.y]);if(trail.length>26)trail.shift();
   let message='';
   if(s.phase==='won')message='Three gates clear. Fly again for a cleaner line.';
   else if(s.phase==='lost')message=(s.last==='stall'?'Stall. Release the pull earlier or dive for speed.':s.last.startsWith('missed')?`Missed gate ${s.next+1}. Fly between its two amber edges.`:`Hit the ${s.last}. Use shorter holds.`);
   else if(s.last)message=`Gate ${s.next} clear. Line up gate ${s.next+1}.`;
   if(['won','lost'].includes(s.phase)){running=false;clear();}
   render(message);
  }
 }
 previous=now;requestAnimationFrame(frame);
}
const keys={ArrowUp:'pull',ArrowDown:'dive'};
addEventListener('keydown',e=>{
 if(keys[e.key]){e.preventDefault();keyboard.add(keys[e.key]);paintControls();}
 else if(e.key==='Enter'&&!e.repeat&&!(e.target instanceof HTMLButtonElement)){e.preventDefault();launch();}
 else if(e.key.toLowerCase()==='r'&&!e.repeat)reset();
});
addEventListener('keyup',e=>{if(keys[e.key]){keyboard.delete(keys[e.key]);paintControls();}});
addEventListener('blur',clear);
document.addEventListener('visibilitychange',()=>{if(document.hidden){clear();previous=null;}});
for(const key of ['pull','dive']){
 const button=$(key);
 button.addEventListener('pointerdown',e=>{if(e.button!==0)return;e.preventDefault();button.setPointerCapture(e.pointerId);pointers.set(e.pointerId,key);paintControls();});
 for(const event of ['pointerup','pointercancel','lostpointercapture'])button.addEventListener(event,e=>{pointers.delete(e.pointerId);paintControls();});
}
$('start').addEventListener('click',launch);$('restart').addEventListener('click',reset);
compact.addEventListener('change',()=>render());
reset();requestAnimationFrame(frame);
