import {initial,step,loadVector} from './model.mjs';
const $=id=>document.getElementById(id), ns='http://www.w3.org/2000/svg';
const make=(tag,parent,attrs)=>{const e=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,v);parent.append(e);return e;};
const cradles=Array.from({length:12},(_,i)=>{
 const a=i*Math.PI/6,x=330+81*Math.sin(a),y=208-81*Math.cos(a);
 const group=make('g',$('drum'),{transform:`translate(${x} ${y})`});
 make('circle',group,{r:13,fill:'#263a43',stroke:'#8da8a9','stroke-width':1.4});
 const light=make('path',group,{d:'M-12-1 Q-10-12 0-11 Q11-14 13-2 L9 8 Q-1 14-11 7Z',fill:'#96bbb1',stroke:'#3a6360','stroke-width':2,display:'none'});
 const heavy=make('path',group,{d:'M-12-6 0-13 13-6 13 6 1 13-12 7Z',fill:'#f1ae61',stroke:'#8d5835','stroke-width':2,display:'none'});
 return {light,heavy};
});
let s=initial(),base,acc=0,enabled=false,pressing=false,pointers=new Set(),queue=[],shown='',spinAngle=0;
const motion=matchMedia('(prefers-reduced-motion: reduce)');
const pressed=()=>pressing||pointers.size>0;
const reason={'imbalance cutoff':'Safety cutoff. Release spin, then spread out the load.','stop before touching':'Release spin and wait for the drum to stop.','set bundle down first':'Set the bundle in an empty slot before spinning.','slot unavailable':'Turn an empty slot up before setting a bundle down.'};
function paint(){
 const load=loadVector(s.slots),w=load.magnitude;
 const rad=-s.top*Math.PI/6,dx=load.y*Math.cos(rad)+load.x*Math.sin(rad),dy=load.y*Math.sin(rad)-load.x*Math.cos(rad);
 const length=Math.min(58,18+w*14), angle=Math.atan2(dy,dx),tx=330+length*Math.cos(angle),ty=208+length*Math.sin(angle);
 const lean=$('lean'),flat=w<.13,busy=s.speed>0;
 lean.dataset.balanced=flat;lean.style.display=busy?'none':'inline';
 lean.querySelector('circle').setAttribute('fill',flat?'#9ad7bc':'#ffe3a5');
 const line=lean.querySelector('line'),tip=lean.querySelector('path');
 line.setAttribute('x2',flat?330:tx);line.setAttribute('y2',flat?208:ty);
 tip.setAttribute('d',flat?'':`M${tx+9*Math.cos(angle)} ${ty+9*Math.sin(angle)} L${tx+6*Math.cos(angle+Math.PI/2)} ${ty+6*Math.sin(angle+Math.PI/2)} L${tx-6*Math.cos(angle+Math.PI/2)} ${ty-6*Math.sin(angle+Math.PI/2)} Z`);
 const top=s.slots[s.top];
 $('slot-label').textContent=busy?'Hatch locked':top==null?'Top: open':top>1.1?'Top: heavy':'Top: light';
 const reduced=motion.matches;
 $('drum').dataset.motion=reduced?'reduced':'full';
 $('drum').setAttribute('transform',`rotate(${-s.top*30+(reduced?0:spinAngle)} 330 208)`);
 $('speed-label').textContent=s.speed===0?'STOPPED':Math.round(s.speed*100)+'% RPM';
 const warn=s.phase==='cutoff'||s.shake>.27;
 $('warning').setAttribute('opacity',warn?1:0);$('warning-label').textContent=s.phase==='cutoff'?'CUTOFF':warn?'SHAKE':'';

 $('cabinet').setAttribute('transform',`translate(${!reduced&&s.speed?Math.sin(spinAngle/10)*s.shake*8:0} 0)`);
 const loadClear=s.phase==='won';
 $('dry').setAttribute('width',Math.min(116,s.dry/15*116));$('stage').textContent=loadClear?'2 / 2 DRY':`LOAD ${s.load+1} / 2`;
 for(const [i,{light,heavy}] of cradles.entries()){
  const mass=s.slots[i];light.setAttribute('display',mass!==undefined&&mass<1.1?'inline':'none');heavy.setAttribute('display',mass>=1.1?'inline':'none');
 }
 const compass=['right','lower right','down','lower left','left','upper left','up','upper right'][((Math.round(angle/(Math.PI/4))%8)+8)%8];
 $('balance').dataset.good=w<.13;$('balance').textContent=w<.13?'Balanced':busy?'Off balance':'Heavy '+compass;
 $('hand').textContent=s.held===null?'Hands empty':s.held>1.1?'Holding heavy bundle':'Holding light bundle';$('spin').setAttribute('aria-pressed',pressed());
 const msg=loadClear?'Both loads dry. Reset to play again.':s.phase==='cutoff'?reason[s.last]:reason[s.last]??(s.last==='second load'?'First load dry. Rebalance the new load.':s.speed>0?w<.13?'Balanced spin. Hold to dry.':'The cabinet is shaking. Release to brake.':s.held!==null?'Turn an empty slot under the top arrow, then set the bundle down.':w<.13?'Balanced. Hold spin to dry the load.':'Turn the drum to reach a bundle at the top.');
 if(msg!==shown){$('status').textContent=msg;shown=msg;}
 Object.assign(document.body.dataset,{load:s.load,top:s.top,held:s.held??'',speed:s.speed,dry:s.dry,phase:s.phase,last:s.last,imbalance:w});
}
function reset(){s=initial();pressing=false;pointers.clear();queue=[];enabled=false;acc=0;spinAngle=0;paint();}
function add(action){if(s.phase==='won')return;enabled=true;if(queue.length<5)queue.push(action);}
function engage(){enabled=true;}
window.addEventListener('keydown',e=>{
 if(!['ArrowLeft','ArrowRight','KeyE','Space','KeyR'].includes(e.code)||(e.code==='Space'&&e.target instanceof HTMLButtonElement))return;
 e.preventDefault();if(e.code==='Space'){pressing=true;engage();}if(e.repeat)return;
 if(e.code==='ArrowLeft')add({turn:-1});if(e.code==='ArrowRight')add({turn:1});if(e.code==='KeyE')add({handle:true});if(e.code==='KeyR')reset();
});
window.addEventListener('keyup',e=>{if(e.code==='Space')pressing=false;});
window.addEventListener('blur',()=>{pressing=false;pointers.clear();});
$('left').onclick=()=>add({turn:-1});$('right').onclick=()=>add({turn:1});$('handle').onclick=()=>add({handle:true});$('restart').onclick=reset;
const spin=$('spin');
spin.addEventListener('pointerdown',e=>{e.preventDefault();spin.setPointerCapture(e.pointerId);pointers.add(e.pointerId);engage();});
for(const ev of ['pointerup','pointercancel','lostpointercapture'])spin.addEventListener(ev,e=>pointers.delete(e.pointerId));
spin.addEventListener('keydown',e=>{if(e.code==='Space'){e.preventDefault();pressing=true;engage();}});
function tick(now){acc+=Math.min(250,now-(base??now));base=now;
 if(enabled){while(acc>=120){acc-=120;const old=s;s=step(s,{...(queue.shift()??{}),spin:pressed()});
 spinAngle=s.speed?(spinAngle+s.speed*69)%360:0;
 if(s.load!==old.load){enabled=false;pressing=false;pointers.clear();queue=[];spinAngle=0;}
 paint();}}else acc=0;requestAnimationFrame(tick);}
motion.addEventListener('change',paint);paint();requestAnimationFrame(tick);
