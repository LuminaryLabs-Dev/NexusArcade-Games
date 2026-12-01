import {course,fresh,step,wind} from './model.mjs';
const $=id=>document.getElementById(id),scene=$('scene'),buttons=[...document.querySelectorAll('[data-action]')];
const n=n=>Number(n.toFixed(2)),pop=v=>[0,1,2].filter(i=>v&(1<<i)).length;
const target=$('targets'),l=course.landing;
target.innerHTML=course.rings.map((r,i)=>'<g><circle class="rings" id="ring'+i+'" cx="'+r.x+'" cy="'+r.y+'" r="'+r.r+'"/><text x="'+r.x+'" y="'+(r.y+5)+'" fill="#423324" font-size="16" font-weight="bold" text-anchor="middle">'+(i+1)+'</text></g>').join('')+'<circle cx="'+l.x+'" cy="'+l.y+'" r="'+l.r+'" fill="url(#cloth)" fill-opacity=".85" stroke="#733b30" stroke-width="3"/><path d="M735 207H781" stroke="#734438" stroke-width="6"/>';
let s=fresh(),prev=null,acc=0;
const keyboard=new Set(),pointers=new Map();
const key={ArrowLeft:'left',a:'left',ArrowRight:'right',d:'right',ArrowUp:'out',w:'out',ArrowDown:'in',s:'in'};
const active=a=>keyboard.has(a)||[...pointers.values()].includes(a);
function draw(){
 $('runner').setAttribute('transform','translate('+n(s.runner)+' 215)');
 $('kite').setAttribute('transform','translate('+n(s.x)+' '+n(s.y)+') rotate('+n(s.vx*3)+')');
 for(const [k,v] of Object.entries({x1:s.runner,y1:215,x2:s.x,y2:s.y}))$('line').setAttribute(k,n(v));
 $('breeze').setAttribute('transform','translate('+n(60*wind(s.tick))+' 0)');
 for(let i=0;i<3;i++)$('ring'+i).classList.toggle('done',!!(s.record&(1<<i)));
 const message=s.phase==='ready'?'Ready. Start moving or pay out line.':s.phase==='won'?'Survey complete. Kite down on the cloth.':s.reason==='roof'?'The kite hit the roof. Send out more line before you cross.':s.reason==='time'?'The survey timed out. Restart to try a new route.':s.record===7?'All rings marked. Reel down to the striped cloth.':'Fly the kite through the numbered rings.';
 if($('status').textContent!==message)$('status').textContent=message;
 $('readout').textContent=pop(s.record)+' / 3 rings marked · Line '+Math.round(s.len)+' · Wind '+Math.round(wind(s.tick)*100)+'%';
 Object.assign(scene.dataset,{ready:true,tick:s.tick,phase:s.phase,record:s.record,runner:n(s.runner),len:n(s.len),x:n(s.x),y:n(s.y),reason:s.reason??''});
 for(const b of buttons)b.classList.toggle('held',active(b.dataset.action));
}
function reset(){keyboard.clear();pointers.clear();s=fresh();acc=0;draw();}
function frame(t){
 if(prev!==null)acc+=Math.min(100,t-prev);prev=t;
 while(acc>=1000/60){
  acc-=1000/60;
  s=step(s,{run:Number(active('right'))-Number(active('left')),reel:Number(active('out'))-Number(active('in'))});
 }
 draw();requestAnimationFrame(frame);
}
document.addEventListener('keydown',e=>{
 const k=e.key.toLowerCase(),a=key[e.key]??key[k];
 if(k==='r'){if(!e.repeat)reset();return;}
 if(a){keyboard.add(a);e.preventDefault();}
});
document.addEventListener('keyup',e=>keyboard.delete(key[e.key]??key[e.key.toLowerCase()]));
for(const b of buttons){
 b.addEventListener('pointerdown',e=>{e.preventDefault();pointers.set(e.pointerId,b.dataset.action);b.setPointerCapture(e.pointerId);});
 for(const event of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(event,e=>pointers.delete(e.pointerId));
}
function clear(){keyboard.clear();pointers.clear();}
addEventListener('blur',clear);document.addEventListener('visibilitychange',()=>{if(document.hidden){clear();prev=null;acc=0;}});
$('restart').addEventListener('click',reset);
draw();requestAnimationFrame(frame);
