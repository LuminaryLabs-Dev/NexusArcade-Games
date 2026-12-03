import {initial,limit,step,targets,afterflow} from './model.mjs';
const $=id=>document.getElementById(id), ns='http://www.w3.org/2000/svg', x=[161,330,499], bottom=282;
const rect=(parent,attrs)=>{const r=document.createElementNS(ns,'rect');for(const [k,v] of Object.entries(attrs))r.setAttribute(k,v);parent.append(r);return r;};
const cupElements=targets.map(([lo,hi],i)=>{
 const center=x[i*2],y=bottom-(hi+5)*4.3;
 rect($('cups'),{x:center-45,y,width:90,height:bottom-y,rx:9,fill:'#b9e2cd','fill-opacity':'.22',stroke:'#e1efcd','stroke-width':3});
 const liquid=rect($('cups'),{x:center-41,y:bottom,width:82,height:0,rx:3,fill:'url(#liquid)'});
 rect($('cups'),{x:center-47,y:bottom-hi*4.3,width:94,height:(hi-lo)*4.3,fill:'#eef6b9','fill-opacity':'.18',stroke:'#eef6b9','stroke-width':1});
 const guide=rect($('cups'),{id:'project'+i,x:center-50,y:bottom,width:100,height:2,fill:'#fffad9',opacity:0});
 const tip=rect($('cups'),{x:center+47,y:bottom,width:7,height:7,fill:'#fffad9',opacity:0});
 return {liquid,guide,tip};
});
let s=initial(),active=false,clock=0,last,held=false,pointers=new Set(),queue=[],shown='';
const press=()=>held||pointers.size>0;
let ctx,muted=false,releaseCue=false;
function warmAudio(){if(muted)return;try{
 ctx??=new (window.AudioContext??window.webkitAudioContext)();
 if(ctx.state==='suspended')void ctx.resume().catch(()=>{});
}catch{}}
function cue(freq,length=.09,offset=0,volume=.032){
 if(muted||!ctx||ctx.state!=='running')return;
 const o=ctx.createOscillator(),g=ctx.createGain(),t=ctx.currentTime+offset;
 o.type='sine';o.frequency.setValueAtTime(freq,t);
 g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(volume,t+.012);g.gain.exponentialRampToValueAtTime(.0001,t+length);
 o.connect(g);g.connect(ctx.destination);o.onended=()=>{o.disconnect();g.disconnect();};o.start(t);o.stop(t+length+.01);
}
function audioBeat(prev){
 if(!prev.rate&&s.rate)cue(195,.075);
 const cups=s.spout===1?null:targets[s.spout/2],value=cups?s.glasses[s.spout/2]+afterflow(s.rate):0;
 const windowOpen=Boolean(cups&&press()&&s.rate>0&&value>=cups[0]&&value<=cups[1]);
 if(windowOpen&&!releaseCue)cue(660,.105);
 releaseCue=windowOpen;
 if(prev.rate>0&&!s.rate)cue(340,.08);
 if(s.phase==='won'){cue(523,.13);cue(784,.19,.10);}
 if(s.phase==='lost')cue(131,.2);
}
$('sound').onclick=()=>{muted=!muted;$('sound').setAttribute('aria-pressed',muted);$('sound').setAttribute('aria-label',muted?'Unmute sound':'Mute sound');$('sound').textContent=muted?'Sound off':'Sound on';if(!muted)warmAudio();};
function paint(){
 const px=x[s.spout],tilt=-Math.min(1,s.rate/3.3)*23;
 $('pitcher').setAttribute('transform',`translate(${px} 67) rotate(${tilt})`);
 const radians=tilt*Math.PI/180,srcX=px+9*Math.cos(radians)+17*Math.sin(radians),srcY=67+9*Math.sin(radians)-17*Math.cos(radians);
 const fill=s.spout===1?0:s.glasses[s.spout/2],hit=s.spout===1?282:bottom-fill*4.3;
 $('stream').setAttribute('d',s.rate>0?`M${srcX} ${srcY} Q${px+14} 100 ${px} ${hit}`:'');
 $('stream').setAttribute('stroke-width',1+s.rate*2.2);
 $('spill').setAttribute('rx',Math.min(71,s.spill*18));
 let releaseNow=false;
 for(const [i,g] of s.glasses.entries()){
  const h=Math.min(targets[i][1]+4,g)*4.3;
  const {liquid,guide,tip}=cupElements[i];
  liquid.setAttribute('y',bottom-h);liquid.setAttribute('height',h);
  const show=s.spout===i*2&&s.rate>0;
  const coast=g+afterflow(s.rate),gy=bottom-Math.min(targets[i][1]+4,coast)*4.3;
  const inBand=show&&coast>=targets[i][0]&&coast<=targets[i][1];
  releaseNow||=inBand;
  guide.dataset.band=inBand;
  guide.setAttribute('y',gy);guide.setAttribute('opacity',show?.66:0);guide.setAttribute('fill',coast>targets[i][1]?'#ff8a77':'#fffada');
  tip.setAttribute('y',gy-3);tip.setAttribute('opacity',show?1:0);tip.setAttribute('transform',`rotate(45 ${x[i*2]+50.5} ${gy+.5})`);
  const band=g>=targets[i][0]&&g<=targets[i][1];
  $('cup'+i).dataset.filled=band;$('cup'+i).textContent=(i?'Tall':'Short')+' · '+(g>targets[i][1]?'Too full':band?'On mark':g>0?'Below mark':'Empty');
 }
 $('timer').textContent=s.phase==='ready'?'READY':Math.max(0,Math.ceil((limit-s.tick)*.14))+' SEC';
 $('pour').setAttribute('aria-pressed',press());
 const msg=s.phase==='won'?'Both glasses on the mark. Order served.':s.phase==='lost'?({'overfilled':'Overflow. Release before the line so the tail can finish.','spilled':'Spilled on the counter. Let the stream stop before moving.','service ended':'Service time ended. Reset to try again.'})[s.last]:s.phase==='ready'?'Start, then hold to tip the pitcher.':s.rate&&!press()?'Stream tailing off…':s.spout===1?'Move over a glass before pouring.':press()&&releaseNow?'Release now. The last drops will reach the mark.':'Hold to pour. The diamond shows where the flow will stop.';
 if(msg!==shown){$('status').textContent=msg;shown=msg;}
 Object.assign(document.body.dataset,{phase:s.phase,tick:s.tick,rate:s.rate,spout:s.spout,first:s.glasses[0],second:s.glasses[1],spill:s.spill,last:s.last});
}
function start(){if(!active&&s.phase==='ready'){clock=0;active=true;warmAudio();}}
function reset(){s=initial();clock=0;active=false;held=false;releaseCue=false;queue=[];pointers.clear();paint();}
function move(n){if(active&&queue.length<4)queue.push(n);}
window.addEventListener('keydown',e=>{if(!['Enter','Space','ArrowLeft','ArrowRight','KeyR'].includes(e.code)||(['Enter','Space'].includes(e.code)&&e.target instanceof HTMLButtonElement))return;e.preventDefault();if(e.code==='Space')held=true;if(e.repeat)return;if(e.code==='Enter')start();if(e.code==='ArrowLeft')move(-1);if(e.code==='ArrowRight')move(1);if(e.code==='KeyR')reset();});
window.addEventListener('keyup',e=>{if(e.code==='Space')held=false});
window.addEventListener('blur',()=>{held=false;pointers.clear();});
const pour=$('pour');
pour.addEventListener('pointerdown',e=>{e.preventDefault();pour.setPointerCapture(e.pointerId);pointers.add(e.pointerId);});
for(const ev of ['pointerup','pointercancel','lostpointercapture'])pour.addEventListener(ev,e=>pointers.delete(e.pointerId));
pour.addEventListener('keydown',e=>{if(e.code==='Space'){e.preventDefault();held=true;}});
$('start').onclick=start;$('restart').onclick=reset;$('left').onclick=()=>move(-1);$('right').onclick=()=>move(1);
function frame(now){clock+=Math.min(250,now-(last??now));last=now;
 if(active){while(clock>=140){clock-=140;const before=s;s=step(s,{move:queue.shift()??0,pour:press()});audioBeat(before);paint();if(s.phase==='won'||s.phase==='lost'){active=false;break;}}}else clock=0;requestAnimationFrame(frame);}
paint();requestAnimationFrame(frame);
