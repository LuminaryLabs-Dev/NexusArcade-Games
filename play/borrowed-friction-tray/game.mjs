import {fresh,step,bays,totalGrip,minGrip,maxTicks} from './model.mjs';
const $=id=>document.getElementById(id),scene=$('scene'),dt=115;
const xpx=x=>68+x*4.9, ypx=x=>154+Math.max(0,(x-72)*1.10);
let s=fresh(),armed=false,last=null,acc=0;
const keys=new Set(),pointers=new Map(),held=k=>keys.has(k)||[...pointers.values()].includes(k);
function brakePreview(){
 if(s.phase!=='carrying'||Math.abs(s.v)<.15)return null;
 let q=s;for(let i=0;i<80;i++){
  q=step(q,{level:true});
  if(q.parked.length>s.parked.length)return {x:bays[s.parked.length],safe:true};
  if(q.phase==='lost'||Math.abs(q.v)<.20)return {x:q.x,safe:false};
 }
 return null;
}
function draw(){
 const active=armed&&(s.phase==='ready'||s.phase==='carrying'), n=s.parked.length, p=brakePreview();
 $('tray').setAttribute('transform',`rotate(${(Number(held('right'))-Number(held('left')))*2*(held('level')?0:1)} 325 170)`);
 $('mat-layer').innerHTML=`<rect x="${xpx(23)}" y="143" width="68" height="31" rx="5" fill="#524f3d" stroke="#dec28c"/><rect x="${xpx(23)}" y="143" width="${68*s.mat/totalGrip}" height="31" rx="5" fill="#d2a45f"/><rect x="${xpx(23)}" y="143" width="${68*s.mat/totalGrip}" height="31" rx="5" fill="url(#mat)"/>`;
 $('bay').innerHTML=bays.map((q,i)=>`<g transform="translate(${xpx(q)} ${ypx(q)})"><ellipse rx="19" ry="18" fill="${i<n?'#587e65':'none'}" stroke="${i===n?'#fed594':'#9fb6ab'}" stroke-width="${i===n?3:1.5}"/><text y="48">${i+1}</text></g>`).join('');
 const mark=p?Math.max(0,Math.min(109,p.x)):0;
 $('forecast').innerHTML=p?`<ellipse cx="${xpx(mark)}" cy="${ypx(mark)}" rx="16" ry="20" fill="none" stroke="${p.safe?'#daffb4':'#f7c2a1'}" stroke-width="3" stroke-dasharray="4 3"/>`:'';
 $('puck').setAttribute('transform',`translate(${xpx(Math.max(0,Math.min(109,s.x)))} ${ypx(s.x)})`);
 $('puck').setAttribute('opacity',s.phase==='lost'&&s.last==='spill'?'.32':'1');
 $('puck-label').textContent=Math.min(2,n+1);
 $('tray-note').textContent=p?(p.safe?'LEVEL NOW TO PARK':'DASHED MARK = PROJECTED STOP'):`MAT RESERVE: ${s.mat} / ${totalGrip}`;
 const note=s.phase==='won'?'Both loads parked.':s.phase==='lost'?(s.last==='spill'?'The load slid off the tray.':'Time ran out.'):!armed?'Start, then hold Level on the mat.':s.last==='parked'?'First load parked. Use the remaining grip.':s.mat===0&&s.grip<minGrip?'Not enough grip left to hold this bay. Restart to try again.':s.x>=24&&s.x<=36?(s.grip>=6?'Enough grip. Tilt right to leave the mat.':'Hold Level while still to collect grip.'):p?.safe?'Level now and let the load settle.':'Guide the load to its marked bay and level to stop.';
 if($('status').textContent!==note)$('status').textContent=note;
 $('readout').textContent=`Grip ${s.grip} · mat ${s.mat} · speed ${Math.abs(s.v).toFixed(1)} · ${n}/2 parked · ${Math.ceil((maxTicks-s.tick)*dt/1000)} s`;
 $('start').disabled=armed||s.phase!=='ready';
 for(const k of ['left','level','right']){$(k).classList.toggle('on',held(k));$(k).disabled=!active;}
 Object.assign(scene.dataset,{x:s.x,v:s.v,grip:s.grip,mat:s.mat,phase:s.phase,tick:s.tick,parked:s.parked.join(','),last:s.last,safeStop:p?.safe??false});
}
function start(){if(!armed&&s.phase==='ready'){armed=true;last=null;acc=0;draw();}}
function clear(){keys.clear();pointers.clear();}
function restart(){clear();s=fresh();armed=false;last=null;acc=0;draw();}
$('start').onclick=start;$('restart').onclick=restart;
const bind={ArrowLeft:'left',ArrowRight:'right',ArrowDown:'level'};
document.addEventListener('keydown',e=>{
 const k=bind[e.code];if(k){e.preventDefault();if(armed){keys.add(k);draw();}}
 else if(e.code==='Enter'&&!(e.target instanceof HTMLButtonElement)){e.preventDefault();start();}
 else if(e.code==='KeyR'&&!e.repeat)restart();
});
document.addEventListener('keyup',e=>{const k=bind[e.code];if(k){keys.delete(k);draw();}});
for(const k of ['left','level','right']){
 const b=$(k);b.addEventListener('pointerdown',e=>{e.preventDefault();if(armed){pointers.set(e.pointerId,k);b.setPointerCapture(e.pointerId);draw();}});
 for(const event of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(event,e=>{pointers.delete(e.pointerId);draw();});
}
addEventListener('blur',()=>{clear();draw();});
document.addEventListener('visibilitychange',()=>{last=null;acc=0;if(document.hidden)clear();draw();});
function frame(t){
 if(last!==null&&armed&&!document.hidden)acc+=Math.min(100,t-last);last=t;const before=s;
 while(acc>=dt&&armed){
  acc-=dt;s=step(s,{start:true,dir:Number(held('right'))-Number(held('left')),level:held('level')});
  if(s.phase==='lost'||s.phase==='won'){armed=false;clear();}
 }
 if(before!==s)draw();requestAnimationFrame(frame);
}
draw();requestAnimationFrame(frame);
