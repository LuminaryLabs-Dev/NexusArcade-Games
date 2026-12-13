import {step,fresh,aligned,jobs,limit,tickMs,teeth} from './model.mjs';
const PASS=3,get=id=>document.getElementById(id),g=document.querySelector('canvas').getContext('2d'),c=get('clutch');
const keys=new Set(),C=[346,222],pulse=matchMedia('(prefers-reduced-motion: reduce)').matches;
let s=fresh(),seat=false,ac=null,sound=false;
function beep(hit){if(!sound||ac?.state!=='running')return;const o=ac.createOscillator(),v=ac.createGain();o.frequency.value=hit?515:140;v.gain.setValueAtTime(.05,ac.currentTime);v.gain.exponentialRampToValueAtTime(.001,ac.currentTime+.15);o.connect(v);v.connect(ac.destination);o.start();o.stop(ac.currentTime+.16);}
if(PASS>=3){const b=get('sound');b.hidden=false;b.onclick=async()=>{if(sound)sound=false;else try{ac??=new AudioContext();await ac.resume();sound=ac.state==='running';beep(true);}catch{}b.textContent='Sound: '+(sound?'on':'off');b.setAttribute('aria-pressed',String(sound));};}
function apply(i){const old=s;s=step(s,i);if(s.job>old.job)beep(true);if(s.misses>old.misses)beep(false);render();}
function startReset(){keys.clear();seat=false;apply(s.phase==='ready'?{start:true}:{reset:true});}
get('start').onclick=startReset;get('seat').onclick=()=>{if(s.phase==='running')seat=true;};
c.onpointerdown=e=>{if(e.button!==0||s.phase!=='running')return;e.preventDefault();c.setPointerCapture(e.pointerId);keys.add('p'+e.pointerId);render();};
c.onpointerup=c.onpointercancel=c.onlostpointercapture=e=>{keys.delete('p'+e.pointerId);render();};
window.addEventListener('keydown',e=>{
 if(e.altKey||e.metaKey||e.ctrlKey)return;
 if(e.code==='Space'){e.preventDefault();if(s.phase==='running')keys.add('space');render();}
 if(e.code==='Enter'&&!e.repeat&&!(e.target instanceof HTMLButtonElement)){e.preventDefault();if(s.phase==='ready')startReset();else if(s.phase==='running')seat=true;}
 if(e.code==='KeyR'&&!e.repeat){keys.clear();seat=false;apply({reset:true});}
});
window.addEventListener('keyup',e=>{if(e.code==='Space'){keys.delete('space');render();}});
window.addEventListener('blur',()=>{keys.clear();seat=false;render();});
setInterval(()=>{if(s.phase==='running'){apply({clutch:keys.size>0,seat});seat=false;}},tickMs);
const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
const disk=(x,y,r,c)=>{g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,7);g.fill();};
const label=(s,x,y,size,color='#f3d7a5')=>{g.font='bold '+size+'px system-ui';g.fillStyle=color;g.fillText(s,x,y);};
function ring(rad,breadth,k,color,notch){
 disk(...C,rad,color);disk(...C,rad-breadth,'#212d33');
 for(let i=0;i<teeth;i++){g.save();g.translate(...C);g.rotate((i+k)*Math.PI/6);rect(-2,-rad+3,4,9,'#182126aa');g.restore();}
 g.save();g.translate(...C);g.rotate(k*Math.PI/6);rect(-10,-rad-1,20,breadth+1,'#182126');rect(-7,-rad+3,14,breadth-7,notch);g.restore();
}
function render(){
 const active=s.phase==='running',held=keys.size>0,job=jobs[s.job],ready=aligned(s);
 document.body.dataset.clutch=JSON.stringify(s);c.setAttribute('aria-pressed',String(held));
 c.textContent=active&&held?'Clutch held':'Hold clutch';c.disabled=!active;get('seat').disabled=!active;
 get('start').textContent=s.phase==='ready'?'Start':'Restart';
 get('stats').textContent=s.job+' / 3 seated · '+Math.ceil((limit-s.tick)*tickMs/1000)+' s';
 const msg=s.phase==='ready'?'Start the press. Copper blank is first.':s.phase==='won'?'Shift complete. Three plates seated.':s.phase==='lost'?'Shift over. Restart to try again.':s.stall?'Pin hit the rim. Wait a beat.':ready?'Both notches aligned. Seat now.':s.note||('Plate: '+job.name+'.'+(PASS>=2&&s.outer===0?' Hold clutch and watch the inner notch.':''));
 if(get('status').textContent!==msg)get('status').textContent=msg;
 if(PASS>=3&&(!active||ready||s.stall||s.note)&&get('announce').textContent!==msg)get('announce').textContent=msg;
 const bg=g.createLinearGradient(0,0,0,420);bg.addColorStop(0,'#435958');bg.addColorStop(1,'#243337');rect(0,0,780,420,bg);
 for(let y=20;y<420;y+=25)for(let x=20;x<780;x+=25)disk(x,y,1.4,'#668479');
 rect(149,37,397,358,'#292e2d');rect(161,49,373,335,'#425450');
 for(const x of [176,520])for(const y of [64,369]){disk(x,y,8,'#241f25');disk(x,y,3,'#b8aa87');}
 ring(143,34,s.outer,'#a9885c','#ffcf89');ring(99,32,s.inner,'#4c8984','#b7f4db');
 disk(...C,53,'#192a31');disk(...C,43,'#3c5356');
 label('PRESS',321,218,16);label('072',333,241,13,'#d3c6a7');
 rect(C[0]-5,49,10,32,ready&&active?'#e7ffd0':'#ceb996');
 g.beginPath();g.moveTo(334,72);g.lineTo(358,72);g.lineTo(346,90);g.closePath();g.fillStyle=ready&&active?'#bdf3b6':'#e5c089';g.fill();
 label('OUTER '+(held?'HELD':'FREE'),580,108,16);label('INNER ×'+(job?.rate??1),580,139,16,'#c4ead8');
 for(let i=0;i<jobs.length;i++){rect(573,174+i*42,162,32,i===s.job?'#e3ac64':'#253c3b');label((i<s.job?'✓ ':'')+jobs[i].name,583,195+i*42,14,i===s.job?'#25241c':'#e3e2c8');}
 if(PASS>=2&&active){
  g.setLineDash([4,5]);g.strokeStyle=ready?'#c6f5ba':'#ecd7a0';g.lineWidth=2;
  g.beginPath();g.moveTo(346,89);g.lineTo(346,165);g.stroke();g.setLineDash([]);
  if(s.outer===0)disk(367,94,5,'#ffcf89');
  if(s.inner===0)disk(367,130,5,'#b7f4db');
  label(s.outer===0?'✓ OUTER IN LINE':'OUTER OFF PIN',573,331,13,'#f1d195');label(s.inner===0?'✓ INNER IN LINE':'INNER OFF PIN',573,356,13,'#b9ebd2');}
 if(PASS>=3&&active&&ready){rect(183,345,324,27,'#20372f');label('READY · SEAT',287,364,16,'#bdf3b6');}
 if(!pulse&&PASS>=3&&s.stall===3){rect(183,347,324,23,'#7b3f3c');label('PIN BLOCKED',282,364,15,'#fff3d6');}
 if(!active&&s.phase!=='ready'){rect(208,142,279,83,'#132931');label(s.phase==='won'?'THREE SEATED':'SHIFT OVER',230,181,26);label('Restart to run another shift.',231,205,14);}
}
render();
