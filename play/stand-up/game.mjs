import {fresh,step,shelves,point,predict} from './model.mjs';
const PASS=3;
const get=id=>document.getElementById(id),c=document.querySelector('canvas'),g=c.getContext('2d');
const announce=get('announce'),status=get('status'),stats=get('stats'),toss=get('toss'),sound=get('sound');
let chargeClock=0;
let s=fresh(),owner='',ac=null,audio=false,stamp=0;
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const X=x=>44+x*106,Y=y=>365-y*39;
function tone(hit){if(!audio||!ac||ac.state!=='running')return;const o=ac.createOscillator(),v=ac.createGain();o.frequency.value=hit?540:155;v.gain.setValueAtTime(.052,ac.currentTime);v.gain.exponentialRampToValueAtTime(.001,ac.currentTime+.16);o.connect(v).connect(ac.destination);o.start();o.stop(ac.currentTime+.17);}
if(PASS>=3){sound.hidden=false;sound.onclick=async()=>{if(audio)audio=false;else try{ac??=new AudioContext();await ac.resume();audio=ac.state==='running';if(audio)tone(true);}catch{audio=false;}sound.textContent='Sound: '+(audio?'on':'off');sound.setAttribute('aria-pressed',String(audio));};}
const change=(e)=>{const before=s.phase;s=step(s,e);if(s.phase==='result'&&before!=='result'){stamp=performance.now();tone(s.outcome==='Upright!');if(!reduced&&s.outcome==='Upright!')requestAnimationFrame(settle);}render();};
function settle(){
 if(s.phase!=='result'||s.outcome!=='Upright!')return;
 render();if(performance.now()-stamp<170)requestAnimationFrame(settle);
}
function press(id){if(s.phase==='result'){change('next');return;}if(!owner&&s.phase==='ready'){owner=id;chargeClock=0;change('press');}}
function release(id,commit=true){if(id===owner){owner='';change(commit?'release':'cancel');}}
function reset(){owner='';change('reset');}
get('restart').onclick=reset;get('left').onclick=()=>change('left');get('right').onclick=()=>change('right');
toss.onpointerdown=e=>{if(e.button!==0)return;e.preventDefault();toss.setPointerCapture(e.pointerId);press(e.pointerId);};
toss.onpointerup=e=>release(e.pointerId);toss.onpointercancel=e=>release(e.pointerId,false);toss.onlostpointercapture=e=>release(e.pointerId,false);
toss.onclick=e=>{if(e.detail===0&&s.phase==='result')change('next');};
window.addEventListener('keydown',e=>{if(e.repeat||e.ctrlKey||e.metaKey||e.altKey)return;const k=e.key.toLowerCase();if([' ','arrowleft','arrowright','r'].includes(k))e.preventDefault();if(k===' ')press('key');else if(k==='arrowleft')change('left');else if(k==='arrowright')change('right');else if(k==='r')reset();});
window.addEventListener('keyup',e=>{if(e.key===' '){e.preventDefault();release('key');}});window.addEventListener('blur',()=>{if(owner)release(owner,false);});
setInterval(()=>{if(s.phase==='flight'||s.phase==='charge'&&++chargeClock%3===0)change('tick');},50);
function bottle(x,y,angle,alpha=1){g.save();g.translate(X(x),Y(y)-21);g.rotate(angle);g.globalAlpha=alpha;
 g.shadowColor='#18242d';g.shadowBlur=5;g.shadowOffsetX=4;g.shadowOffsetY=3;
 g.fillStyle='#e8efe3';g.beginPath();g.roundRect(-12,-16,24,37,5);g.fill();
 g.fillRect(-6,-26,12,14);g.fillStyle='#e98659';g.fillRect(-7,-28,14,6);
 g.shadowBlur=0;g.shadowOffsetX=g.shadowOffsetY=0;g.fillStyle='#edaf66';g.fillRect(-11,-7,22,16);g.fillStyle='#263438';g.fillRect(-8,-3,16,3);g.fillRect(-8,3,11,2);g.restore();}
