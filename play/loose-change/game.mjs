import {initialScore,updateScore} from './score-attack.mjs';
import {mountGame,createPresentationDomain,ENGINE_PIN} from './engine.mjs';
import * as T from './three/three.module.js';
import {installFringe} from './fringe.mjs';
import {initial,step,DT} from './drive.mjs';
import {route,L} from './world.mjs';
import {position,buildDistrictView} from './course-view.mjs';
import {installTrackHorizon,HORIZON_ID} from './track-horizon.mjs';
import {gameRoom} from './room-client.mjs';
const opts=new URLSearchParams(location.search), qa=opts.get('capture')==='1';
const online=false,scoreMode=opts.get('score')!=='0'; // Public Pages has no room service.
let seed=opts.get('seed')||crypto.randomUUID(), graph=route(seed,{challenge:scoreMode});
const root=document.querySelector('#play'),surface=document.querySelector('#surface'),data=await (await fetch('prefabs.json')).json();
if(data.engine.ref!==ENGINE_PIN)throw Error('Engine pin mismatch');
const h=mountGame(surface,data,undefined,{autoStep:false});h.game.pause();const {view}=h,engine=h.game.engine;
for(const kit of createPresentationDomain({output:{referenceAspect:16/9,frameMode:'contain',maximumPixelRatio:1}}))engine.installKit(kit);
engine.n.presentation.configure({nativeSceneHost:'loose-change-till-run/pass06'});
const output=engine.n.presentationOutput;
function resize(){const d=output.setSurface({cssWidth:root.clientWidth,cssHeight:root.clientHeight,pixelRatio:devicePixelRatio});surface.style.width=d.frame.viewport.width+'px';surface.style.height=d.frame.viewport.height+'px';}
new ResizeObserver(resize).observe(root);resize();
const canvas=surface.querySelector('canvas');surface.replaceChildren(canvas);
canvas.tabIndex=0;canvas.setAttribute('aria-label','Loose Change. J or click launch, WASD or mouse steer, Space drift, Q/E switch roads at marked junctions, Shift boost, J throw, K catch, M mute. N new seed.');
const byId=new Map(view.objects.map(x=>[x.userData.id,x])),assets=new Map(data.packet.assembly.nodes.map(n=>[n.name,byId.get(n.id)]));
const world=view.effects.parent,cam=view.camera;
world.background.set('#262d57');world.fog.color.copy(world.background);world.fog.near=85;world.fog.far=240;
const horizon=installTrackHorizon(T,world,cam,!(qa&&opts.get('sky')==='baseline'));
const keyLight=world.children.find(o=>o.isDirectionalLight),fill=world.children.find(o=>o.isHemisphereLight);
if(keyLight){keyLight.position.set(-9,26,11);keyLight.intensity=2.35;keyLight.castShadow=false;}
if(fill){fill.intensity=2.15;fill.color.set('#dcdeff');fill.groundColor.set('#ad7194');}
for(const [name,o] of assets){o.castShadow=false;if(['Neon crown','Crest light','Satellite cap','Landing marker','Launch lip marker'].includes(name)){o.material.emissive.copy(o.material.color);o.material.emissiveIntensity=.48;}}
let courseRoot=new T.Group();view.effects.add(courseRoot);
let mesh=buildDistrictView(courseRoot,graph,assets,{showExitStencils:scoreMode&&!(qa&&opts.get('exits')==='baseline')}),network=null;
const remoteObjects=new Map();
const Input={kind:'resource',name:'loose-change.tillrun.input'},Snap={kind:'resource',name:'loose-change.tillrun.commit'};
let state=initial(),fault=false,score=initialScore();
const result=document.createElement('output'); result.hidden=true; result.id='score-result'; result.setAttribute('aria-live','polite');result.setAttribute('aria-label','Score attack result');
root.append(result);
if(scoreMode)document.title='Loose Change • Five-Minute Score Attack';

