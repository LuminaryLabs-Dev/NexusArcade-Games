import {reach,fresh,step} from './model.mjs';
const $=id=>document.getElementById(id),scene=$('scene'),dt=40;
const px=x=>33+1.22*x,py=y=>13+1.39*y;
$('sites').innerHTML=reach.houses.map((h,i)=>{
 const x=px(h.x),y=py(h.y),rX=reach.rangeX*1.22,rY=reach.rangeY*1.39;
 return '<g><rect id="pocket'+i+'" x="'+(x-rX)+'" y="'+(y-rY)+'" width="'+2*rX+'" height="'+2*rY+'" rx="8" fill="#dce7bb" fill-opacity=".14" stroke="#fff0b5" stroke-width="2" stroke-dasharray="5 4"/><path d="M'+(x-13)+' '+(y-2)+'l13-10 13 10v10h-26Z" fill="#905c46" stroke="#4b4939" stroke-width="2"/><path d="M'+(x-11)+' '+(y+1)+'h22" stroke="#daae7d"/><text x="'+x+'" y="'+(y+rY+15)+'" font-family="system-ui" font-size="14" fill="#183e3b" text-anchor="middle" font-weight="700">'+(i+1)+'</text></g>';
}).join('')+'<rect x="'+px(reach.exit)+'" y="43" width="12" height="162" fill="url(#exit-ribbon)"/><text x="'+(px(reach.exit)+18)+'" y="37" fill="#fce3aa" font-family="system-ui" font-size="14" font-weight="bold">EXIT</text>';
let s=fresh(),armed=false,last=null,acc=0;
const keys=new Set(),pointers=new Map(),held=a=>keys.has(a)||[...pointers.values()].includes(a);
function draw(){
 const xx=px(s.x),yy=py(s.y),h=reach.houses[s.boxes];
 const close=!!h&&Math.abs(s.x-h.x)<=reach.rangeX&&Math.abs(s.y-h.y)<=reach.rangeY;
 $('boat').setAttribute('transform','translate('+xx+' '+yy+') rotate('+(s.v*13)+')');
 $('flow').setAttribute('stroke-dashoffset',-(s.tick*1.4)%45);
 for(let i=0;i<3;i++)$('pocket'+i).setAttribute('opacity',i<s.boxes?.24:i===s.boxes?1:.6);
 $('cargo').innerHTML=reach.houses.map((q,i)=>i<s.boxes?'':'<rect x="'+(px(q.x)-4)+'" y="'+(py(q.y)-5)+'" width="8" height="7" rx="1" fill="#ffd482" stroke="#5d4230"/>').join('');
 const tether=$('tether');tether.style.display=held('hoist')&&close?'':'none';
 if(close){tether.setAttribute('x1',xx);tether.setAttribute('y1',yy);tether.setAttribute('x2',px(h.x));tether.setAttribute('y2',py(h.y));}
 const msg=s.phase==='ready'?'Ready. The river flows toward the exit.':s.phase==='won'?'Safe at the exit with all three boxes.':s.reason==='missed'?'Missed box '+(s.boxes+1)+'. Restart and get closer before it passes.':s.reason==='flood'?'Flood caught the skiff. Release the hoist between pickups.':s.reel?'Hoisting box '+(s.boxes+1):close?'In reach. Hold the hoist.':h?'Line up with box '+(s.boxes+1):'All boxes aboard. Release the hoist and head to the exit.';
 if($('status').textContent!==msg)$('status').textContent=msg;
 $('count').textContent=s.boxes+' / 3 boxes · Hoist '+s.reel+' / '+reach.reelTicks+' · '+Math.max(0,Math.ceil((reach.deadline-s.tick)*dt/1000))+' s to flood';
 $('start').disabled=armed||s.phase!=='ready';
 for(const a of ['left','right','hoist'])$(a).classList.toggle('held',held(a));
 Object.assign(scene.dataset,{ready:true,phase:s.phase,tick:s.tick,x:s.x,y:s.y,boxes:s.boxes,reel:s.reel,reason:s.reason,close,hoist:held('hoist')});
}
function start(){if(!armed&&s.phase==='ready'){armed=true;acc=0;last=null;draw();}}
function clear(){keys.clear();pointers.clear();}
function restart(){clear();s=fresh();armed=false;last=null;acc=0;draw();}
$('start').onclick=start;$('restart').onclick=restart;
const bind={ArrowLeft:'left',ArrowRight:'right',Space:'hoist'};
document.addEventListener('keydown',e=>{
 const a=bind[e.code];if(a){e.preventDefault();keys.add(a);draw();}
 else if(e.code==='Enter'&&!(e.target instanceof HTMLButtonElement)){e.preventDefault();start();}
 else if(e.key.toLowerCase()==='r'&&!e.repeat)restart();
});
document.addEventListener('keyup',e=>{const a=bind[e.code];if(a){keys.delete(a);draw();}});
for(const a of ['left','right','hoist']){
 const b=$(a);
 b.addEventListener('pointerdown',e=>{e.preventDefault();pointers.set(e.pointerId,a);b.setPointerCapture(e.pointerId);draw();});
 for(const ev of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(ev,e=>{pointers.delete(e.pointerId);draw();})
}
addEventListener('blur',()=>{clear();draw()});
document.addEventListener('visibilitychange',()=>{last=null;acc=0;if(document.hidden)clear();draw();});
function frame(t){
 if(last!==null&&armed)acc+=Math.min(100,t-last);last=t;
 const before=s;
 while(acc>=dt&&armed){acc-=dt;s=step(s,{start:true,steer:Number(held('right'))-Number(held('left')),hoist:held('hoist')});if(s.phase==='won'||s.phase==='lost')armed=false;}
 if(s!==before)draw();requestAnimationFrame(frame);
}
draw();requestAnimationFrame(frame);
