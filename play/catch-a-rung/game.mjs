import {rungs,fresh,step,reach,bob,cap} from './model.mjs';
const e=id=>document.getElementById(id),tickMS=170;
const make=(tag,attr)=>{const n=document.createElementNS('http://www.w3.org/2000/svg',tag);for(const [k,v] of Object.entries(attr))n.setAttribute(k,v);e('pins').append(n);return n;};
const rings=rungs.map(([x,y])=>{make('path',{d:`M${x} 13V${y}`,stroke:'#a78975','stroke-width':'.65'});return make('circle',{cx:x,cy:y,r:2.45,fill:'#725965',stroke:'#fae2ab','stroke-width':'.55'});});
let s=fresh(),armed=false,pending=false,prev=null,carry=0;
const keys=new Set(),touch=new Map(),running=()=>armed||s.phase==='running';
function draw(){
 const run=running(),can=run&&reach(s),[x,y]=bob(s),[gx,gy]=rungs[s.grip];
 Object.assign(e('scene').dataset,{phase:s.phase,tick:s.tick,grip:s.grip,last:s.last,can,armed});
 e('tether').setAttribute('d',s.phase==='lost'?'':`M${gx} ${gy}L${x} ${y-2}`);
 e('bob').setAttribute('transform',`translate(${s.phase==='won'?84:x} ${s.phase==='won'?43:s.last==='drop'?53:y})`);
 rings.forEach((n,i)=>{n.setAttribute('fill',can&&i===s.grip+1?'#b1df9b':i===s.grip?'#ecc296':'#725965');n.setAttribute('r',can&&i===s.grip+1?'3.25':'2.45');});
 e('reach').classList.toggle('can',can);e('start').disabled=run||s.phase!=='ready';
 for(const n of ['left','right','reach'])e(n).disabled=!run;
 e('score').textContent=`${s.grip}/2 transfers`+(run?` · ${((cap-s.tick)*tickMS/1000).toFixed(1)}s`:'');
 e('status').textContent=s.last==='deck'?'Safely on the landing. Restart to swing again.':s.last==='drop'?'Too far from the next rung. Wait for it to light up.':s.last==='timeout'?'Out of time. Pump with the swing to build momentum.':can?'In range. Reach now!':run?'Pump toward the next rung. Wait for it to light up.':'Start, then hold Pump right to begin your swing.';
}
function start(){if(s.phase==='ready'&&!armed){armed=true;carry=0;draw();}}
function reset(){s=fresh();armed=pending=false;carry=0;keys.clear();touch.clear();draw();}
function tap(){if(running())pending=true;}
e('start').onclick=start;e('restart').onclick=reset;e('reach').onclick=tap;
e('reach').onpointerdown=ev=>{if(ev.pointerType==='touch'){ev.preventDefault();tap();}};
addEventListener('keydown',ev=>{const k=ev.key.toLowerCase();if(!['r','enter','arrowleft','arrowright',' '].includes(k))return;ev.preventDefault();if(k.startsWith('arrow'))keys.add(k);else if(!ev.repeat){if(k==='r')reset();if(k==='enter')start();if(k===' ')tap();}});
addEventListener('keyup',ev=>keys.delete(ev.key.toLowerCase()));addEventListener('blur',()=>{keys.clear();touch.clear();});
for(const [id,d] of [['left',-1],['right',1]]){const b=e(id);b.onpointerdown=ev=>{b.setPointerCapture(ev.pointerId);touch.set(ev.pointerId,d);};b.onpointerup=b.onpointercancel=b.onlostpointercapture=ev=>touch.delete(ev.pointerId);}
function frame(now){if(prev===null)prev=now;const dt=Math.min(220,now-prev);prev=now;
 if(running())carry+=dt;
 while(carry>=tickMS&&running()){carry-=tickMS;
  const pump=Number(keys.has('arrowright'))-Number(keys.has('arrowleft'))+[...touch.values()].reduce((n,v)=>n+v,0);
  s=step(s,{pump,reach:pending,start:armed});pending=armed=false;draw();}
 requestAnimationFrame(frame);}
draw();requestAnimationFrame(frame);
