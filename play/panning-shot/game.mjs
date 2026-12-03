import {initial,step,zones} from './model.mjs';
const $=id=>document.getElementById(id), held=new Set(), pointers=new Map();
let s=initial(),pace=0,shoot=false,active=false,clock=0,prev,shown='',flash=0;
const h=k=>held.has(k)||[...pointers.values()].includes(k);
function paint(){
 const zone=zones.findIndex(([a,b])=>s.bike>=a&&s.bike<=b);
 $('world').setAttribute('transform',`translate(${360-s.aim*20} 0)`);
 $('mark').setAttribute('d','M400 267H860M1260 267H1760');
 $('bike').setAttribute('transform',`translate(${360+(s.bike-s.aim)*20} ${Math.sin(s.tick*.9)*1.4})`);
 $('progress').setAttribute('cx',24+Math.min(1,s.bike/97)*672);
 $('streak').setAttribute('opacity',s.pending&&Math.abs(s.bike-s.aim)<8&&((!h('right'))||pace!==Number(s.bike>=47))?'.8':'0');
 for(const i of [0,1]){const v=$('shot'+i);v.dataset.sharp=s.shots[i];v.textContent=(i?'Straight':'Fence')+' · '+(s.shots[i]?'Sharp':zone===i?'In range':'—');}
 $('pace').textContent=pace?'Fast':'Normal';$('pace').setAttribute('aria-pressed',!!pace);
 const last=s.last?({'sharp':'Sharp photo!','off center':'Missed the frame.','motion blur':'Motion blur. Keep panning at the rider’s speed.','outside photo zone':'Shoot inside a gold stretch.','photo already sharp':'You already got this photo.'})[s.last]:'';
 const msg=s.phase==='won'?'Two sharp photos. Ride complete!':s.phase==='lost'?'Ride over. Reset and try again.':!active?'Start the ride, then hold Pan → to track the cyclist.':s.pending?'Exposure open. Keep panning.':(last?last+'  ':'')+(zone>=0?'Gold zone: '+(zone?'straight.':'fence.'):s.bike>=43&&s.bike<63?'Straight ahead: switch to fast pace.':'Track the rider.');
 if(msg!==shown){$('status').textContent=msg;shown=msg;}
 Object.assign(document.body.dataset,{phase:s.phase,tick:s.tick,bike:s.bike,aim:s.aim,shots:s.shots.map(Number).join(''),last:s.last,flash:flash>0});
}
function reset(){s=initial();pace=0;shoot=false;active=false;clock=0;flash=0;held.clear();pointers.clear();paint();}
function start(){if(s.phase==='ready'&&!active){clock=0;active=true;paint();}}
function toggle(){pace=1-pace;paint();}
window.addEventListener('keydown',e=>{
 const k=e.code;if(!['ArrowLeft','ArrowRight','Space','ShiftLeft','ShiftRight','Enter','KeyR'].includes(k))return;
 if((k==='Enter'||k==='Space')&&e.target instanceof HTMLButtonElement)return;
 e.preventDefault();if(k==='ArrowLeft'||k==='ArrowRight')held.add(k==='ArrowLeft'?'left':'right');
 if(!e.repeat){if(k==='Space')shoot=true;if(k.startsWith('Shift'))toggle();if(k==='Enter')start();if(k==='KeyR')reset();}
});
window.addEventListener('keyup',e=>{if(e.code==='ArrowLeft')held.delete('left');if(e.code==='ArrowRight')held.delete('right');});
window.addEventListener('blur',()=>{held.clear();pointers.clear();});
for(const k of ['left','right']){const b=$(k);b.addEventListener('pointerdown',e=>{e.preventDefault();b.setPointerCapture(e.pointerId);pointers.set(e.pointerId,k);});for(const ev of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(ev,e=>pointers.delete(e.pointerId));}
$('start').onclick=start;$('restart').onclick=reset;
for(const [id,action] of [['pace',toggle],['shoot',()=>{shoot=true;}]]){const b=$(id);b.addEventListener('pointerdown',e=>{if(e.pointerType==='touch'){e.preventDefault();action();}});b.onclick=e=>{if(e.pointerType!=='touch')action();};}
function frame(now){clock+=Math.min(160,now-(prev??now));prev=now;if(active){while(clock>=80){clock-=80;if(!['won','lost'].includes(s.phase)){const p=s.pending;s=step(s,{pan:Number(h('right'))-Number(h('left')),pace,shoot});if(shoot&&s.pending&&!p)flash=2;shoot=false;}else flash=0;if(flash)flash--;paint();}}else clock=0;requestAnimationFrame(frame);}
paint();requestAnimationFrame(frame);
