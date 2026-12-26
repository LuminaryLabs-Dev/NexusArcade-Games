import {makeRoom} from './room.mjs';
import {createCafeAudio} from './cafe-audio.mjs';
import {createEngine,createAuthoringDomain} from './engine-runtime.mjs';
import {MENU,SCHEDULE,ACTIONS,SAVE_KEY,RUSH_SECONDS,newRush,startRush,activeGuest,recipe,nextStep,act,tick,railAction,railTarget,chooseUpgrade,upgradeChoices,UPGRADE_INFO,skipUpgrade,discardPrep,finishSave,parseSave,freshSave} from './core.mjs';

import {frameBudget,persistShift,normalizedStick,pitchForEye} from './shift-lifecycle.mjs';

const canvas=document.querySelector('#cafe-world');
const textureRecipe=await fetch(new URL('../texture-factory.nexus',import.meta.url)).then(r=>{if(!r.ok)throw Error('Texture factory unavailable');return r.json();});
await Promise.all([['CafeTitle','cafe-title'],['CafeNotes','cafe-notes']].map(async ([family,file])=>{
 const face=new FontFace(family,'url('+new URL('../fonts/'+file+'.ttf',import.meta.url)+')');
 document.fonts.add(await face.load());
}));
const r=makeRoom(canvas,textureRecipe), keyDown=new Set();
const e=createEngine({kits:createAuthoringDomain()});
let save=freshSave(), run=newRush(), modelsReady=false, badLoad=false, paused=false, tickDebt=0, last=performance.now(), frozenDone=false, message='', wantedComfort=false, raf, disposed=false;
let yaw=0,pitch=-.17,mouse=null, hovered=null,mutes=false,seated=false,controlsOpen=false,savedState=null,wasTimed=false,serveReach=0,touchWalk=null,channel=0; const sound=createCafeAudio();
const zoom={x:0,z:3.59}; const story=[
 ['The sign swings shut','Mara promised she would make the last train.','Serve the late shift before midnight.'],
 ['A second cup','A porter waits quietly by the window.','Offer the bell delivery, or keep the line moving.'],
 ['The rain slows','Someone left their train ticket on the counter.','There is still time to finish the shift.'],
 ['One lamp left','The regulars know the way by the café light.','Keep the last order moving.']
];
const artPoint={start:{x:0,z:3.59,yaw:0,pitch:-.17}};
try{save=parseSave(localStorage.getItem(SAVE_KEY));const v=JSON.parse(localStorage.getItem('last-call-cafe-spatial-settings-v1')||'null');wantedComfort=v?.reducedMotion===true||matchMedia('(prefers-reduced-motion: reduce)').matches;mutes=v?.muted===true;seated=v?.seated===true;channel=Number.isInteger(v?.channel)?Math.max(0,Math.min(2,v.channel)):0;sound.mute(mutes);}catch{}
function saveSettings(){try{localStorage.setItem('last-call-cafe-spatial-settings-v1',JSON.stringify({reducedMotion:wantedComfort,muted:mutes,seated,channel}));}catch{}}
function reward(){if(frozenDone||!['won','over'].includes(run.state))return;frozenDone=true;sound.tap('close');const candidate=finishSave(save,run);try{savedState=persistShift(localStorage,SAVE_KEY,candidate,parseSave);}catch{savedState=false;}if(savedState)save=candidate;else message='The till could not save this score.';}
let inputOnly=false,pendingInput=null,inputCommits=0;
 e.scheduler.addSystem('input',()=>{
  if(pendingInput===null)return;
  const a=pendingInput;pendingInput=null;applyAction(a);inputCommits++;
 });
 e.scheduler.addSystem('simulate',()=>{if(!inputOnly)tick(run,.05);});
