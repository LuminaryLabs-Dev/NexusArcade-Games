import {fresh,signal,receive,step,slots,deadline,need} from './model.mjs';
const e=id=>document.getElementById(id),tickMS=180,px=f=>4+98*(f-22)/43;
let s=fresh(),armed=false,pending=false,prev=null,carry=0;
const keys=new Set(),touch=new Map();
function draw(){
 const t=Math.max(1,s.tick),main=signal(t),r=receive(s.frequency,s.narrow,t);
 Object.assign(e('scene').dataset,{phase:s.phase,tick:s.tick,last:s.last,symbols:s.symbols,progress:s.progress,narrow:s.narrow,armed,frequency:s.frequency});
 const p=(center,w,h)=>'M'+Array.from({length:89},(_,i)=>{
  const f=22+i*43/88;return px(f).toFixed(2)+' '+(44-h*Math.exp(-((f-center)**2)/(2*w*w))).toFixed(2);
 }).join('L');
 e('wanted').setAttribute('d',p(main.wanted,.63,24));
 e('noise').setAttribute('d',p(main.noise,.71,Math.min(34,main.strength*15)));
 const marker=px(main.base);e('marker').setAttribute('d',`M${marker-1.45} 4.5h2.9l-1.45 2.4z`);
 const x=px(s.frequency),lo=Math.max(4,px(s.frequency-r.width)),hi=Math.min(102,px(s.frequency+r.width));
 for(const k of ['x1','x2'])e('needle').setAttribute(k,x);
 e('window').setAttribute('x',lo);e('window').setAttribute('width',hi-lo);
 e('band').textContent=s.narrow?'Narrow':'Wide';e('freq').textContent=s.frequency.toFixed(1)+' kHz';
 e('tokens').textContent=slots.map((x,i)=>i<s.symbols?x:'_').join('');
 e('time').textContent=s.phase==='running'?`${((deadline[main.zone]-s.tick)*tickMS/1000).toFixed(1)}s in band`:'3 symbols';
 e('lock').max=need;e('lock').value=s.progress;
 const live=armed||s.phase==='running';
 e('status').textContent=s.phase==='won'?'Call recovered. Restart to tune again.':s.phase==='lost'?'The transmission cut off. Change the filter sooner and keep the needle near the green marker.':!live?'Start, then keep the needle under the green marker.':main.zone===1&&!s.narrow?'Interference is close. Switch to narrow.':main.zone!==1&&s.narrow?'Signal is wobbling. Switch to wide.':s.symbols>main.zone?'Symbol caught. Keep tracking into the next band.':r.clean?'Clean signal. Hold the lock to recover the next symbol.':'Move the needle toward the green marker.';
 e('start').disabled=live||s.phase!=='ready';for(const k of ['low','high','width'])e(k).disabled=!live;
 e('width').textContent=s.narrow?'Switch to wide':'Switch to narrow';
}
function reset(){s=fresh();armed=pending=false;carry=0;keys.clear();touch.clear();draw();}
function start(){if(s.phase==='ready'&&!armed){armed=true;carry=0;draw();}}
e('start').onclick=start;e('width').onclick=()=>{if(!e('width').disabled)pending=!pending;};e('restart').onclick=reset;
addEventListener('keydown',ev=>{const k=ev.key.toLowerCase();if(!['r','enter','arrowleft','arrowright',' '].includes(k))return;ev.preventDefault();if(k.startsWith('arrow'))keys.add(k);else if(!ev.repeat){if(k==='r')reset();if(k==='enter')start();if(k===' '&&!e('width').disabled)pending=!pending;}});
addEventListener('keyup',ev=>keys.delete(ev.key.toLowerCase()));addEventListener('blur',()=>{keys.clear();touch.clear();});
for(const [id,d] of [['low',-1],['high',1]]){const b=e(id);b.onpointerdown=ev=>{b.setPointerCapture(ev.pointerId);touch.set(ev.pointerId,d);};b.onpointerup=b.onpointercancel=b.onlostpointercapture=ev=>touch.delete(ev.pointerId);}
function frame(now){if(prev===null)prev=now;const dt=Math.min(220,now-prev);prev=now;const live=()=>armed||s.phase==='running';
 if(live())carry+=dt;
 while(carry>=tickMS&&live()){carry-=tickMS;
  const axis=Number(keys.has('arrowright'))-Number(keys.has('arrowleft'))+[...touch.values()].reduce((n,v)=>n+v,0);
  s=step(s,{axis,toggle:pending,start:armed});pending=armed=false;draw();}
 requestAnimationFrame(frame);}
draw();requestAnimationFrame(frame);
