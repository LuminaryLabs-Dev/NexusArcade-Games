import {initial,step,bays,limit} from './model.mjs';
const $=id=>document.getElementById(id),rig=$('rig'),px=x=>13+5.5*x;
const ids=['left','wind','right'],kb=new Set(),touch=new Map(),on=id=>kb.has(id)||[...touch.values()].includes(id);
let s=initial(),started=false,last=null,acc=0,rotation=0;
const messages={'left overshoot':'The left tin rolled past its bay. Release that belt earlier.','right overshoot':'The right tin rolled past its bay. Release that belt earlier.',delivered:'Both tins stopped inside their bays. Shift complete.','shift ended':'The shift ended. Recharge with both belts released.'};
function draw(){
 const delivered=s.tins.filter(t=>t.done).length;
 Object.assign(rig.dataset,{tick:s.tick,spin:s.spin,phase:s.phase,last:s.last,delivered,started:String(started),x0:s.tins[0].x,x1:s.tins[1].x});
 $('wheel').setAttribute('transform',`rotate(${rotation%360} 64 248)`);
 $('spinFill').setAttribute('width',199*s.spin);
 s.tins.forEach((t,i)=>{
  const y=105+87*i;
  $(`drop${i}`).setAttribute('transform',`translate(${px(t.x)} ${y})`);
  const b=$(`bay${i}`);b.setAttribute('x',px(bays[i][0]));b.setAttribute('width',px(bays[i][1])-px(bays[i][0]));b.setAttribute('fill',t.done?'#c8db88':'#aeba7955');
  const g=$(`ghost${i}`),x=px(t.x+t.v*.86/.14);
  g.setAttribute('x1',x);g.setAttribute('x2',x);g.style.display=t.v>.08&&s.phase==='running'?'':'none';
  $(`belt${i}`).setAttribute('stroke-dashoffset',String(-t.x));
 });
 $('meter').textContent=`Flywheel: ${Math.round(100*s.spin)}% · Delivered: ${delivered}/2 · ${Math.ceil((limit-s.tick)/20)}s`;
 const message=messages[s.last]??(!started?'Wind to start storing power.':on('wind')&&(on('left')||on('right'))?'Release both belts before winding.':delivered===1?'One tin settled. Recharge before powering the other.':'Power a belt and let the tin coast.');
 if($('status').textContent!==message)$('status').textContent=message;
 $('start').disabled=started;
 for(const id of ids)$(id).setAttribute('aria-pressed',String(on(id)));
}
function clear(){kb.clear();touch.clear();}
function reset(){clear();s=initial();started=false;last=null;acc=0;rotation=0;draw();}
function start(){started=true;draw();}
$('start').addEventListener('click',start);$('restart').addEventListener('click',reset);
const keys={a:'left',' ':'wind',d:'right'};
addEventListener('keydown',e=>{const k=e.key.toLowerCase();if(k==='enter'&&e.target.tagName!=='BUTTON'){e.preventDefault();start();}else if(k==='r'&&!e.repeat)reset();else if(keys[k]&&!(k===' '&&e.target.tagName==='BUTTON'&&e.target.id!=='wind')){e.preventDefault();kb.add(keys[k]);draw();}});
addEventListener('keyup',e=>{kb.delete(keys[e.key.toLowerCase()]);draw();});addEventListener('blur',()=>{clear();draw();});
document.addEventListener('visibilitychange',()=>{if(document.hidden){clear();last=null;acc=0;draw();}});
for(const id of ids){
 const b=$(id);b.addEventListener('pointerdown',e=>{e.preventDefault();touch.set(e.pointerId,id);b.setPointerCapture(e.pointerId);draw();});
 for(const ev of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(ev,e=>{touch.delete(e.pointerId);draw();});
}
function frame(now){
 if(started&&last!==null&&!document.hidden&&['ready','running'].includes(s.phase)){
  acc+=Math.min(now-last,100);
  while(acc>=50){acc-=50;s=step(s,{wind:on('wind'),left:on('left'),right:on('right')});rotation+=18*s.spin;}
  draw();
 }
 last=now;requestAnimationFrame(frame);
}
draw();requestAnimationFrame(frame);
