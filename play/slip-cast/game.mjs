import {newShot,step} from './model.mjs';
const el=id=>document.getElementById(id),scene=el('scene'),tickMS=55,pts=[];
let s=newShot(),sp=false,touch=new Set(),prev=null,carry=0;
function draw(){
 Object.assign(scene.dataset,{phase:s.phase,last:s.last,tick:s.tick,aim:s.aim,spin:s.spin,sweep:s.sweep,contact:s.contact,x:s.x});
 el('stone').setAttribute('transform',`translate(${s.x} ${s.y}) rotate(${s.spin*s.tick*8})`);
 el('guard').setAttribute('transform',`translate(${s.gx} ${s.gy}) rotate(${s.contact*s.tick*3})`);
 const ready=s.phase==='ready',running=s.phase==='running';
 el('aim').setAttribute('d',ready?`M12 31l${18*Math.cos(.044*s.aim)} ${18*Math.sin(.044*s.aim)}`:'');
 el('trail').setAttribute('d',pts.length?'M'+pts.join('L'):'');
 el('brush').setAttribute('transform',`translate(${s.x+5} ${s.y-1})`);
 el('brush').setAttribute('visibility',s.sweep&&running?'visible':'hidden');
 for(const k of ['up','down','spin','launch'])el(k).disabled=!ready;
 el('spin').textContent=s.spin===1?'Clockwise':'Counterclockwise';
 el('sweep').disabled=!running;el('sweep').setAttribute('aria-pressed',String(running&&(sp||touch.size>0)));
 el('status').textContent=ready?`Aim: ${s.aim===0?'straight':Math.abs(s.aim)+' '+(s.aim<0?'up':'down')}. Try 8 up with clockwise spin to go around the guard.`:running?s.x<54?'Let the stone curl toward the yellow stretch.':s.x<76?'In the yellow stretch: sweep to carry the stone.':'Past the sweep zone. Release to let it curl and stop.':s.phase==='won'?'In the house! Restart to try the other side.':s.last==='edge'?'Too much speed. The stone slid off the ice.':'Outside the house. Adjust your aim or sweep timing.';
}
function reset(){s=newShot();sp=false;touch.clear();pts.length=0;carry=0;draw();}
function cmd(a){if(s.phase==='ready'){s=step(s,a);draw();}}
const button={up:{aim:-1},down:{aim:1},spin:{flip:true},launch:{launch:true}};
for(const [id,a] of Object.entries(button))el(id).onclick=()=>cmd(a);
el('restart').onclick=reset;
const b=el('sweep');b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);touch.add(e.pointerId);draw();};
b.onpointerup=b.onpointercancel=b.onlostpointercapture=e=>{touch.delete(e.pointerId);draw();};
addEventListener('keydown',e=>{const k=e.key.toLowerCase(),id={arrowup:'up',arrowdown:'down',q:'spin',enter:'launch'}[k];if(!id&&![' ','r'].includes(k))return;e.preventDefault();if(k===' '){if(s.phase==='running')sp=true;draw();}else if(!e.repeat){if(k==='r')reset();else cmd(button[id]);}});
addEventListener('keyup',e=>{if(e.key===' '){sp=false;draw();}});addEventListener('blur',()=>{sp=false;touch.clear();draw();});
function frame(now){
 if(prev===null)prev=now;const dt=Math.min(180,now-prev);prev=now;
 if(s.phase==='running'){carry+=dt;
 while(carry>=tickMS&&s.phase==='running'){carry-=tickMS;s=step(s,{sweep:sp||touch.size>0});if(s.tick%2===0)pts.push(s.x.toFixed(2)+' '+s.y.toFixed(2));draw();}
 }
 requestAnimationFrame(frame);
}
draw();requestAnimationFrame(frame);
