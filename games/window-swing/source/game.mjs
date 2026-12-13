import {fresh,step,pos,stations,aligned,limit} from './model.mjs';
const PASS=3,get=id=>document.getElementById(id),canvas=document.querySelector('canvas'),g=canvas.getContext('2d');
const X=x=>420+102*x,Y=y=>50+63*y, keys=new Map(),reduced=matchMedia('(prefers-reduced-motion:reduce)').matches;
let s=fresh(),seal=false,sound=false,ac=null;
const tone=()=>{if(!sound||ac?.state!=='running')return;const o=ac.createOscillator(),v=ac.createGain();o.type='sine';o.frequency.setValueAtTime(449,ac.currentTime);o.frequency.exponentialRampToValueAtTime(660,ac.currentTime+.10);v.gain.value=.04;v.gain.exponentialRampToValueAtTime(.001,ac.currentTime+.17);o.connect(v);v.connect(ac.destination);o.start();o.stop(ac.currentTime+.19);};
if(PASS>=3){const b=get('sound');b.hidden=false;b.onclick=async()=>{if(sound)sound=false;else try{ac??=new AudioContext();await ac.resume();sound=ac.state==='running';if(sound)tone();}catch{}b.setAttribute('aria-pressed',String(sound));b.textContent='Sound: '+(sound?'on':'off');};}
const any=k=>[...keys.values()].includes(k);
const side=(l,r)=>Number(any(r))-Number(any(l));
const apply=i=>{const previous=s;s=step(s,i);if(s.station>previous.station)tone();render();};
function startReset(){keys.clear();seal=false;apply(s.phase==='ready'?{start:true}:{reset:true});}
get('start').onclick=startReset;get('seal').onclick=()=>{if(s.phase==='run')seal=true;};
for(const id of ['left','right','up','down']){
 const b=get(id);
 b.onpointerdown=e=>{if(e.button!==0)return;e.preventDefault();b.setPointerCapture(e.pointerId);keys.set('ptr'+e.pointerId,id);};
 b.onpointerup=b.onpointercancel=b.onlostpointercapture=e=>keys.delete('ptr'+e.pointerId);
}
const map={ArrowLeft:'left',ArrowRight:'right',ArrowUp:'up',ArrowDown:'down'};
window.addEventListener('keydown',e=>{if(e.ctrlKey||e.altKey||e.metaKey)return;if(map[e.key]){e.preventDefault();if(s.phase==='run')keys.set(e.code,map[e.key]);}else if(['Space','Enter','KeyR'].includes(e.code)){
 if(e.code==='Enter'&&e.target instanceof HTMLButtonElement)return;
 e.preventDefault();if(e.repeat)return;
 if(e.code==='Space'&&s.phase==='run')seal=true;else if(e.code==='Enter')startReset();else if(e.code==='KeyR'){keys.clear();seal=false;apply({reset:true});}
}});
window.addEventListener('keyup',e=>keys.delete(e.code));window.addEventListener('blur',()=>{keys.clear();seal=false;});
setInterval(()=>{if(s.phase==='run'){apply({swing:side('left','right'),winch:side('up','down'),seal});seal=false;}},100);
function line(pts,color='#aeb99f',w=1){g.beginPath();g.moveTo(...pts[0]);for(const q of pts.slice(1))g.lineTo(...q);g.strokeStyle=color;g.lineWidth=w;g.stroke();}
function txt(t,x,y,size,color='#f8e2b7'){g.fillStyle=color;g.font='800 '+size+'px system-ui';g.fillText(t,x,y);}
function rect(x,y,w,h,c){g.fillStyle=c;g.fillRect(x,y,w,h);}
function disk(x,y,r,c){g.beginPath();g.arc(x,y,r,0,7);g.fillStyle=c;g.fill();}
function render(){
 const at=stations[s.station],p=pos(s),x=X(p.x),y=Y(p.y),running=s.phase==='run',steady=s.steady===3;
 document.body.dataset.swing=JSON.stringify(s);
 get('stats').textContent=s.station+' / 3 sealed · '+Math.ceil((limit-s.tick)/10)+' s';
 get('start').textContent=s.phase==='ready'?'Start':'Restart';
 get('seal').disabled=!running;
 const gapX=at?at.x-p.x:0,gapY=at?at.y-p.y:0;
 const guide=PASS>=2&&running
   ?(aligned(s)?'In reach. Ease off and let the cradle settle.':('Target: '+at.name+'. '+[Math.abs(gapY)>.22?(gapY>0?'Lower':'Raise'):'',Math.abs(gapX)>.24?(gapX>0?'pull right':'pull left'):''].filter(Boolean).join(' · ')+'.'))
   :'Target: '+at?.name+'.';
 const msg=s.phase==='ready'?'Start at the roof. East transom is first.':s.phase==='won'?'Shift done. All three windows sealed.':s.phase==='lost'?'Shift over. Restart to try again.':steady?'Steady. Seal '+at.name+'.':s.feedback==='Sealed.'?'Sealed. Next: '+at.name+'.':(s.feedback||guide);
 if(get('status').textContent!==msg)get('status').textContent=msg;
 if(PASS>=3&&(!running||steady||s.feedback)&&get('announce').textContent!==msg)get('announce').textContent=msg;
 const bg=g.createLinearGradient(0,0,0,420);bg.addColorStop(0,'#223e48');bg.addColorStop(1,'#c7866a');rect(0,0,840,420,bg);
 for(let i=0;i<12;i++){let bx=i*76-12,by=236+(i*47)%100;rect(bx,by,48,420-by,i%2?'#384a4d':'#4c585b');for(let a=0;a<3;a++)for(let b=0;b<5;b++)rect(bx+6+a*13,by+12+b*18,4,6,'#dfac7542');}
 rect(198,34,452,386,'#1e2f2d');rect(208,39,431,381,'#465d54');rect(225,54,390,366,'#395148');
 for(let i=0;i<7;i++)rect(225,80+i*53,390,3,'#658073');
 for(const col of [230,350,488,607])rect(col,57,4,353,'#789283');
 for(let i=0;i<6;i++){const yy=Y(.98+i*.78);for(const xx of [246,370,535]){rect(xx,yy,45,32,'#1c312f');rect(xx+3,yy+3,37,26,'#527067');line([[xx+6,yy+17],[xx+39,yy+17]],'#81937c');}}
 rect(197,40,453,13,'#a1a784');rect(190,33,469,9,'#d0c48f');
 stations.forEach((t,i)=>{
  const px=X(t.x),py=Y(t.y),active=i===s.station,done=i<s.station;
  rect(px-27,py-22,54,44,active?'#ffd292':done?'#c9eadd':'#829f8f');
  rect(px-23,py-18,46,36,active?'#d5a369':done?'#567868':'#1c3f36');
  line([[px-22,py],[px+22,py]],active?'#ffdfa1':'#b6c4a2',2);
  line([[px,py-18],[px,py+18]],active?'#ffdfa1':'#b6c4a2',2);
  txt(done?'OK':String(i+1),px-7,py+5,14,active?'#1a2c27':'#f1e8ce');
  if(active)txt(t.name,px+33,py+4,16,'#fff0ba');
 });
 if(PASS>=2&&at&&running){
  const px=X(at.x),py=Y(at.y);g.setLineDash([4,4]);
  line([[px-37,py],[px+31,py]],'#fff0b5',1.4);
  line([[px,py-33],[px,py+29]],'#fff0b5',1.4);g.setLineDash([]);
  for(let i=0;i<3;i++)rect(px-22+i*16,py+27,12,5,i<s.steady?'#c0f7bc':'#203932');
  txt(steady?'READY':aligned(s)?'SETTLING':'ALIGN',px-26,py+49,12,'#fff0b5');
  if(aligned(s)&&!steady){const v=s.w*s.rope;line([[x,y],[x+v*27,y]],'#ffba83',3);}
 }
 line([[420,50],[x,y]],'#151c1e',6);line([[420,50],[x-1,y]],'#ded8b3',2.2);
 disk(420,49,10,'#192c31');disk(420,49,6,'#c7b181');
 g.save();g.translate(x,y);if(!reduced||PASS<3)g.rotate(s.angle*.40);
 rect(-24,3,48,11,'#dda657');rect(-23,10,47,4,'#282f2e');rect(-15,-8,30,11,'#e7c385');
 disk(0,-16,7,'#ecd7ac');rect(-8,-22,16,4,'#db8d4a');
 line([[-22,3],[-16,-7],[16,-7],[22,3]],'#fbe4aa',2);g.restore();
 if(PASS>=3&&running&&s.station&&s.feedback==='Sealed.'){const last=stations[s.station-1];txt('SEALED',X(last.x)-24,Y(last.y)-29,13,'#c6f2bd');}
 if(steady&&PASS>=3){disk(x,y-33,11,'#b8ebaf');txt('✓',x-6,y-28,15,'#183125');}
 if(['won','lost'].includes(s.phase)){rect(251,104,338,73,'#182b2b');txt(s.phase==='won'?'ALL WINDOWS SEALED':'SHIFT OVER',274,139,26);txt('Restart to swing again.',275,162,15);}
}
render();
