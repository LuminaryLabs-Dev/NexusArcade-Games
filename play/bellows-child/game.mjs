import {arches,fresh,step} from './model.mjs';
const $=id=>document.getElementById(id), scene=$('scene'), breathe=$('breathe');
const targets=arches.map((a,gate)=>Array.from({length:100},(_,i)=>i+1).filter(n=>{
 const probe={...fresh(),gate,charge:n};for(let i=0;i<110&&['ledge','coast'].includes(probe.phase)&&probe.gate===gate;i++)step(probe,false);
 return probe.gate===gate+1;
}));
let s=fresh(),key=false,pointer=null,prev=0,acc=0,track=-1,lastStatus='';
const dt=1000/60;
const held=()=>key||pointer!==null;
function cancel(){key=false;pointer=null;if(s.phase==='ledge')s.charge=0;prev=0;acc=0;}
function reset(){cancel();s=fresh();track=-1;draw();}
window.addEventListener('keydown',e=>{
 if(e.metaKey||e.altKey||e.ctrlKey||e.repeat)return;
 if(e.code==='KeyR'){e.preventDefault();reset();}
 if(e.code==='Space'&&!(e.target instanceof HTMLButtonElement&&e.target!==breathe)){
  e.preventDefault();if(s.phase==='ledge')key=true;
 }
});
window.addEventListener('keyup',e=>{if(e.code==='Space')key=false;});
window.addEventListener('blur',cancel);document.addEventListener('visibilitychange',cancel);
breathe.addEventListener('pointerdown',e=>{if(e.button!==0||s.phase!=='ledge'||pointer!==null)return;e.preventDefault();pointer=e.pointerId;breathe.setPointerCapture(e.pointerId);});
breathe.addEventListener('pointerup',e=>{if(e.pointerId===pointer)pointer=null;});
for(const ev of ['pointercancel','lostpointercapture'])breathe.addEventListener(ev,e=>{if(e.pointerId===pointer)cancel();});
$('restart').onclick=reset;
const left=72,right=531;
function draw(){
 const gi=Math.min(s.gate,arches.length-1),a=arches[gi],lo=targets[gi][0],hi=targets[gi].at(-1),arch=left+(right-left)*a.narrowAt/a.length;
 const liquid=s.phase==='ledge'?s.charge:s.air, x=s.phase==='done'?right:left+(right-left)*s.x/a.length;
 const fit=s.phase==='ledge'&&s.charge>=lo&&s.charge<=hi;
 const clear=177-(18+a.maxAir*.34);
 if(track!==gi){
  $('track').innerHTML='<path d="M0 179h93v81H0zM504 179h96v81h-96z" fill="#b59b69" stroke="#dcc391" stroke-width="3"/><path d="M0 196h93v64H0zM504 196h96v64h-96z" fill="url(#brick)"/><path d="M'+(arch-41)+' 178V105Q'+arch+' 58 '+(arch+41)+' 105V178" fill="none" stroke="#523b2b" stroke-width="20"/><path d="M'+(arch-41)+' 178V105Q'+arch+' 58 '+(arch+41)+' 105V178" fill="none" stroke="#d9b684" stroke-width="12" stroke-dasharray="12 4"/><path d="M'+(arch-33)+' '+clear+'h66" stroke="#ffe6b9" stroke-width="2" stroke-dasharray="3 4"/><path d="M82 180H511" stroke="#bca281" stroke-dasharray="5 7"/><text x="'+arch+'" y="48" text-anchor="middle" fill="#ffe7bd" font-family="monospace" font-size="16">ARCH 0'+(gi+1)+'</text>';
  track=gi;
 }
 const w=32+liquid*.24,h=18+liquid*.34,y=177-h*.5;
 const folds=Array.from({length:7},(_,i)=>{const t=-w/2+i*w/6;return 'M'+t+' '+(-h/2)+'v'+h;}).join('');
 let puff='';
 if(s.phase==='coast')for(let i=1;i<=4;i++)puff+='<circle cx="'+(-w/2-4-9*i)+'" cy="'+(3*Math.sin(i+s.x*.8))+'" r="'+Math.max(1,(liquid/30+2)*(1-i/6))+'" fill="#fff0cf" opacity="'+(1-i/6)+'"/>';
 $('body').innerHTML='<g transform="translate('+x+' '+y+')">'+puff+'<rect x="'+(-w/2)+'" y="'+(-h/2)+'" width="'+w+'" height="'+h+'" rx="4" fill="'+(fit?'#b7cb83':'#dea169')+'" stroke="#f6d8a8" stroke-width="2"/><path d="'+folds+'" stroke="#785339" stroke-width="2.8"/><path d="M'+(-w/2)+' -4h-8v8h8" fill="#bd8758" stroke="#f6d8a8"/><circle cx="'+(w/2-5)+'" cy="-4" r="2.7" fill="#322118"/></g>';
 $('band').style.left=lo+'%';$('band').style.width=(hi-lo+1)+'%';$('fill').style.width=liquid+'%';
 $('readout').textContent=s.phase==='done'?'3/3 ARCHES':(gi+1)+'/3 · '+liquid+' AIR';
 const status=s.phase==='done'?'You reached the chimney.':s.phase==='lost'?(s.reason==='wide'?'Too wide at the arch. Release earlier.':'Out of air before the next ledge. Hold longer.'):s.phase==='coast'?'This breath is carrying you across.':fit?'Release now.':s.charge>hi?'Too full. The arch is narrow.':s.charge?'Keep filling.':'Hold to fill for the next arch.';
 if(lastStatus!==status){$('status').textContent=status;lastStatus=status;}
 $('status').dataset.phase=s.phase;breathe.disabled=s.phase==='done'||s.phase==='lost';breathe.toggleAttribute('data-fit',fit);
 Object.assign(scene.dataset,{ready:'true',phase:s.phase,charge:s.charge,air:s.air,gate:s.gate,reason:s.reason});
}
function frame(t){if(document.hidden){prev=0;}else{if(prev)acc+=Math.min(50,t-prev);prev=t;while(acc>=dt){step(s,held());acc-=dt;}}draw();requestAnimationFrame(frame);}
draw();requestAnimationFrame(frame);
