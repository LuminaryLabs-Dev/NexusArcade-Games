import * as T from './three/three.module.js';
import {createSceneRuntime, ENGINE_PIN} from './engine.mjs';
import {installArcadeScoreEngineKit} from './score.mjs';
import {mechanic,clamp,rainAim,rainRadius} from './sim.mjs';
const read=async f=>(await fetch('./'+f)).json();
const d=await read('game.nexus'), info=await read(d.startScene),cfg=await read('system.json');
if(cfg.engine.ref!==ENGINE_PIN||info.id!==d.id||!d.assets.includes('system.json'))throw Error('Configuration mismatch');
const orbit=info.slug==='orbit-swap';
const shapes=Object.fromEntries(Object.keys(cfg.bindings).map((k,i)=>[k,{position:[i*5,0,0],radius:1,halfExtents:[1,1,1],size:[2,2,2]}]));
const scene=createSceneRuntime(cfg,shapes);scene.pause();
const core=installArcadeScoreEngineKit(scene.engine,{slug:info.slug,mechanicId:info.slug+'/1',createMechanic:mechanic(orbit)});
const screen=document.querySelector('canvas'),ctx=screen.getContext('2d',{alpha:false});
const W=screen.width,H=screen.height;
const renderer=new T.WebGLRenderer({antialias:true,alpha:true,powerPreference:'high-performance'});
renderer.setSize(W,H,false);renderer.setClearColor(0,0);
const world=new T.Scene(),camera=new T.OrthographicCamera(-8,8,5,-5,.1,80);
camera.position.set(0,0,19);
world.add(new T.HemisphereLight(0xfffbea,0x585786,1.9));
function sun(color,x,y,z,k){const l=new T.DirectionalLight(color,k);l.position.set(x,y,z);world.add(l)}
sun(0xffedcc,-4,8,6,2.5);sun(orbit?0x5fe8ff:0xff9874,6,1,-5,3.1);
const metal=(color,m=.23,r=.39)=>new T.MeshStandardMaterial({color,metalness:m,roughness:r});
const sphere=new T.SphereGeometry(1,20,14),box=new T.BoxGeometry(1,1,1);
function mesh(root,geo,mat,x=0,y=0,z=0,a=1,b=a,c=a){
 const o=new T.Mesh(geo,mat);o.position.set(x,y,z);o.scale.set(a,b,c);root.add(o);return o
}
function group(root,x=0,y=0,z=0){const o=new T.Group();o.position.set(x,y,z);root.add(o);return o}
const pads=['#68f6e1','#ffa65a','#ee9cff'],gems=[new T.OctahedronGeometry(.26),new T.BoxGeometry(.35,.35,.35),new T.SphereGeometry(.233,16,12)],gemM=pads.map(c=>metal(c,.22,.18));
const brass=metal(0xe8ac57,.69),dark=metal(0x243958,.6),ivory=metal(0xfff5db,.18),coal=metal(0x0d2338);
const xy=(r,a)=>[r*Math.sin(a*Math.PI/3),r*Math.cos(a*Math.PI/3)];
const frames=[],marks=[],islands=[],lobes=[],embers=[],showers=[],fires=[];
const base=group(world,orbit?-1.9:0,orbit?0:-.3,0);
const glow=new T.MeshBasicMaterial({color:0x77ffe2}),orange=new T.MeshBasicMaterial({color:0xff9d58});
const donut=(parent,r,w,m,x=0,y=0,z=0)=>mesh(parent,new T.TorusGeometry(r,w,8,72),m,x,y,z);
let center,cloud,guide,span,steering=0;
const targets=[];
if(orbit){
 base.rotation.x=-.27;
 const plate=mesh(base,new T.CylinderGeometry(3.88,4.05,.36,76),coal,0,0,-.46);plate.rotation.x=Math.PI/2;
 donut(base,3.9,.095,brass);donut(base,3.68,.023,ivory);
 for(let k=0;k<72;k++){
  const tick=mesh(base,box,k%6?dark:brass,...xy(3.79,k/12),.02,.031,k%6?.08:.155,.05);tick.rotation.z=-k*Math.PI/36
 }
 for(let i=0;i<3;i++){
  const r=1.27+i*.99,f=group(base,0,0,.1);frames.push(f);
  donut(f,r,.26,dark);donut(f,r+.255,.031,brass);donut(f,r-.255,.033,brass);
  const rim=donut(base,r+.33,.029,glow);marks.push(rim);
  f.userData.pieces=[];
  for(let k=0;k<6;k++){
   const p=group(f,...xy(r,k),.31);
   donut(p,.267,.038,brass);
   f.userData.pieces.push(mesh(p,gems[0],gemM[0]));
   const a=(k+i)/3;mesh(base,sphere,gemM[(k+i)%3],...xy(r+.35,k+.115),.41,.091)
  }
 }
 center=mesh(base,gems[0],gemM[0],0,0,.58,1.57,1.57,1.57);
 donut(base,.6,.072,brass,0,0,.29);
 const needle=mesh(base,new T.ConeGeometry(.18,.33,4),ivory,0,3.71,.36);needle.rotation.z=Math.PI
}else{
 const cream=metal(0xfff7ed,.04),mint=metal(0xb6ffef,.04),green=metal(0x24836c,.02),leaf=metal(0x66cb82,.04),rock=metal(0x5a5075,0);
 cloud=group(base);
 guide=group(base,0,0,1);
 for(let i=0;i<6;i++)mesh(guide,sphere,glow,0,1.02-i*.24,0,.034,.066,.034);
 span=group(guide,0,-.42);
 mesh(span,box,glow,0,0,0,2,.04,.04);
 for(const end of [-1,1])mesh(span,box,glow,end,.07,0,.026,.18,.04);
 for(const side of [-1,1]){
  const l=group(cloud,side*1.04,0);lobes.push(l);
  for(const [x,y,r] of [[0,0,.52],[-.44,0,.31],[.43,0,.31],[-.2,.22,.37],[.17,.18,.41]])mesh(l,sphere,cream,x,y,0,r,r*.83,r);
  mesh(l,sphere,mint,0,-.15,-.09,.69,.27,.39);
  for(const x of [-.13,.13])mesh(l,sphere,coal,x,.015,.51,.041,.070,.032)
 }
 for(let i=0;i<5;i++){
  const island=group(base,(i-2)*2.15,-2.23,0);islands.push(island);
  mesh(island,new T.ConeGeometry(.98,1.85,7),rock,0,-.9,-.05).rotation.z=Math.PI;
  mesh(island,new T.CylinderGeometry(.97,1,.23,12),green,0,0,0).rotation.x=.18;
  mesh(island,new T.CylinderGeometry(.11,.2,1.14,7),brass,0,.64,0);
  for(let k=0;k<3;k++)mesh(island,new T.ConeGeometry(.66-k*.1,.92,9),k===1?green:leaf,0,.84+k*.34,0);
  targets.push(donut(island,.81,.048,glow,0,1.04,.92));
  const fire=group(island,0,1.42,.48);fires.push(fire);
  for(let j=0;j<5;j++)mesh(fire,new T.ConeGeometry(.21,.78,5),j%2?orange:metal(0xff5128),.21*(j-2),Math.sin(j)*.2,.095*j).rotation.z=.16*(2-j)
 }
 for(let i=0;i<22;i++){
  const x=group(base);embers.push(x);
  mesh(x,new T.ConeGeometry(.18,.57,7),metal(0xff5a26),0,.14,0);mesh(x,sphere,orange,0,0,.07,.154);
  const rain=group(base);showers.push(rain);for(let k=0;k<7;k++)mesh(rain,sphere,glow,.15*(k-3),.12*Math.sin(k*9),.4,.032,.178,.024)
 }
 for(let i=0;i<18;i++){
  const o=mesh(world,new T.ConeGeometry(1.9,3+(i*7)%4,6),metal(i%2?0x415581:0x536498,0),i%9*2-8,-3.3-(i%5)*.23,-6+i*.12);
  o.rotation.z=Math.sin(i)*.3
 }
}
function gem(o,k,t){o.geometry=gems[k];o.material=gemM[k];o.rotation.set(.27,t,.14)}
function drawWorld(s,t){
 if(orbit){
  frames.forEach((f,i)=>{
   const r=s.rings[i];f.rotation.z=-(r?r.angle*Math.PI/3:Math.sin(t*.22+i)*.4);
   marks[i].visible=s.selected===i;
   f.userData.pieces.forEach((o,k)=>gem(o,r?r.faces[k]:(k+i)%3,t*.52))
  });gem(center,s.center,t*.55)
 }else{
  cloud.position.set(s.mode==='intro'?-2.25:s.x,1.72+.048*Math.sin(t*2.6),.1);cloud.rotation.z=-s.vx*.4;
  const aim=s.mode==='run'&&rainAim(s,steering);
  guide.visible=!!aim;
  if(aim){guide.position.x=aim.x;span.scale.x=rainRadius(s)}
  targets.forEach((ring,i)=>{ring.visible=!!aim&&Math.abs(aim.x-islands[i].position.x)<rainRadius(s)});
  lobes.forEach((l,i)=>{l.scale.x=1+.11*s.powers[0];l.scale.y=.8+s.water[i]*.067});
  fires.forEach((f,i)=>{f.visible=!!s.flames[i];f.scale.y=.75+.34*s.flames[i]+.19*Math.sin(t*17+i)});
  for(const [pool,list] of [[embers,s.drops],[showers,s.rain]])pool.forEach((o,i)=>{const e=list[i];o.visible=!!e;if(e)o.position.set(e.x,e.y,.65)})
 }
 renderer.render(world,camera);
}
let s=core.snapshot(),best=0,ac,previousBeat=-1,prevNote=0;
try{best=Number(localStorage.getItem(d.saveNamespace))||0}catch{}
function audio(){if(!ac&&window.AudioContext)ac=new AudioContext();if(ac?.state==='suspended')ac.resume().catch(()=>{})}
function ping(n,dur=.15,volume=.06,shape='sine'){
 if(!s.sound||!ac)return;
 const now=ac.currentTime,o=ac.createOscillator(),g=ac.createGain();o.type=shape;o.frequency.value=220*2**(n/12);
 g.gain.setValueAtTime(.00001,now);g.gain.linearRampToValueAtTime(volume,now+.013);g.gain.exponentialRampToValueAtTime(.00001,now+dur);
 o.connect(g);g.connect(ac.destination);o.start();o.stop(now+dur+.02)
}
const held=new Set(),queued={};
let previous={},axis=0;
const codes={ArrowLeft:'left',KeyA:'left',KeyD:'right',ArrowRight:'right',KeyW:'up',ArrowUp:'up',ArrowDown:'down',KeyS:'down',Space:'act',Enter:'enter',Escape:'pause',KeyP:'pause',KeyM:'mute',KeyR:'restart'};
function trigger(a){
 if(a==='right'||a==='left')queued.turn=a==='left'?-1:1;
 else if(a==='up'||a==='down')queued.row=a==='up'?-1:1;
 else if(a==='enter')queued[s.mode==='run'?'pause':'act']=true;
 else queued[a]=true
}
window.addEventListener('keydown',e=>{
 if(!codes[e.code]||e.altKey||e.metaKey||e.ctrlKey)return;
 e.preventDefault();if(e.repeat)return;audio();held.add(codes[e.code]);trigger(codes[e.code])
});
window.addEventListener('keyup',e=>held.delete(codes[e.code]));
const touches=new Map();
screen.onpointerdown=e=>{
 audio();screen.focus();screen.setPointerCapture(e.pointerId);
 const rect=screen.getBoundingClientRect(),x=(e.clientX-rect.left)*W/rect.width,y=(e.clientY-rect.top)*H/rect.height;
 const hit=buttons.find(([l,t,w,h])=>x>=l&&x<=l+w&&y>=t&&y<=t+h);
 if(!hit)return;
 const action=hit[4];
 if(typeof action==='number'){
  const current=s.mode==='upgrade'?s.choice:s.menu;
  if(current===action)trigger('act');
  else {queued.row=action-current;queued.act=true}
 }else{touches.set(e.pointerId,action);trigger(action)}
};
screen.onpointerup=screen.onpointercancel=screen.onlostpointercapture=e=>touches.delete(e.pointerId);
let hiddenAt;
function autopause(){held.clear();touches.clear();if(s.mode==='run')queued.pause=true}
window.onblur=autopause;
document.onvisibilitychange=()=>{
 if(document.hidden){hiddenAt=performance.now();autopause()}
 else if(hiddenAt){
  const lose=Math.round((performance.now()-hiddenAt)*.06);
  queued.debit=lose;hiddenAt=0;last=performance.now()
 }
};
function gamepad(){
 const pad=navigator.getGamepads?.()?.[0];if(!pad){previous={};axis=0;return}
 const p=n=>!!pad.buttons[n]?.pressed;
 const b={left:p(14)||pad.axes[0]<-.46,right:p(15)||pad.axes[0]>.46,up:p(12)||pad.axes[1]<-.46,down:p(13)||pad.axes[1]>.46,act:p(0),pause:p(9)||p(1)};
 for(const a in b)if(b[a]&&!previous[a])trigger(a);
 previous=b;axis=Number(b.right)-Number(b.left)
}
function tick(){
 const active=k=>held.has(k)||[...touches.values()].includes(k);
 const input={axis:clamp(Number(active('right'))-Number(active('left'))+axis,-1,1),...queued};
 for(const k in queued)delete queued[k];
 const prev=s.mode;
 steering=input.axis;
 s=core.advance(input);
 if(s.mode==='run'&&s.frames>0){
  const beat=Math.floor(s.frames/(orbit?18:15));
  if(beat!==previousBeat){previousBeat=beat;ping((orbit?[0,7,14,7,3,10,15,10]:[5,12,14,17,9,16,19,12])[beat%8]-12,.55,.027,'triangle')}
 }
 if(prev!==s.mode)ping(s.mode==='results'?-7:13,.33);
 if(s.seq!==prevNote){prevNote=s.seq;const k=s.notes[0]?.kind||0;ping(k<0?-9:k?19:7,.22,.069,k<0?'sawtooth':'sine')}
 if(s.mode==='results'&&s.score>best){best=s.score;try{localStorage.setItem(d.saveNamespace,String(best))}catch{}}
}
const white='#fff9ec',cyan='#7ef8e5',gold='#ffd092',ink='#09192f',light='#bfd5e6';
let buttons=[];
const box2=(x,y,w,h,color,r=14)=>{ctx.fillStyle=color;ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fill()};
function text(str,x,y,size=20,color=white,align='center',weight=700){
 ctx.fillStyle=color;ctx.font=weight+' '+size+'px system-ui';ctx.textAlign=align;ctx.textBaseline='middle';ctx.fillText(str,x,y)
}
function button(x,y,w,h,label,a,on=false){
 box2(x,y,w,h,on?cyan:'#203854ed',12);text(label,x+w*.5,y+h/2,18,on?ink:white);buttons.push([x,y,w,h,a])
}
function draw(t){
 buttons=[];
 const grad=ctx.createLinearGradient(0,0,0,H);grad.addColorStop(0,orbit?'#080f23':'#163368');grad.addColorStop(.6,orbit?'#173453':'#bc7497');grad.addColorStop(1,orbit?'#101829':'#f3b571');
 ctx.fillStyle=grad;ctx.fillRect(0,0,W,H);
 for(let k=0;k<155;k++){ctx.fillStyle=k%4?'#fff5cf80':'#fffbe9';ctx.fillRect((k*421.34+19)%W,((k*k*3.8+t*1.3)%H),k%3+1,2)}
 if(!orbit){
  ctx.fillStyle='#ffe9a7';ctx.beginPath();ctx.arc(310,315,122,0,Math.PI*2);ctx.fill()
 }
 drawWorld(s,t);ctx.drawImage(renderer.domElement,0,0);
 const fmt=n=>String(n).padStart(2,'0'),sec=Math.max(0,Math.ceil((18000-s.frames)/60));
 if(s.mode==='run'){
  box2(20,16,1080,64,ink+'eb');text(info.title,44,48,24,white,'left',900);
  text('◆'.repeat(Math.max(0,s.hp))+'◇'.repeat(Math.min(5,5-s.hp)),320,47,20,gold);
  text(fmt(Math.floor(sec/60))+':'+fmt(sec%60),554,48,31,sec<=60?gold:cyan);
  text(String(s.score).padStart(6,'0'),824,47,28,white);
  button(972,25,114,46,'Pause','pause');
  if(orbit){
   box2(755,111,336,445,ink+'db');
   text('LOCK   '+fmt(s.stage),781,147,19,cyan,'left');
   text('Match the small lights.',781,193,23,white,'left');
   text('↑  ↓     Select a ring',781,235,18,light,'left');
   text('←  →    Turn one step',781,267,18,light,'left');
   text('Space   Swap the top gem',781,300,18,light,'left');
   text('              with the center',781,328,18,light,'left');
   box2(777,366,287,66,'#21304b');
   text('NEVER SWAP IN',797,399,15,white,'left');text(['◆','■','●'][s.ban],1024,397,30,pads[s.ban]);
   text(s.goal+' / 18 matched',781,472,22,cyan,'left');
   text('Moves left   '+(25+4*s.powers[0]-s.moves),781,509,18,white,'left')
  }else{
   box2(26,97,250,78,ink+'d8');text('WAVE   '+fmt(s.stage)+'   ·   '+s.goal+' / 9',47,121,17,white,'left');text('Water     '+s.water[0]+'   |   '+s.water[1],47,152,19,cyan,'left');
   box2(822,99,272,78,ink+'d8');text('Hold ← or → to aim.',958,124,18);text('Squeeze to water rings.',958,151,18,cyan)
  }
  const n=s.notes[0];if(n&&s.frames-n.at<65){box2(749,557,343,48,ink+'de');text(n.text,920,581,20,n.kind<0?'#ff9281':cyan)}
  const keys=orbit?[['◀','left'],['▶','right'],['Inner','up'],['Outer','down'],['Swap','act']]:[['◀    Left','left'],['Right    ▶','right'],['Squeeze rain','act']];
  const w=980/keys.length;keys.forEach(([label,a],i)=>button(70+i*w,619,w-9,63,label,a,a==='act'));
 }else{
  const up=s.mode==='upgrade',pause=s.mode==='pause',settings=s.mode==='settings',ends=s.mode==='results';
  const x=orbit?698:606,w=W-x-32,c=x+w/2;
  box2(x,70,w,561,ink+'f4',25);text(orbit?'C E L E S T I A L    /    0 1':'F I R E   S E A S O N    /    0 2',c,119,14,cyan);
  text(up?'Choose a perk':ends?(s.hp>0?'Time’s up':'Run ended'):pause?'Paused':settings?'Settings':info.title,c,179,orbit?38:44,white,'center',900);
  let description=orbit?['Align each ring to its lights.','Swap a gem at twelve o’clock.','Avoid the forbidden color.']:['Catch sparks with the cloud’s wings.','Hold ← or → to pick a wing.','Squeeze rain over the burning trees.'];
  if(up)description=['Build a stronger '+(orbit?'mechanism.':'storm.'),'Each choice stacks.'];
  if(ends)description=['Score  '+s.score+'    ·    Best  '+best,'Stage  '+s.stage+'   /   Perks  '+s.powers.join(' + ')];
  if(pause)description=['Break time left   '+Math.ceil(s.lease/60)+'s'];
  if(settings)description=['Changes apply immediately.'];
  description.forEach((v,i)=>text(v,c,235+i*31,18,light));
  let choices=up?(orbit?['Shield  +  4 extra moves','Overclock  +  90 points per lock']:['Wider wings  +  1 shield','Expand the rain shower']):settings?['Music and effects   '+(s.sound?'ON':'OFF'),'Reduced motion   '+(s.quiet?'ON':'OFF'),'Back']:pause?['Resume','Settings','Restart','Exit to title']:[ends?'Try again':'Play   /   5:00','Settings'];
  choices.forEach((v,i)=>button(x+29,choices.length===4?266+i*64:345+i*69,w-58,55,v,i,(up?s.choice:s.menu)===i));
  text(up?'Choose in '+Math.ceil(s.lease/60)+'s':pause||settings?'Arrows select    /    Space confirms':'Best   '+best+'     ·     Space to play',c,583,16,gold)
 }
}
let last=performance.now(),acc=0;
function frame(now){
 const dt=Math.min(1,(now-last)*.001);last=now;acc+=dt;gamepad();
 while(acc>=1/60){tick();acc-=1/60}
 draw(s.quiet?0:(s.mode==='intro'?now/1000:s.frames/60));
 requestAnimationFrame(frame)
}
screen.focus();screen.dataset.ready=info.slug;
window.arcadeSnapshot=()=>structuredClone(s);
requestAnimationFrame(frame);
