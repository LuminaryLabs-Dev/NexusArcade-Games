import {fresh,step,maxTicks,limit,surface} from './model.mjs';
const $=id=>document.getElementById(id),scene=$('scene'),dt=90;
let s=fresh(),armed=false,queued=false,last=null,acc=0;
const keys=new Set(),pointers=new Map(),held=k=>keys.has(k)||[...pointers.values()].includes(k);
const clamp=(a,l,r)=>Math.min(r,Math.max(l,a));
function figure(x,y,t,fill,crouch){
 const knees=crouch?11:0;
 return `<g transform="translate(${x} ${y}) rotate(${t})"><path d="M-7 -21l-9 20H-8m13-20 10 20h9" stroke="#f7d5a0" stroke-width="5" fill="none" stroke-linecap="round"/><rect x="-12" y="${-51+knees}" width="23" height="${31-knees}" rx="5" fill="${fill}" stroke="#e4c18f" stroke-width="2"/><circle cy="${-61+knees}" r="10" fill="#e0b289" stroke="#fadea5"/><path d="M-13 ${-63+knees}H13L7 ${-70+knees}H-7Z" fill="#34453b"/><path d="M-11 ${-44+knees}l-19 10m41-10 19 9" stroke="#edc69b" stroke-width="4" stroke-linecap="round"/></g>`;
}
function draw(){
 const player=armed&&['ready','rolling'].includes(s.phase),wet=surface(s),me=clamp(s.me/limit,-1,1),op=clamp(s.op/limit,-1,1);
 let ys=Array.from({length:5},(_,i)=>161+i*10+s.theta%48/6);
 $('bark-lines').innerHTML=ys.map((y,i)=>`<path d="M66 ${y}Q315 ${y-6} 583 ${y+2}" fill="none" stroke="${i===2?'#edb687':'#694f3c'}" stroke-width="2" opacity=".7"/>`).join('');
 $('drum').setAttribute('transform',`rotate(${s.theta} 326 277)`);
 $('you').innerHTML=figure(214+me*46,s.last==='player'||s.last==='both'?208:163-s.air*3,me*22,'#668f7b',held('crouch')&&!s.air);
 $('rival').innerHTML=figure(436+op*46,s.last==='rival'||s.last==='both'?208:163,op*22,'#b77b68',false);
 $('balance').innerHTML=[[192,'YOU',me,wet.me],[458,'RIVAL',op,wet.op]].map(([x,n,u,w])=>`<g transform="translate(${x} 247)"><text y="-15">${n}${w?' · WET':''}</text><path d="M-82 0H82m-164-7v14m164-14v14M0-5v10" stroke="#dfd1a7" stroke-width="2"/><circle cx="${u*80}" r="7" fill="${Math.abs(u)>.65?'#ffad84':'#e1e3ab'}" stroke="#334b43"/></g>`).join('');
 const msg=s.phase==='won'?'Rival in the river. You stayed up!':s.phase==='lost'?'You slipped off the log.':s.phase==='draw'?(s.last==='timer'?'Time. Both rollers stayed up.':'Both fell. Draw.'):!armed?'Start the duel.':s.air?'Airborne. The log keeps rolling.':Math.abs(s.me)>=.70&&s.cool===0?'Hop, then reverse your steps.':Math.abs(me)>.68?'Near the edge. Crouch to settle.':wet.me?'Wet bark under your feet.':'Turn the log, then steady yourself.';
 if($('status').textContent!==msg)$('status').textContent=msg;
 $('readout').textContent=`Roll ${s.omega.toFixed(1)} · ${s.cool?'Hop cooling':'Hop ready'} · ${Math.ceil((maxTicks-s.tick)*dt/1000)} s`;
 $('start').disabled=armed||s.phase!=='ready';$('hop').disabled=!player||s.cool>0;
 for(const k of ['left','right','crouch']){$(k).disabled=!player;$(k).classList.toggle('on',held(k));}
 Object.assign(scene.dataset,{phase:s.phase,tick:s.tick,theta:s.theta,omega:s.omega,me:s.me,rival:s.op,air:s.air,cool:s.cool,wetMe:wet.me,wetRival:wet.op,last:s.last});
}
function start(){if(!armed&&s.phase==='ready'){armed=true;acc=0;last=null;draw();}}
function clear(){keys.clear();pointers.clear();queued=false;}
function reset(){s=fresh();armed=false;last=null;acc=0;clear();draw();}
function hop(){if(armed&&s.cool===0)queued=true;}
$('start').onclick=start;$('restart').onclick=reset;$('hop').onclick=hop;
const bind={ArrowLeft:'left',ArrowRight:'right',ArrowDown:'crouch'};
document.addEventListener('keydown',e=>{
 const k=bind[e.code];if(k){e.preventDefault();if(armed){keys.add(k);draw();}}
 else if(e.code==='Space'&&armed){e.preventDefault();if(!e.repeat)hop();}
 else if(e.code==='Enter'&&!(e.target instanceof HTMLButtonElement)){e.preventDefault();start();}
 else if(e.code==='KeyR'&&!e.repeat)reset();
});
document.addEventListener('keyup',e=>{const k=bind[e.code];if(k){keys.delete(k);draw();}});
for(const k of ['left','right','crouch']){
 const b=$(k);b.addEventListener('pointerdown',e=>{e.preventDefault();if(armed){pointers.set(e.pointerId,k);b.setPointerCapture(e.pointerId);draw();}});
 for(const event of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(event,e=>{pointers.delete(e.pointerId);draw();});
}
addEventListener('blur',()=>{clear();draw();});
document.addEventListener('visibilitychange',()=>{last=null;acc=0;if(document.hidden)clear();draw();});
function frame(t){
 if(last!==null&&armed&&!document.hidden)acc+=Math.min(100,t-last);last=t;const before=s;
 while(acc>=dt&&armed){
  acc-=dt;s=step(s,{start:true,dir:Number(held('right'))-Number(held('left')),crouch:held('crouch'),hop:queued});queued=false;
  if(!['ready','rolling'].includes(s.phase)){armed=false;clear();}
 }
 if(before!==s)draw();requestAnimationFrame(frame);
}
draw();requestAnimationFrame(frame);