function text(str,x,y,size,color='#f7d8b1'){g.fillStyle=color;g.font='800 '+size+'px system-ui';g.fillText(str,x,y);}
function render(){
 const phase=s.phase,lv=shelves[s.level];
 document.body.dataset.stand=JSON.stringify(s);
 const n=s.level+ +(phase==='result'&&s.outcome==='Upright!');
 stats.textContent=n+' / 3 landed · '+s.attempts+' / 6 throws';
 toss.textContent=phase==='result'?'Next throw':phase==='charge'?'Release to toss':'Hold to toss';
 toss.disabled=['flight','won','lost'].includes(phase);
 get('left').disabled=get('right').disabled=phase!=='ready';
 const guess=phase==='charge'?predict(s):null;
 const aim=['Short','Middle','Long'][s.aim];
 const lines={ready:lv?.name+' · '+aim+' reach. Hold, then release to toss.',charge:aim+' reach · charge '+s.q+'/22.'+(PASS>=2&&guess?' '+(guess.position?(guess.upright?'Lined up.':'Spin off.'):'Landing outside shelf.'):''),
 flight:'In flight…',result:s.outcome+' '+(s.outcome==='Upright!'&&s.level===2?'See result.':'Try the next throw.'),won:'Three upright landings. Shift complete.',lost:'Out of throws. Restart to try again.'};
 if(status.textContent!==lines[phase])status.textContent=lines[phase];
 if(phase!=='charge'&&announce.textContent!==lines[phase])announce.textContent=lines[phase];
 g.fillStyle='#29393f';g.fillRect(0,0,820,430);g.strokeStyle='#374b4e';g.lineWidth=1;
 for(let i=25;i<820;i+=20){g.beginPath();g.moveTo(i,26);g.lineTo(i,370);g.stroke();}
 for(let i=27;i<380;i+=20){g.beginPath();g.moveTo(20,i);g.lineTo(800,i);g.stroke();}
 g.fillStyle='#1a282f';g.fillRect(0,365,820,65);text('BOTTLE TEST / LAND BASE FIRST',26,400,14);
 g.fillStyle='#b06f49';g.fillRect(X(.33),Y(1.75),72,10);g.fillStyle='#f1b572';g.fillRect(X(.33),Y(1.75),72,4);
 shelves.forEach((l,i)=>{const x=X(l.x-l.width/2),y=Y(l.y),w=l.width*106,target=i===s.level,done=i<s.level;
  g.fillStyle=target?'#edb36c':'#936e55';g.fillRect(x,y,w,11);g.fillStyle=target?'#ffe6b0':'#c7966b';g.fillRect(x,y,w,4);
  text((done?'✓ ':target?'▶ ':'')+(i+1)+' '+l.name.toUpperCase(),x-3,y+31,16,target?'#fff0cc':'#e5c1a3');
  if(done)bottle(l.x,l.y,0,.66);
  if(PASS>=2&&target){g.strokeStyle='#f5ce8a';g.setLineDash([5,5]);g.strokeRect(x+7,y-53,w-14,53);g.setLineDash([]);}
 });
 if(PASS>=2&&guess){g.fillStyle=guess.position&&guess.upright?'#a3e0b4':'#fed094';for(let t=.12;t<guess.t;t+=.12){const p=point(s.q,s.aim,t);g.beginPath();g.arc(X(p.x),Y(p.y)-21,3.2,0,7);g.fill();}bottle(guess.x,guess.y,guess.angle,.31);}
 if(['ready','charge','flight','result'].includes(phase)){
  let rot=s.angle;
  if(reduced&&phase==='flight')rot=0;
  if(phase==='result'&&s.outcome==='Upright!'){
   const wobble=Math.atan2(Math.sin(rot),Math.cos(rot)),mix=reduced?0:Math.max(0,1-(performance.now()-stamp)/170);
   rot=wobble*mix;
  }
  bottle(s.x,s.y,rot);
 }
 g.fillStyle='#475953';g.fillRect(28,28,180,13);g.fillStyle='#f1b471';g.fillRect(28,28,180*s.q/22,13);text(aim.toUpperCase()+' / CHARGE '+s.q,28,65,14);
 if(PASS>=3&&phase==='result'){g.fillStyle='#1a292b';g.fillRect(223,28,356,43);text(s.outcome,240,56,18,s.outcome==='Upright!'?'#bcf0cd':'#ffcabc');}
 if(['won','lost'].includes(phase)){g.fillStyle='#132127ee';g.fillRect(225,122,370,88);text(phase==='won'?'SHIFT COMPLETE':'OUT OF THROWS',250,165,28);text('Restart to toss again.',250,191,17);}
}
render();
