import {initial,step,flight,limit} from './model.mjs';
const $=id=>document.getElementById(id), yard=$('yard'),svg='http://www.w3.org/2000/svg',ids=['left','right','tipLeft','tipRight'];
const circle=(group,r)=>{const c=document.createElementNS(svg,'circle');c.setAttribute('r',r);$(group).append(c);return c;};
const snow=flight.map(()=>circle('flakes',9)),cargo=[circle('load',9),circle('load',9),circle('load',9)];
const kb=new Set(),touch=new Map(),pressed=k=>kb.has(k)||[...touch.values()].includes(k);
let s=initial(),started=false,last=null,acc=0;
const feedback={caught:'Caught a clump.',miss:'That clump missed. Keep the cloth under the drift and flat.',overload:'The third clump overloaded the canopy. Restart and unload sooner.',spill:'The snow missed the basket. Line up the lower edge before tipping.','left basket':'Left basket filled. Cross to the next drift.','right basket':'Right basket filled. Cross to the next drift.','both baskets':'Both baskets filled. Shift complete.','thaw ended':'The thaw ended before both baskets were full.'};
function draw(){
 Object.assign(yard.dataset,{...s,started:String(started),delivered:s.delivered.join(',')});
 $('sled').setAttribute('transform',`translate(${s.x*6} 0)`);
 $('cloth').setAttribute('transform',`rotate(${s.tilt*28} 0 137)`);
 $('fabric').setAttribute('d',`M-54 132Q0 ${154+8*s.load} 54 132L47 145Q0 ${170+8*s.load} -47 145Z`);
 cargo.forEach((c,i)=>{c.setAttribute('cx',[-14,14,0][i]);c.setAttribute('cy',143+4*s.load-(i===2?12:0));c.style.display=i<s.load?'':'none';});
 snow.forEach((c,i)=>{const f=flight[i],lead=f.at-s.tick;c.style.display=lead>=0&&lead<=20?'':'none';c.setAttribute('cx',6*(f.x+lead*.27));c.setAttribute('cy',140-lead*5);});
 for(const [i,id] of ['left-fill','right-fill'].entries()){const h=Math.min(4,s.delivered[i])*13;$(id).setAttribute('height',h);$(id).setAttribute('y',251-h);}
 $('score').textContent=`Cloth: ${s.load}/2 · Left basket: ${s.delivered[0]}/2 · Right basket: ${s.delivered[1]}/2 · ${Math.ceil((limit-s.tick)/20)}s`;
 $('status').textContent=feedback[s.last]??(started?'Watch the snow coming off the roof.':'Start with the canopy under the first drift.');
 $('start').disabled=started;
 for(const k of ids)$(k).setAttribute('aria-pressed',String(pressed(k)));
}
function clear(){kb.clear();touch.clear();}
function reset(){clear();s=initial();started=false;last=null;acc=0;draw();}
function start(){if(!started){started=true;draw();}}
$('start').addEventListener('click',start);$('restart').addEventListener('click',reset);
const key={ArrowLeft:'left',ArrowRight:'right',a:'tipLeft',d:'tipRight'};
addEventListener('keydown',e=>{const k=e.key.length===1?e.key.toLowerCase():e.key;if(k==='Enter'&&e.target.tagName!=='BUTTON'){e.preventDefault();start();}else if(k==='r'&&!e.repeat)reset();else if(key[k]){e.preventDefault();kb.add(key[k]);draw();}});
addEventListener('keyup',e=>{kb.delete(key[e.key.length===1?e.key.toLowerCase():e.key]);draw();});
addEventListener('blur',()=>{clear();draw();});
document.addEventListener('visibilitychange',()=>{if(document.hidden){clear();last=null;acc=0;draw();}});
for(const k of ids){
 const b=$(k);
 b.addEventListener('pointerdown',e=>{e.preventDefault();touch.set(e.pointerId,k);b.setPointerCapture(e.pointerId);draw();});
 for(const evt of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(evt,e=>{touch.delete(e.pointerId);draw();});
}
function frame(now){
 if(started&&last!==null&&!document.hidden&&['ready','running'].includes(s.phase)){
  acc+=Math.min(now-last,100);
  while(acc>=50){acc-=50;s=step(s,{move:Number(pressed('right'))-Number(pressed('left')),tip:Number(pressed('tipRight'))-Number(pressed('tipLeft'))});}
  draw();
 }
 last=now;requestAnimationFrame(frame);
}
draw();requestAnimationFrame(frame);