function fmt(s){return Math.floor(s/60)+':'+String(s%60).padStart(2,'0');}
const display=(s)=>s[0].toUpperCase()+s.slice(1);
function words(value,cap=29,max=3){const out=[];let line='';for(const w of value.split(/\s+/)){if(line.length+w.length+1>cap&&line){out.push(line);line='';}line+=(line?' ':'')+w;}if(line)out.push(line);return out.slice(0,max);}
function targetVisible(){
 const playing=run.state==='playing', guest=activeGuest(run), rr=recipe(run);
 const ready=!!guest&&run.progress===rr.steps.length,moving=!!run.rail?.moving, timed=railTarget(run), seconds=Math.max(0,Math.ceil(RUSH_SECONDS-run.time));
 r.open.visible(run.state==='ready');r.latch.visible(!playing&&run.state!=='ready');r.pause.visible(playing);r.comfort.visible(paused);
 r.skip.visible(run.upgradeDue);r.discard.visible(playing&&!!guest&&run.progress>0&&!moving&&!run.upgradeDue);
 r.controls.visible(!playing||paused);r.seated.visible(!playing||paused);
 r.controls.format({theme:'paper',lines:controlsOpen?['Walk: WASD / left drag','Look: drag · Tap tools','Pause: Esc · Seat: V']:['Controls']});
 r.closingArt(!playing&&run.state!=='ready');r.deliverySignals(timed,run.upgrades.includes('padded-stop'));
 if(timed&&!wasTimed)sound.tap('railReady');wasTimed=timed;
 r.storyArt(run.time,wantedComfort);r.prepArt(guest?.order,run.progress,playing&&!!guest);
 r.upgradeCards.forEach(c=>c.visible(run.upgradeDue));r.railStop.visible(playing);r.serve.visible(playing);
 r.open.format({theme:'active',lines:[!modelsReady?(badLoad?'RELOAD':'…'):'Start shift']});
 r.radio.g.userData.lamp.material.color.set(mutes?0x2b373a:0xe7b56c);
 r.levelDial.g.userData.knob.material=channel===0?r.radio.g.userData.dial.material:r.radio.g.userData.lamp.material;
 r.pause.g.userData.lever.rotation.x=paused?.9:-.45;
 r.setClock(run.time);
 r.till.format({lines:[String(playing?run.score:save.bestScore).padStart(3,'0')]});
 r.queueLights.forEach((m,i)=>m.material.color.set(i<run.hearts?0xdcb577:0x252b2e));
 r.serve.g.userData.plate.position.y=ready?.017:-.008;
 r.infill.material.color.set(timed?0xf1be62:0x2b5145);
 r.bonusBox.material.color.set(timed?0xffdc7c:0xbe8643);
 const currentStory=story[Math.min(3,Math.floor(run.time/80))];
 r.ticketBoard.visible((!playing&&run.state!=='ready')||!!guest||paused||run.upgradeDue);
 if(run.state==='ready')r.ticketBoard.format({theme:'paper',lines:['Last Call Café','Mara · closing shift']});
 else if(!playing)r.ticketBoard.format({theme:'paper',lines:[run.state==='won'?'Last train made':'Closed early',run.served+' served · '+run.score+' coins',savedState?'Score saved':'Score not saved']});
 else if(paused)r.ticketBoard.format({theme:'paper',lines:['On a break']});
 else if(run.upgradeDue)r.ticketBoard.format({theme:'paper',lines:['Between trains']});
 else if(guest){
  const marks=rr.steps.map((_,i)=>i<run.progress?'●':'○').join(' ');
  r.ticketBoard.format({theme:'paper',lines:[MENU[guest.order].title,marks]});
 }
 for(let i=0;i<4;i++){
  const g=playing?run.queue[i]:null;r.people[i].visible=Boolean(g);
  r.waitingTags[i].material.color.set(g?.patience<9?0xd6553d:0xb49454);
  if(g){
   const u=wantedComfort?1:Math.min(1,(run.time-g.enteredAt)/.54);
   r.people[i].position.x=-1.53+i*.94+(1-u)*1.35;r.people[i].position.z=-1.94-i*.11-(1-u)*.52;
   r.people[i].rotation.y=wantedComfort?0:(1-u)*-.5+(g.patience<9?.2:0)+.05*Math.sin(run.time*1.6+i);
   r.reachArm[i].rotation.x=wantedComfort?0:(i===0&&serveReach>0?-1.23:g.patience<9?-.7:g.patience<17?-.36:0);
  }
 }
 r.upgradeCards.forEach((p,i)=>{const x=upgradeChoices(run)[i];p.format({theme:x?'paper':'disabled',lines:x?[UPGRADE_INFO[x][0],...words(UPGRADE_INFO[x][1],30,2)]:['—']});});
 r.runout.visible(run.state==='ready'||(playing&&!guest&&run.nextGuest>0&&!run.upgradeDue&&!paused));
 r.runout.format({theme:'paper',lines:words(currentStory[1],30,3)});
 r.setTray(moving?(wantedComfort?Math.floor(run.rail.x*7)/7:run.rail.x):0,Boolean(guest&&(run.progress||ready)));
}
function mark(text){message=text;}
function action(a){
 if(!a||disposed)return;
 clock(performance.now());
 pendingInput=a;inputOnly=true;
 try{e.tick(.05);}finally{inputOnly=false;pendingInput=null;}
}
function applyAction(a){
 if(a==='mute'){void sound.unlock();mutes=!mutes;sound.mute(mutes);saveSettings();targetVisible();return;}
 if(a==='levels'){channel=(channel+1)%3;void sound.unlock();sound.cycleLevel(channel);saveSettings();targetVisible();return;}
 if(a==='seat'){seated=!seated;saveSettings();cameraAt();return;}
 if(a==='controls'){controlsOpen=!controlsOpen;targetVisible();return;}
 if(a==='comfort'){wantedComfort=!wantedComfort;saveSettings();targetVisible();return;}
 if(a==='open'){
  if(badLoad){location.reload();return;}if(!modelsReady||run.state==='playing')return;
  void sound.unlock();sound.tap('open');run=newRush();paused=false;tickDebt=0;frozenDone=false;savedState=null;wasTimed=false;serveReach=0;message='';startRush(run);last=performance.now();targetVisible();return;
 }
 if(a==='pause'&&run.state==='playing'&&!run.upgradeDue){paused=!paused;last=performance.now();targetVisible();return;}
 if(run.state!=='playing'||paused)return;
 if(run.upgradeDue){if(a==='skip'){skipUpgrade(run);targetVisible();return;}const m=a.match(/^upgrade([0-2])$/);if(m){const id=upgradeChoices(run)[Number(m[1])];if(id&&chooseUpgrade(run,id)){mark(run.notice);sound.tap('upgrade');}}targetVisible();return;}
 if(a==='discard'){if(discardPrep(run)){sound.tap('wrong');targetVisible();}return;}
 if(a==='rail'){
  const prior=run.rail?.moving,score=run.score;railAction(run);mark(run.notice);
  if(run.score>score){serveReach=.36;sound.tap('bell');r.touchTool('rail',true,wantedComfort);}
  else if(run.rail?.moving&&!prior){sound.tap('rail');r.touchTool('rail',true,wantedComfort);}
  else if(prior){sound.tap('wrong');r.touchTool('rail',false,wantedComfort);}
 }
 else if(ACTIONS.includes(a)){
  const first=activeGuest(run)?.id===1, prior=run.progress, ticket=activeGuest(run)?.id;
  const beforeServed=run.served;
  act(run,a);
  const success=run.served>beforeServed||run.progress>prior;if(run.served>beforeServed)serveReach=.42;
  sound.tap(run.served>beforeServed?'serve':success?'prep':'wrong');r.touchTool(a,success,wantedComfort);
  if(first&&activeGuest(run)?.id===ticket){
   if(run.progress>prior)mark(a.replace(/^./,c=>c.toUpperCase())+' complete.');
   else mark(a==='serve'?'Order not ready.':'No change.');
  }else mark(run.notice);
 }
 reward();targetVisible();
}
function clock(now){
 const dt=frameBudget(now,last,document.hidden);last=now;
 if(!modelsReady||disposed||run.state!=='playing'||paused||run.upgradeDue||document.hidden)return;
 tickDebt+=dt;
 let cap=6;
 while(tickDebt>=.05&&run.state==='playing'&&!run.paused&&cap-->0){
  e.tick(.05);tickDebt-=.05;
  if(run.events.some(i=>['miss','rail-return','close','upgrade-due'].includes(i.type)))mark(run.notice);
 }
 reward();
}
function canMove(x,z){
 if(z>10.10||z<-3.28||Math.abs(x)>(z>4.82?4.48:3.62))return false;
 if(z>4.32&&z<4.87&&Math.abs(x)>.94)return false;
 if(Math.abs(x)<2.65&&z>-.81&&z<1.22)return false;
 if(r.pass>=2&&x>2.25&&x<3.08&&[.95,2.71].some(center=>Math.abs(z-center)<.42))return false;
 if(r.pass>=2&&x>3.34&&[.95,2.71].some(center=>Math.abs(z-center)<.78))return false;
 return true;
}
function cameraAt(){r.camera.position.set(zoom.x,pitchForEye(seated),zoom.z);r.camera.rotation.set(pitch,yaw,0,'YXZ');r.camera.updateMatrixWorld();}
function move(dt){let dx=0,dz=0;const f=(touchWalk?.stick.forward||0)+(keyDown.has('KeyW')||keyDown.has('ArrowUp')?1:0)-(keyDown.has('KeyS')||keyDown.has('ArrowDown')?1:0),s=(touchWalk?.stick.side||0)+(keyDown.has('KeyD')?1:0)-(keyDown.has('KeyA')?1:0);
 if(keyDown.has('ArrowLeft'))yaw+=dt*1.5;if(keyDown.has('ArrowRight'))yaw-=dt*1.5;
 if(f||s){const v=dt*1.7/Math.max(1,Math.hypot(f,s)); dx=(s*Math.cos(yaw)-f*Math.sin(yaw))*v;dz=(-f*Math.cos(yaw)-s*Math.sin(yaw))*v;
 if(canMove(zoom.x+dx,zoom.z))zoom.x+=dx;if(canMove(zoom.x,zoom.z+dz))zoom.z+=dz;}
 cameraAt();
}
function onKey(ev){if(ev.altKey||ev.metaKey||ev.ctrlKey)return;const k=ev.code;
 if(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(k)){keyDown.add(k);ev.preventDefault();return;}
 if(ev.repeat)return;
 if(k==='Escape'){action('pause');ev.preventDefault();return;}
 if(k==='Home'){Object.assign(zoom,{x:artPoint.start.x,z:artPoint.start.z});yaw=artPoint.start.yaw;pitch=artPoint.start.pitch;cameraAt();ev.preventDefault();return;}
 if(k.startsWith('Digit')){const slot=Number(k.slice(5))-1;if(run.upgradeDue&&slot>=0&&slot<3)action('upgrade'+slot);else if(slot>=0&&slot<8)action(ACTIONS[slot]);return;}
 if(k==='Enter'||k==='Space'){if(run.state!=='playing')action('open');else if(k==='Enter'&&!run.upgradeDue)action('serve');else {const b=canvas.getBoundingClientRect();action(r.getHit(b.left+b.width/2,b.top+b.height/2));}ev.preventDefault();return;}
 if(k==='KeyB')action('rail');if(k==='KeyM')action(ev.shiftKey?'levels':'mute');if(k==='KeyV')action('seat');if(k==='KeyX')action(run.upgradeDue?'skip':'discard');
}
function down(ev){if(ev.button!==0&&ev.button!==2)return;canvas.focus({preventScroll:true});canvas.setPointerCapture(ev.pointerId);if(ev.pointerType==='touch'&&ev.clientX<canvas.clientWidth*.42&&!touchWalk){touchWalk={id:ev.pointerId,x:ev.clientX,y:ev.clientY,stick:{forward:0,side:0},moved:false};return;}mouse={id:ev.pointerId,x:ev.clientX,y:ev.clientY,ix:ev.clientX,iy:ev.clientY,drag:ev.button===2};}
function drag(ev){if(touchWalk?.id===ev.pointerId){touchWalk.stick=normalizedStick(ev.clientX-touchWalk.x,ev.clientY-touchWalk.y);touchWalk.moved||=Math.hypot(ev.clientX-touchWalk.x,ev.clientY-touchWalk.y)>9;return;}if(mouse?.id===ev.pointerId){if(Math.hypot(ev.clientX-mouse.ix,ev.clientY-mouse.iy)>6)mouse.drag=true;if(mouse.drag){yaw-=.0036*(ev.clientX-mouse.x);pitch=Math.max(-1,Math.min(.68,pitch-.0036*(ev.clientY-mouse.y)));cameraAt();}mouse.x=ev.clientX;mouse.y=ev.clientY;}else {const a=r.getHit(ev.clientX,ev.clientY);if(a!==hovered){hovered=a;canvas.style.cursor=a?'pointer':'grab';}}}
function up(ev){if(touchWalk?.id===ev.pointerId){if(!touchWalk.moved)action(r.getHit(ev.clientX,ev.clientY));touchWalk=null;return;}if(mouse?.id===ev.pointerId){if(!mouse.drag)action(r.getHit(ev.clientX,ev.clientY));mouse=null;}}
let visual=performance.now();function frame(now){if(disposed)return;raf=requestAnimationFrame(frame);const dt=Math.min(.12,Math.max(0,(now-visual)/1000));visual=now;serveReach=Math.max(0,serveReach-dt);r.animateTools(dt,wantedComfort);sound.mix({active:run.state==='playing',paused:paused||run.upgradeDue,exterior:zoom.z>4.63});targetVisible();r.renderer.render(r.scene,r.camera);}
let lastMove=performance.now();
const simTimer=setInterval(()=>{if(!disposed){const t=performance.now();if(!document.hidden)move(Math.min(.12,frameBudget(t,lastMove)));lastMove=t;clock(t);}},25);
let abort=new AbortController();const opt={signal:abort.signal};
canvas.addEventListener('pointerdown',down,opt);canvas.addEventListener('pointermove',drag,opt);canvas.addEventListener('pointerup',up,opt);canvas.addEventListener('pointercancel',ev=>{if(touchWalk?.id===ev.pointerId)touchWalk=null;if(mouse?.id===ev.pointerId)mouse=null;},opt);
canvas.addEventListener('contextmenu',e=>e.preventDefault(),opt);
window.addEventListener('keydown',onKey,opt);window.addEventListener('keyup',x=>keyDown.delete(x.code),opt);window.addEventListener('resize',r.size,opt);
function resetTransient(){keyDown.clear();touchWalk=mouse=null;last=performance.now();tickDebt=0;}
 window.addEventListener('blur',resetTransient,opt);
 document.addEventListener('visibilitychange',resetTransient,opt);