const lock=x=>{for(const v of Object.values(x))if(v&&typeof v==='object')lock(v);return Object.freeze(x);};
engine.installKit({id:'loose-change.world/6',resources:{Input,Snap},components:{},events:{},materials:[],shaders:[],sequences:[],subscriptions:[],
 initWorld({world}){world.setResource(Input,{});world.setResource(Snap,lock(structuredClone(state)));},
 systems:[{phase:'simulate',name:'till-run',system(w,t){const input=w.getResource(Input);if(Math.abs(t.delta-DT)>1e-9)throw Error('fixed tick');if(network){network.local(input);state=network.state()??state;}else {state=step(graph,state,input);if(scoreMode)score=updateScore(score,state);}w.setResource(Snap,lock(structuredClone(state)));}}]});
engine.registerTickCheckpoint({id:'till-run',capture:()=>structuredClone({state,score}),restore:s=>{({state,score}=s);}});
if(qa)engine.scheduler.addSystem('cleanup',()=>{if(fault){fault=false;throw Error('Pass06 injected late tick');}});
const keys=new Set(), reduced=matchMedia('(prefers-reduced-motion: reduce)');
let pointer=0,mouse=false,mouseDrift=false,actions={},audio,dest,muted=false,suspended=false,accent=-1,lastTick=0,fx=[],history=[],log=[],origin=0,started=false;
const controls=new Set(['KeyA','KeyD','KeyW','KeyS','KeyJ','KeyK','KeyM','KeyN','KeyQ','KeyE','ShiftLeft','ShiftRight','Space','ArrowLeft','ArrowRight','ArrowUp','ArrowDown']);
function wake(){if(!audio){audio=new AudioContext();dest=audio.createMediaStreamDestination();}if(audio.state==='suspended')audio.resume().catch(()=>{});}
addEventListener('keydown',e=>{if(!controls.has(e.code))return;e.preventDefault();keys.add(e.code);if(e.repeat)return;wake();
 if(e.code==='KeyJ'){if(state.phase==='ready')actions.launch=true;else actions.throw=true;}
 if(e.code==='KeyK')actions.catch=true;
 if(e.code.startsWith('Shift'))actions.boost=true;
 if(e.code==='KeyM')muted=!muted;
 if(e.code==='KeyN'&&!network){const u=new URL(location.href);u.searchParams.delete('seed');location.replace(u.href);}
});
addEventListener('keyup',e=>keys.delete(e.code));
function clear(){keys.clear();actions={};mouse=mouseDrift=false;pointer=0;}
addEventListener('blur',()=>{clear();suspended=true;});addEventListener('focus',()=>suspended=false);
document.addEventListener('visibilitychange',()=>{clear();suspended=document.hidden;});
surface.addEventListener('pointermove',e=>{const b=canvas.getBoundingClientRect(),p=(e.clientX-b.left)/b.width*2-1;if(Math.abs(p-pointer)>.013){pointer=Math.abs(p)<.035?0:p;mouse=true;}});
surface.addEventListener('pointerdown',e=>{wake();if(e.button===0&&state.phase==='ready'){actions.launch=true;pointer=0;mouse=false;}if(e.button===2)mouseDrift=true;});
surface.addEventListener('pointerup',e=>{if(e.button===2)mouseDrift=false;});surface.addEventListener('pointercancel',clear);surface.addEventListener('pointerleave',()=>{pointer=0;mouse=false;});surface.addEventListener('contextmenu',e=>e.preventDefault());
const grade=installFringe(view,T,()=>!reduced.matches&&state.tick<accent);
const ray=new T.Vector3(0,1,0);
function pos(s,u=0,path='main',height=0){const v=position(graph.sample(s,path),u,height);v.z+=origin;return v;}
const trail=new T.BufferGeometry(),vert=new Float32Array(75*6),inds=[];
for(let i=0;i<74;i++)inds.push(i*2,i*2+1,i*2+2,i*2+1,i*2+3,i*2+2);
trail.setAttribute('position',new T.BufferAttribute(vert,3));trail.setIndex(inds);trail.setDrawRange(0,0);
const ribbon=new T.Mesh(trail,new T.MeshBasicMaterial({color:0x79ffe5,transparent:true,opacity:.64,depthWrite:false,side:T.DoubleSide}));ribbon.frustumCulled=false;view.effects.add(ribbon);
function effect(e){
 const profile={launch:[169,1.42],drift:[405+e.combo*92,1.21],spend:[142,2.54],throw:[453,1.15],deflect:[705,.68],catch:[617,1.29],recover:[507,1.4],scrape:[217,.51],takeoff:[260,1.53],land:[125,.54],fall:[134,.46],seam:[240,1.15]}[e.kind];
 if(profile&&audio&&audio.state==='running'&&!muted){
   const now=audio.currentTime,o=audio.createOscillator(),v=audio.createGain();o.type=e.kind==='scrape'?'triangle':'sine';
   o.frequency.setValueAtTime(profile[0],now);o.frequency.exponentialRampToValueAtTime(profile[0]*profile[1],now+.13);
   v.gain.setValueAtTime(.001,now);v.gain.exponentialRampToValueAtTime(['spend','catch','land'].includes(e.kind)?.15:.087,now+.011);v.gain.exponentialRampToValueAtTime(.001,now+.21);
   o.connect(v);v.connect(audio.destination);v.connect(dest);o.start();o.stop(now+.23);
 }
 if(!reduced.matches&&(e.kind==='land'||e.kind==='scrape'&&e.hit>1))accent=e.tick+4;
 if(!reduced.matches&&['spend','catch','land','scrape','deflect'].includes(e.kind)&&fx.length<16){
  const item=assets.get('Satellite cap').clone();
  item.material=new T.MeshBasicMaterial({color:e.kind==='scrape'?0xffbc66:0x8affe8,transparent:true,depthWrite:false,opacity:.76,wireframe:true});
  view.effects.add(item);fx.push({item,tick:e.tick,s:e.s,u:e.u,path:state.branch});
 }
}
let look=new T.Vector3();
function remoteView(riders){
 for(const p of riders){
  if(!remoteObjects.has(p.id)){
   const body=assets.get('Carrier').clone(),top=assets.get('Carrier inset').clone(),sat=assets.get('Satellite').clone();
   for(const [obj,color] of [[body,0xd46d88],[top,0xc34777],[sat,0x8cdbff]]){
    obj.material=obj.material.clone();obj.material.color.set(color);obj.material.emissive.set(color);obj.material.emissiveIntensity=.34;
    view.effects.add(obj);
   }
   remoteObjects.set(p.id,{body,top,sat});
  }
  const {body,top,sat}=remoteObjects.get(p.id),q=graph.sample(p.s,p.branch),v=pos(p.s,p.u,p.branch,.16);
  if(p.phase==='air'||p.phase==='fall')v.y=p.y+.16;
  const visible=!['cooldown','ready'].includes(p.phase)&&Math.abs(state.s-p.s)<170&&Math.hypot(p.s-state.s,p.u-state.u)>.35;
  for(const [o,bump] of [[body,0],[top,.02]]){
   o.visible=visible;o.position.copy(v).addScaledVector(ray,bump);
   o.rotation.set(Math.atan(q.dy)*.65,-Math.atan(q.dx),q.bank-p.du*.04);
  }
  const sd=p.sat; sat.visible=visible;
  sat.position.copy(sd.mode==='docked'?v.clone().add(new T.Vector3(0,.2,0)):sd.mode==='missed'?pos(sd.recoverAt,0,sd.branch,.23):pos(sd.s,sd.u,sd.branch,.27));
  sat.rotation.y=p.tick*.28;
 }
 const ids=new Set(riders.map(p=>p.id));for(const [id,o] of remoteObjects)if(!ids.has(id))for(const item of Object.values(o))item.visible=false;
}
function display(s){
 const active=s.phase==='racing'||s.phase==='air',show=active||(s.phase==='ready'&&!s.hasLaunched)||s.phase==='fall';
 const remote=network?.remotes()??[],needed=[...remote.filter(p=>Math.abs(s.s-p.s)<180).map(p=>p.s)];
 for(const p of [s,...remote])if(['thrown','returning'].includes(p.sat.mode)&&Math.abs(s.s-p.sat.s)<180)needed.push(p.sat.s);
 const old=origin;origin=mesh.update(s.s,needed);
 if(origin!==old){cam.position.z+=origin-old;look.z+=origin-old;history.length=0;}
 remoteView(remote);
 const q=graph.sample(s.s,s.branch),p=pos(s.s,s.u,s.branch,.16);
 if(s.phase==='air'||s.phase==='fall')p.y=s.y+.16;
 const yaw=-Math.atan(q.dx),roll=q.bank-s.du*.042;
 const still=!reduced.matches&&s.tick<accent&&display.last&&origin===old;
 const shown=still?display.last:p;if(!still)display.last=p.clone();
 for(const [name,y] of [['Carrier',0],['Carrier inset',.02]]){
   const o=assets.get(name);o.visible=show;o.position.copy(shown).addScaledVector(ray,y);o.rotation.set(Math.atan(q.dy)*.65,yaw,roll);
 }
 const inset=assets.get('Carrier inset');inset.material.emissive.set(s.boost>0?0x41e8bd:s.reserve>=.30?0x0f6259:0x000000);inset.material.emissiveIntensity=s.boost>0?1.12:.67;
 for(const sign of [-1,1]){
   const o=assets.get('Cradle jaw '+sign);o.visible=show;
   const dx=sign*(s.catchOpen?.29:.21);o.position.copy(shown).add(new T.Vector3(dx,.13,-.08).applyAxisAngle(ray,yaw));o.rotation.set(0,yaw+sign*(s.catchOpen?.40:0),roll);
 }
 const sd=s.sat,sp=sd.mode==='docked'?shown.clone().add(new T.Vector3(0,.20,-.065).applyAxisAngle(ray,yaw)):sd.mode==='missed'?pos(sd.recoverAt,0,sd.branch,.21):pos(sd.s,sd.u,sd.branch,.27+.10*Math.sin(s.tick*.21));
 for(const [nm,dh] of [['Satellite',0],['Satellite cap',.018]]){const o=assets.get(nm);o.visible=sd.mode!=='docked'||show;o.position.copy(sp).addScaledVector(ray,dh);o.rotation.y=s.tick*(sd.mode==='docked'?.03:.36);}
 if(active){history.push(p.clone().add(new T.Vector3(0,-.035,0)));if(history.length>42)history.shift();}else history.length=0;
 const n=Math.min(history.length,reduced.matches?12:s.boost>0?40:s.hold>.07?23:0);
 for(let j=0;j<n;j++){const v=history[history.length-n+j],f=(.028+j*.006)*(s.boost>0?1.35:1),i=j*6;vert.set([v.x-f,v.y,v.z,v.x+f,v.y,v.z],i);}
 trail.attributes.position.needsUpdate=true;trail.setDrawRange(0,Math.max(0,n-1)*6);ribbon.material.color.set(s.boost>0?'#59fbe4':'#f8a765');
 for(let i=fx.length-1;i>=0;i--){const e=fx[i],t=(s.tick-e.tick)*DT;if(t>.40){view.effects.remove(e.item);e.item.material.dispose();fx.splice(i,1);continue;}e.item.position.copy(pos(e.s,e.u,e.path,.17+t*.31));e.item.scale.setScalar(1+t*9);e.item.material.opacity=.75*(1-t/.4);}
 const d=active?7.15:7.6,historyRoute=graph.link(s.branch),back=Math.max(0,s.s-d);
 const previous=graph.link(s.previousRoad??'');
 const behind=pos(back,s.u*.28,historyRoute&&back<historyRoute.a?historyRoute.from:!historyRoute&&previous&&back<previous.b?previous.id:s.branch,3.45);
 if(s.s<d)behind.z+=d-s.s;
 // Aim forward while keeping the disc out of the crop on crests and banked corners.
 const ahead=pos(s.s+12+s.v*.10,s.u*.13,s.branch,.12);
 if(s.phase==='fall'||s.phase==='cooldown')behind.y=Math.max(behind.y,q.y+2);
 if(!started){cam.position.copy(behind);look.copy(ahead);cam.fov=54;started=true;}
 else{cam.position.lerp(behind,.29);look.lerp(ahead,.25);}
 const fov=54+(reduced.matches?0:s.boost>0?5:0);if(Math.abs(fov-cam.fov)>.035){cam.fov+=(fov-cam.fov)*.12;cam.updateProjectionMatrix();}
 cam.up.set(0,1,0);cam.lookAt(look);cam.updateMatrixWorld(true);
 horizon.update(origin,graph.fingerprint);
 if(show){const k=p.clone().project(cam);if(k.y<-.68)cam.rotateX(Math.max(-.23,(k.y+.68)*.33));if(Math.abs(k.x)>.63)cam.rotateY(-Math.sign(k.x)*Math.min(.35,(Math.abs(k.x)-.63)*.5));}
}
function tick(draw=true){
 const down=(...x)=>x.some(y=>keys.has(y)),k=Number(down('KeyD','ArrowRight'))-Number(down('KeyA','ArrowLeft'));
 engine.world.setResource(Input,{...actions,steer:k||(mouse?pointer:0),drive:down('KeyW','ArrowUp'),brake:down('KeyS','ArrowDown'),drift:down('Space')||mouseDrift,route:Number(down('KeyE'))-Number(down('KeyQ'))});
 engine.tick(DT);actions={};
 if(scoreMode&&score.locked&&result.hidden){result.textContent=`5:00 · SCORE LOCKED · ${score.points.toLocaleString()} POINTS · KEEP RIDING`;result.hidden=false;}const s=engine.world.getResource(Snap);
 if(!network&&s.tick>lastTick){for(const e of s.events){effect(e);log.push(e);if(log.length>768)log.shift();}lastTick=s.tick;}
 if(draw)display(s);
}
if(online){
 const roomUI=document.querySelector('#room');roomUI.hidden=false;
 network=gameRoom(roomUI,{map(g){
   graph=g;state=initial();origin=0;started=false;history=[];view.effects.remove(courseRoot);courseRoot.traverse(o=>o.geometry?.dispose());
   courseRoot=new T.Group();view.effects.add(courseRoot);mesh=buildDistrictView(courseRoot,g,assets);display(state);
 },seat(){},effect},{test:qa,seed:qa?opts.get('seed'):null,latency:Number(opts.get('delay')),transport:opts.get('transport')==='ws-local'?'ws-local':'peerjs'});
}
display(state);
if(qa)window.__lc6={advance:n=>{for(let i=0;i<n;i++)tick(i===n-1);return structuredClone(state);},state:()=>structuredClone(state),score:()=>structuredClone(score),get world(){return graph;},room:()=>network?.info(),netStats:()=>network?.stats(),drop:()=>network?.testDrop(),log:()=>network?.info().events??log.slice(),owner:()=>engine.n.ownerOf('n:presentation'),audio:()=>dest?.stream,pin:ENGINE_PIN,horizon:HORIZON_ID,frames:()=>grade.frames,resident:()=>mesh.max(),fail:()=>{fault=true;}};
else{let last=performance.now(),lag=0;requestAnimationFrame(function raf(now){if(suspended&&!network)lag=0;else{lag+=Math.min(.12,(now-last)/1000);while(lag>=DT){tick();lag-=DT;}}last=now;requestAnimationFrame(raf);});}
document.documentElement.dataset.ready='yes';
