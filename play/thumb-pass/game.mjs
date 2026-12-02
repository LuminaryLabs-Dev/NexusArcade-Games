import {fresh,step,look,pass,maxTicks} from './model.mjs';
const $=id=>document.getElementById(id),scene=$('scene'),dt=80;
const pivots={Thumb:[224,148],Index:[359,105],Middle:[303,119]};
$('positions').innerHTML=Object.entries(pivots).map(([k,[x,y]])=>'<g id="pos-'+k+'"><circle cx="'+x+'" cy="'+y+'" r="9" fill="#973e34" stroke="#ffdfaa" stroke-width="2"/><text x="'+x+'" y="'+(y-15)+'" text-anchor="middle" font-family="system-ui" font-weight="bold" font-size="16" fill="#ffe7b4" stroke="#3a3044" stroke-width="3" paint-order="stroke">'+k+'</text></g>').join('');
let s=fresh(),armed=false,last=null,acc=0;
const keys=new Set(),pointers=new Map(),held=a=>keys.has(a)||[...pointers.values()].includes(a);
const point=(x,y,a)=>[x+59*Math.cos(a*Math.PI/180),y+59*Math.sin(a*Math.PI/180)];
function draw(){
 const q=look(s),ok=s.phase==='spinning'&&q.angle&&q.speed,[x,y]=pivots[s.grip];
 $('sweep').setAttribute('cx',x);$('sweep').setAttribute('cy',y);
 const left=point(x,y,q.target.angle-q.target.width),right=point(x,y,q.target.angle+q.target.width);
 $('window').setAttribute('d','M'+left.join(' ')+'A59 59 0 0 1 '+right.join(' '));
 $('window').setAttribute('stroke',ok?'#e4f3a0':'#e7ad72');
 $('pen').setAttribute('transform','translate('+x+' '+y+') rotate('+s.angle+')');
 $('pen').setAttribute('opacity',s.phase==='lost'?'.38':'1');
 for(const k of Object.keys(pivots))$('pos-'+k).setAttribute('opacity',k===s.grip||k===q.target.name?'1':'.54');
 const msg=s.phase==='ready'?'Ready on thumb. Start, then feed the spin.':s.phase==='won'?'Back on thumb. All three passes complete.':s.phase==='lost'?{angle:'Dropped: the gold tip was outside the arc.',speed:'Dropped: spin was outside the speed band.',timeout:'Time ran out.'}[s.reason]:ok?'PASS NOW':q.angle?'Angle lined up. Adjust speed.':'Next finger: '+q.target.name;
 if($('status').textContent!==msg)$('status').textContent=msg;
 $('meter').textContent=s.passes+' / 3 passes · speed '+s.speed.toFixed(1)+' (needs '+q.target.min.toFixed(1)+'–'+q.target.max.toFixed(1)+') · '+Math.ceil(Math.max(0,maxTicks-s.tick)*dt/1000)+' s';
 $('start').disabled=armed||s.phase!=='ready';$('pass').disabled=s.phase!=='spinning';$('pass').classList.toggle('catch',ok);
 for(const a of ['flick','damp'])$(a).classList.toggle('held',held(a));
 Object.assign(scene.dataset,{ready:true,phase:s.phase,tick:s.tick,angle:s.angle,speed:s.speed,passes:s.passes,grip:s.grip,reason:s.reason,aligned:q.angle,open:ok});
}
function start(){if(!armed&&s.phase==='ready'){armed=true;acc=0;last=null;draw();}}
function clear(){keys.clear();pointers.clear();}
function restart(){clear();s=fresh();armed=false;last=null;acc=0;draw();}
function transfer(){s=pass(s);if(s.phase==='won'||s.phase==='lost')armed=false;draw();}
$('start').onclick=start;$('restart').onclick=restart;$('pass').onclick=transfer;
const bind={ArrowRight:'flick',ArrowLeft:'damp'};
document.addEventListener('keydown',e=>{
 const a=bind[e.code];if(a){e.preventDefault();keys.add(a);draw();}
 else if(e.code==='Enter'&&!(e.target instanceof HTMLButtonElement)){e.preventDefault();start();}
 else if(e.code==='Space'&&!(e.target instanceof HTMLButtonElement)){e.preventDefault();if(!e.repeat)transfer();}
 else if(e.key.toLowerCase()==='r'&&!e.repeat)restart();
});
document.addEventListener('keyup',e=>{const a=bind[e.code];if(a){keys.delete(a);draw();}});
for(const a of ['flick','damp']){
 const b=$(a);
 b.addEventListener('pointerdown',e=>{e.preventDefault();pointers.set(e.pointerId,a);b.setPointerCapture(e.pointerId);draw();});
 for(const ev of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(ev,e=>{pointers.delete(e.pointerId);draw();});
}
addEventListener('blur',()=>{clear();draw()});
document.addEventListener('visibilitychange',()=>{last=null;acc=0;if(document.hidden)clear();draw();});
function frame(t){
 if(last!==null&&armed)acc+=Math.min(100,t-last);last=t;
 const before=s;
 while(acc>=dt&&armed){acc-=dt;s=step(s,{start:true,drive:Number(held('flick'))-Number(held('damp'))});if(s.phase==='lost')armed=false;}
 if(s!==before)draw();requestAnimationFrame(frame);
}
draw();requestAnimationFrame(frame);
