import {rows,initial,action} from './model.mjs';
const $=id=>document.getElementById(id),wall=$('wall'),panels=$('panels'),namespace='http://www.w3.org/2000/svg';
const box=(tag,attrs)=>{const d=document.createElementNS(namespace,tag);for(const [k,v] of Object.entries(attrs))d.setAttribute(k,v);return d;};
const tiles=rows.map((key,i)=>{const rect=box('rect',{x:17+108*i,y:31,width:85,height:113,rx:4,class:'panel'}), label=box('text',{x:59+108*i,y:174,'text-anchor':'middle',fill:'#d5e0d3','font-size':19});label.textContent=key;panels.append(rect,label);return rect;});
let s=initial(),muted=false,ctx,busy=false,serial=0;const voices=new Set(),timers=new Set();
function silence(){for(const voice of voices){try{voice.stop();}catch{}}voices.clear();}
function clearCue(){serial++;for(const id of timers)clearTimeout(id);timers.clear();busy=false;silence();$('ripple').setAttribute('opacity',0);}
function draw(){
 const open=s.phase==='won',live=!['won','lost'].includes(s.phase);Object.assign(wall.dataset,{panel:s.panel,height:s.height,left:s.left,phase:s.phase,last:s.last,busy:String(busy),muted:String(muted)});
 for(let i=0;i<tiles.length;i++){tiles[i].classList.toggle('active',i===s.panel);tiles[i].classList.toggle('open',open&&i===s.panel);}
 for(const id of ['ripple','lamp']){$(id).setAttribute('cx',59+108*s.panel);$(id).setAttribute('cy',s.height==='high'?65:113);}
 $('status').textContent=`Panel ${rows[s.panel]} · ${s.height==='high'?'High':'Low'} · ${s.left} knock${s.left===1?"":"s"} left`;
 const t=$('trace');t.replaceChildren();
 for(const h of ['high','low']){
   const r=document.createElement('div');r.className='trace-row';
   const a=document.createElement('span'),b=document.createElement('div'),c=document.createElement('span');a.textContent=h==='high'?'High':'Low';b.className='line';const ms=s.marks[s.panel+':'+h];
   if(ms)for(const n of ms){const pin=document.createElement('i');pin.style.left=`calc(${n/4}% + 2px)`;pin.dataset.ms=n;b.append(pin);}
   c.textContent=ms?(ms.length===1?'1 tap':'2 taps'):'—';r.append(a,b,c);t.append(r);
 }
 $('message').textContent=({open:'The hollow panel opens. You found the compartment.',wrong:'Wrong panel. A joint can double-tap without changing its timing.',out:'No knocks left. Start over and compare two heights before opening.'})[s.last]??(busy?'Listen or watch for the return…':s.left===0?'No knocks left. Open a panel or restart.':'Compare both heights on a panel that double-taps.');
 for(const id of ['left','right','knock','high','low','mark'])$(id).disabled=busy||!live||(id==='left'&&s.panel===0)||(id==='right'&&s.panel===rows.length-1);
 $('mute').setAttribute('aria-pressed',String(muted));$('mute').textContent=muted?'Sound off':'Mute';
}
async function sound(offsets,token){
 if(muted||!globalThis.AudioContext)return;
 try{ctx??=new AudioContext();if(ctx.state==='suspended')await ctx.resume();if(ctx.state!=='running'||muted||serial!==token)return;
 const now=ctx.currentTime+.01;
 for(const [i,ms] of offsets.entries()){
  const oscillator=ctx.createOscillator(), gain=ctx.createGain(),start=now+ms/1000;
  oscillator.type='triangle';oscillator.frequency.setValueAtTime(i?290:430,start);
  gain.gain.setValueAtTime(0,start);gain.gain.linearRampToValueAtTime(i?.12:.20,start+.004);gain.gain.exponentialRampToValueAtTime(.001,start+.043);
  oscillator.connect(gain).connect(ctx.destination);voices.add(oscillator);oscillator.onended=()=>{voices.delete(oscillator);oscillator.disconnect();gain.disconnect();};
  oscillator.start(start);oscillator.stop(start+.05);
 }
 }catch{}
}
function later(fn,ms){const id=setTimeout(()=>{timers.delete(id);fn();},ms);timers.add(id);}
function perform(id){
 if(id==='restart'){clearCue();s=initial();draw();return;}if(id==='mute'){muted=!muted;if(muted)silence();draw();return;}
 if($(id).disabled)return;
 s=action(s,id);
 if(id==='knock'&&s.last==='tap'){busy=true;const token=++serial;void sound(s.pulses,token);
   for(const ms of s.pulses){later(()=>$('ripple').setAttribute('opacity',1),ms);later(()=>$('ripple').setAttribute('opacity',0),ms+68);}
   later(()=>{busy=false;draw();},470);
 }
 draw();
}
const keys={ArrowLeft:'left',ArrowRight:'right',ArrowUp:'high',ArrowDown:'low',' ':'knock',Enter:'mark',r:'restart',m:'mute'};
addEventListener('keydown',e=>{if(e.repeat||!keys[e.key]||(e.target.tagName==='BUTTON'&&(e.key===' '||e.key==='Enter')))return;e.preventDefault();perform(keys[e.key]);});
for(const id of [...Object.values(keys)])$(id).addEventListener('click',()=>perform(id));
draw();