window.addEventListener('pagehide',()=>{disposed=true;clearInterval(simTimer);cancelAnimationFrame(raf);abort.abort();sound.close();r.scene.traverse(o=>{o.geometry?.dispose();o.material?.map?.dispose();o.material?.dispose?.();});r.renderer.dispose();},{once:true});
window.addEventListener('pageshow',ev=>{if(ev.persisted)location.reload();});
sound.cycleLevel(channel);cameraAt();targetVisible();raf=requestAnimationFrame(frame);
r.models().then(()=>{if(!disposed){modelsReady=true;targetVisible();}}).catch(err=>{badLoad=true;mark('Could not load the three café props. Reload to retry.');console.error(err);targetVisible();});
if(['localhost','127.0.0.1'].includes(location.hostname)&&new URLSearchParams(location.search).has('qa')){
 Object.defineProperty(window,'cafeSpatialProof',{value:Object.freeze({
  inspect:()=>({ready:modelsReady,failed:badLoad,mode:run.state,time:run.time,paused,upgradeDue:run.upgradeDue,order:activeGuest(run)?.order??null,ticket:activeGuest(run)?.id??null,score:run.score,served:run.served,railServed:run.railServed,progress:run.progress,rail:run.rail?.x??null,target:railTarget(run),props:r.props.size,position:{...zoom},savedState,seated,cameraY:r.camera.position.y,missed:run.missed,upgrades:[...run.upgrades],receiptVisible:r.ticketBoard.surface.visible,latchVisible:r.latch.g.visible,yaw,pitch,camera3D:r.camera.isPerspectiveCamera,visibleDOM:[...document.body.children].filter(n=>!(n instanceof HTMLScriptElement)).map(n=>n.tagName),best:save.bestScore,engine:e.getLastTickCommit()?.committed??null,webgl:r.renderer.getContext().constructor.name,drawCalls:r.renderer.info.render.calls}),
  audio:()=>sound.snapshot(), texture:()=>({profiles:r.materialCount,inputCommits}), point:id=>r.screenPoint(id), hit:(x,y)=>r.getHit(x,y), fixtureIds:()=>r.installed.slice().sort(),
  stage:(x,z,ay,ap)=>{Object.assign(zoom,{x,z});yaw=ay;pitch=ap;cameraAt();}
 })});
}

