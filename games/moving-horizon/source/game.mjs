import {course,step,fresh} from './model.mjs';
const $=id=>document.getElementById(id),scene=$('scene'),origin=100,dt=30;
let s=fresh(),armed=false,last=null,acc=0;
const keys=new Set(),pointers=new Map(),held=a=>keys.has(a)||[...pointers.values()].includes(a);
const yy=(y,top,h)=>top+y*h/180;
function gates(field,range,top,h){
 return field.gates.map(g=>{
  const x=origin+(g.x-field.x)*517/range,y1=yy(g.y-g.r,top,h),y2=yy(g.y+g.r,top,h),cy=yy(g.y,top,h);
  return '<g data-gap="'+g.i+'" data-y="'+g.y+'"><path d="M'+x+' '+top+'V'+y1+'M'+x+' '+y2+'V'+(top+h)+'" stroke="#2d6253" stroke-width="22"/><path d="M'+(x-5)+' '+top+'V'+y1+'M'+(x+5)+' '+y2+'V'+(top+h)+'" stroke="#77a574" stroke-width="4"/><path d="M'+(x-13)+' '+y1+'h26M'+(x-13)+' '+y2+'h26" stroke="#ffe7a2" stroke-width="3"/><text x="'+(x+15)+'" y="'+(cy+5)+'" font-family="system-ui" font-size="15" fill="#214b43" font-weight="bold">'+(g.i+1)+'</text></g>';
 }).join('');
}
function draw(){
 $('near').innerHTML=gates(s.nearest,course.near.range,40,159);
 $('far').innerHTML=gates(s.outer,course.far.range,239,79);
 for(const [name,field,caption] of [['near',s.nearest,'Near · quick'],['far',s.outer,'Far · wide']]){
  $(''+name+'-label').textContent=caption+' · '+((s.tick-field.tick)*dt)+' ms old';
  $(name).dataset.sample=field.tick;
 }
 $('fly').setAttribute('transform','translate('+origin+' '+yy(s.y,40,159)+') rotate('+(s.v*12)+')');
 $('ghost').setAttribute('cx',origin);$('ghost').setAttribute('cy',yy(s.outer.y,239,79));
 const msg=s.phase==='ready'?'Ready. The first opening is already visible in the far view.':s.phase==='won'?'Far bank reached. All three gaps cleared.':s.phase==='lost'?'Clipped the reeds at gap '+(s.crash+1)+'. Restart to try again.':s.gate+' / 3 gaps cleared';
 if($('status').textContent!==msg)$('status').textContent=msg;
 $('start').disabled=armed||s.phase!=='ready';
 for(const a of ['up','down'])$(a).classList.toggle('held',held(a));
 Object.assign(scene.dataset,{ready:true,phase:s.phase,tick:s.tick,gate:s.gate,crash:s.crash??'',y:s.y,nearY:s.nearest.y});
}
function start(){if(!armed&&s.phase==='ready'){armed=true;acc=0;last=null;draw();}}
function release(){keys.clear();pointers.clear();}
function restart(){release();s=fresh();armed=false;acc=0;last=null;draw();}
$('start').onclick=start;$('restart').onclick=restart;
const bind={ArrowUp:'up',ArrowDown:'down'};
document.addEventListener('keydown',e=>{
 const a=bind[e.code];if(a){e.preventDefault();keys.add(a);draw();}
 else if(e.code==='Enter'&&!(e.target instanceof HTMLButtonElement)){e.preventDefault();start();}
 else if(e.key.toLowerCase()==='r'&&!e.repeat)restart();
});
document.addEventListener('keyup',e=>{if(bind[e.code]){keys.delete(bind[e.code]);draw();}});
for(const a of ['up','down']){
 const b=$(a);
 b.addEventListener('pointerdown',e=>{e.preventDefault();pointers.set(e.pointerId,a);b.setPointerCapture(e.pointerId);draw();});
 for(const k of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(k,e=>{pointers.delete(e.pointerId);draw();});
}
addEventListener('blur',()=>{release();draw()});
document.addEventListener('visibilitychange',()=>{last=null;acc=0;if(document.hidden)release();draw();});
function frame(t){
 if(last!==null&&armed)acc+=Math.min(90,t-last);last=t;
 const before=s;
 while(acc>=dt&&armed){acc-=dt;s=step(s,{start:true,alt:Number(held('down'))-Number(held('up'))});if(s.phase==='lost'||s.phase==='won')armed=false;}
 if(s!==before)draw();requestAnimationFrame(frame);
}
draw();requestAnimationFrame(frame);
