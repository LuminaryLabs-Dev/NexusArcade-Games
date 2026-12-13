import {initial,step,line,rough} from './model.mjs';
const $=s=>document.querySelector(s),ctx=$('canvas').getContext('2d'),W=800,H=500,dt=180;
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
let s=initial(),active=false,held=false,move=0,prior=s,changed=0,frame=0,sound=false,audio;
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const pass=3;
if(pass>=3)document.body.classList.add('enhanced');
function tone(freq,seconds=.10){
 if(!sound||!audio||audio.state!=='running')return;
 const t=audio.currentTime,o=audio.createOscillator(),g=audio.createGain();
 o.frequency.setValueAtTime(freq,t);g.gain.setValueAtTime(.055,t);g.gain.exponentialRampToValueAtTime(.001,t+seconds);
 o.connect(g);g.connect(audio.destination);o.start(t);o.stop(t+seconds);
}
$('#sound').onclick=async()=>{
 try{if(!audio)audio=new AudioContext();sound=!sound;if(sound){await audio.resume();tone(470);}
 $('#sound').setAttribute('aria-pressed',sound);}catch{sound=false;$('#sound').setAttribute('aria-pressed','false');}
};
function fill(c,x,y,w,h){ctx.fillStyle=c;ctx.fillRect(x,y,w,h);}
function poly(c,pts){ctx.beginPath();pts.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.fillStyle=c;ctx.fill();}
function label(str,x,y,c='#fff5dc',size=20,align='left'){ctx.font='bold '+size+'px system-ui';ctx.textAlign=align;ctx.fillStyle=c;ctx.fillText(str,x,y);}
function stroke(c,w,pts){ctx.beginPath();pts.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.strokeStyle=c;ctx.lineWidth=w;ctx.lineCap='round';ctx.stroke();}
function ellipse(c,x,y,rx,ry){ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.fillStyle=c;ctx.fill();}
function bike(x,y,k,lead,lean){
 ctx.save();ctx.translate(x,y);ctx.scale(k,k);
 ellipse('#171f27a0',0,0,21,6);
 stroke('#131920',7,[[0,0],[0,-18]]);
 stroke('#d1bd8f',4,[[0,-12],[-7*lean,-31]]);
 stroke('#16202b',7,[[-7,-20],[0,-30],[7,-20]]);
 stroke(lead?'#ff995b':'#71edda',9,[[lean*4,-40],[0,-27]]);
 stroke(lead?'#ffa369':'#87f2e1',4,[[-12,-29],[-7,-38],[7,-38],[12,-29]]);
 ellipse('#13252c',lean*3,-47,9,8);ellipse(lead?'#ffe39b':'#e7fff4',lean*3,-49,8,5);
 ctx.restore();
}
function paint(now){
 const f=active&&!reduced.matches?clamp((now-changed)/dt,0,1):1;
 const x=prior.x+(s.x-prior.x)*f, lane=prior.lane+(s.lane-prior.lane)*f, opp=prior.lead+(s.lead-prior.lead)*f;
 function p(z,l){const q=15/(15+Math.max(-6,z-x));
  const center=400+Math.sin((x+z)*.038)*(1-q)*88;
  return [center+(l-1)*176*q,130+q*315];}
 const band=(z,d,l,r,c)=>poly(c,[p(z,l),p(z,r),p(z+d,r),p(z+d,l)]);
 const sky=ctx.createLinearGradient(0,0,0,220);sky.addColorStop(0,'#133d50');sky.addColorStop(1,'#e7a569');
 fill(sky,0,0,W,H);
 ellipse('#ffe0a3',588,92,37,37);
 poly('#68867f',[[0,199],[0,96],[86,72],[134,120],[221,65],[265,106],[338,80],[419,161],[558,112],[644,67],[713,118],[798,88],[800,202]]);
 poly('#355952',[[0,246],[0,133],[90,112],[161,154],[214,124],[301,165],[402,144],[496,151],[583,126],[654,157],[724,125],[800,152],[800,260]]);
 fill('#496049',0,205,W,295);
 for(let i=29;i>=-2;i--){
  let z=Math.floor(x/3)*3+i*3;
  if(z+3<x-5)continue;
  band(z,3,-.83,2.83,i%2?'#8a9578':'#b6a67b');
  band(z,3,-.5,2.5,i%2?'#373e43':'#3c4549');
  for(const l of [-.51,2.49])band(z,3,l,l+.035,'#ffdc9b');
  for(const l of [.5,1.5])band(z,1.3,l-.008,l+.008,'#c3c6a5');
 }
 if(pass>=2){
  for(let z=Math.floor((x+76)/9)*9;z>x+1;z-=9){
   const q=15/(15+z-x);
   for(const side of [-.7,2.7]){
    const [px,py]=p(z,side);
    stroke('#533e37',5*q,[[px,py],[px,py-28*q]]);
    stroke('#ffe3a9',5*q,[[px,py-19*q],[px,py-27*q]]);
   }
  }
 }
 const from=Math.max(rough[0],x-4),to=Math.min(rough[1],x+88);
 for(let z=from;z<to;z+=.85){
  for(let j=0;j<5;j++)band(z,Math.min(.65,to-z),.52+j*.196,.68+j*.196, j%2?'#858074':'#a39881');
 }
 if(pass>=2){
  const sign=p(Math.max(x+4,rough[0]),2.62);
  if(x<rough[1]&&rough[0]-x<28){
   stroke('#e7d0a8',4,[[sign[0],sign[1]],[sign[0],sign[1]-51]]);
   fill('#10282e',sign[0]-52,sign[1]-72,104,23);label('COBBLES',sign[0],sign[1]-55,'#ffdc9b',16,'center');
  }
  if(s.draft&&opp>x+1){
   band(x,opp-x,.62,1.38,'#9de8c632');
   for(const l of [.75,1,1.25])stroke('#c6ffdc83',2,[p(x+.3,l),p(opp-.7,l)]);
  }
 }
 if(line-x>-3&&line-x<88){
  for(let r=0;r<2;r++)for(let j=0;j<15;j++)band(line+r*.45,.45,-.5+j*.2,-.3+j*.2,(j+r)%2?'#212937':'#ffedc0');
  const [xx,yy]=p(line,1);if(line-x>0){
   if(pass>=2&&line-x<28){
    const q=15/(15+line-x),le=p(line,-.56),ri=p(line,2.56);
    stroke('#f7deae',5*q,[[le[0],le[1]],[le[0],le[1]-82*q],[ri[0],ri[1]-82*q],[ri[0],ri[1]]]);
    fill('#20313a',xx-48*q,yy-96*q,96*q,24*q);
    label('SUMMIT',xx,yy-79*q,'#ffefd2',Math.max(12,17*q),'center');
   }else if(pass===1)label('SUMMIT',xx,yy-69,'#ffefd2',22,'center');
  }
 }
 for(const lead of [opp>=x,opp<x]){
  const z=lead?opp:x;const [xx,yy]=p(z,lead?1:lane);
  bike(xx,Math.min(H-6,yy),1.21*15/(15+Math.max(-3,z-x)),lead,lead?0:lane-s.lane);
 }
 if(pass>=3){
  const gap=s.lead-s.x;
  fill('#10252fde',21,19,204,48);
  label(s.phase==='won'?'FIRST ACROSS':s.phase==='lost'?'SECOND ACROSS':gap>=0?'WHEEL GAP  '+gap.toFixed(1)+' m':'AHEAD  '+(-gap).toFixed(1)+' m',34,48,'#fff7db',19);
  if(held&&s.energy<1.25&&active)label('OUT OF ENERGY',780,48,'#ffe5a6',19,'right');
 }
 if(active&&!reduced.matches)frame=requestAnimationFrame(paint);
}
function view(){
 $('#energy').textContent='Energy '+Math.floor(s.energy)+' / 24';$('progress').value=s.energy;
 $('#distance').textContent=Math.ceil(Math.max(line-s.x,0))+' m to line';
 const msg=s.phase==='ready'?'Draft to build energy. Change lanes to sprint past.':s.phase==='won'?'You took the summit. Race again?':s.phase==='lost'?'The leader took the summit. Race again?':s.hit?'On the cobbles. Move out to regain speed.':pass>=3&&held&&s.energy<1.25?'Out of energy. Get back in the draft.':pass>=2&&s.lane===1&&s.x>=rough[0]-12&&s.x<rough[0]?'Cobbles ahead. Change lanes.':s.draft&&s.x>81?'Leave the draft to sprint past.':s.draft?'In the draft. Saving energy.':held?'Sprinting.':'In the wind. Losing energy.';
 if($('#status').textContent!==msg)$('#status').textContent=msg;
 $('#start').textContent=active?'Reset':s.phase==='ready'?'Start':'Again';
 document.body.dataset.race=JSON.stringify(s);
 if(!active||reduced.matches)paint(performance.now());
}
function hold(v){held=v;$('#sprint').setAttribute('aria-pressed',v);}
function reset(){active=false;s=initial();prior=s;move=0;hold(false);cancelAnimationFrame(frame);view();}
function start(){reset();active=true;changed=performance.now();view();frame=requestAnimationFrame(paint);}
function choose(v){if(active)move=v;}
$('#start').onclick=()=>active?reset():start();
for(const [id,v] of [['left',-1],['right',1]])$(`#${id}`).onclick=()=>choose(v);
const sprint=$('#sprint');
sprint.onpointerdown=e=>{if(e.button!==0)return;sprint.setPointerCapture(e.pointerId);if(active)hold(true);};
sprint.onlostpointercapture=sprint.onpointerup=sprint.onpointercancel=()=>hold(false);
window.addEventListener('blur',()=>hold(false));
window.addEventListener('keydown',e=>{
 if(e.altKey||e.ctrlKey||e.metaKey)return;
 if(e.code==='Space'&&active){e.preventDefault();hold(true);return;}
 if(e.repeat)return;
 if(e.code==='ArrowLeft'||e.code==='ArrowRight'){e.preventDefault();choose(e.code==='ArrowLeft'?-1:1);}
 if(e.code==='KeyR')reset();
 if(e.code==='Enter'&&e.target.tagName!=='BUTTON'&&!active){e.preventDefault();start();}
});
window.addEventListener('keyup',e=>{if(e.code==='Space')hold(false);});
setInterval(()=>{
 if(!active)return;
 prior=s;s=step(s,{move,sprint:held});changed=performance.now();move=0;
 if(s.phase==='won'||s.phase==='lost'){active=false;hold(false);cancelAnimationFrame(frame);tone(s.phase==='won'?690:225,.24);}
 else if(s.hit&&!prior.hit)tone(160,.14);
 else if(s.draft&&!prior.draft)tone(440);
 else if(sprint.getAttribute('aria-pressed')==='true'&&s.energy<1.25&&prior.energy>=1.25)tone(245,.17);
 view();
},dt);
view();
