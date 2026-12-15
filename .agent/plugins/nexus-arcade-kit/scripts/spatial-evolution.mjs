import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';

const hash=b=>createHash('sha256').update(b).digest('hex');
const name=v=>typeof v==='string'&&v.trim().length>0;
const number=Number.isFinite;
const ids=['conversion','depth','consolidation'];
const signature=Buffer.from('89504e470d0a1a0a','hex');
export function validateSpatial(s){
 const p=s.spatial;
 assert(p&&['2d','3d','new'].includes(p.source),'Inventory the original dimensionality before work');
 assert.equal(p.source==='new',s.baselineSha256===null,'Match origin to baseline');
 for(const k of ['unit','scaleReference','dimension','spatialDecision','tradeoff','input','state','stateKey','benefit','controlRun','spatialRun'])assert(name(p[k]),'Specify spatial '+k);
 assert(['x','y','z'].includes(p.dimension),'Specify a physical world axis');
 assert(['higher','lower'].includes(p.direction),'Compare the benefit in its intended direction');
 assert(p.controlRun!==p.spatialRun,'Supply a matched comparison');
 assert(number(p.minTravel)&&p.minTravel>0,'Measure travel on the new axis');
 assert(number(p.minimumGain)&&p.minimumGain>0);
 for(const k of ['objective','status','control','recovery'])assert(name(p.anchors?.[k]),'Declare '+k+' fixture');
 assert(new Set(Object.values(p.anchors)).size>=3,'Use distinct world objects');
 return p;
}
function located(p){
 return p&&['x','y','z','u','v','w','h'].every(k=>number(p[k]))&&p.w>0&&p.h>0&&
  p.u>=p.w/2&&p.v>=p.h/2&&p.u+p.w/2<=1&&p.v+p.h/2<=1;
}
function moved(a,b){
 if(!located(a)||!located(b)||!['x','y','z'].every(k=>a[k]===b[k]))return false;
 return Math.hypot(a.u-b.u,a.v-b.v)>.003;
}
const hit=(r,action)=>r?.actions?.some(a=>a.key===action);
export function stages({scope,hash:build,report,trace,current,before,read,baseline=false}){
 const p=validateSpatial(scope),issues=Object.fromEntries(ids.map(k=>[k,[]]));
 const check=(k,ok,msg)=>{if(!ok)issues[k].push(msg)};
 const finish=(vr,measurements={})=>{
  let eligible=true;
  const results=ids.map(stage=>{
   const failures=issues[stage],verdict=eligible?(failures.length?'ITERATE':'PASS'):'PENDING';
   if(failures.length)eligible=false;
   return {stage,verdict,failures};
  });
  return {source:p.source,decision:p.spatialDecision,tradeoff:p.tradeoff,unit:p.unit,results,measurements,vr,verdict:eligible?'PASS':'ITERATE'};
 };
 if(baseline||!report.spatial){
  issues.conversion.push(p.source==='2d'?'Convert the flat gameplay and interface to a world-space scene':'Record the current scene and gameplay depth');
  return finish({status:'PENDING'});
 }
 const proof=JSON.parse(read(report.spatial));
 for(const key of ['playState','pauseState','titleState'])assert(name(proof[key]),'Declare '+key);
 assert(new Set([proof.playState,proof.pauseState,proof.titleState]).size===3);
 assert.match(proof.hostControls,/^[0-9a-f]{64}$/);
 assert(Array.isArray(proof.errors)&&Array.isArray(proof.cabinet)&&Array.isArray(proof.lifecycle));
 assert.equal(proof.bundle,build,'Spatial evidence belongs to another build');
 assert.equal(proof.player,trace.player,'Different player');assert.equal(proof.reviewer,trace.reviewer,'Different reviewer');
 const views=new Map(proof.layouts.map(v=>[v.label,v]));
 assert.equal(views.size,proof.layouts.length,'Duplicate view');
 const captures=new Map(),images=new Set();
 for(const c of proof.captures){
  const b=read(c.file);assert(b.length>256&&b.subarray(0,8).equals(signature)&&hash(b)===c.sha256,'Spatial capture mismatch');
  assert(views.has(c.label));assert(!captures.has(c.label));captures.set(c.label,c.sha256);images.add(c.sha256);
 }
 const [a,b]=proof.camera.map(k=>views.get(k));
 const cameras=a&&b&&a.mode===proof.playState&&b.mode===proof.playState&&captures.get(a.label)!==captures.get(b.label)&&a.view!==b.view&&number(a.view)&&number(b.view)&&captures.has(a.label)&&captures.has(b.label)&&images.size>=2;
 check('conversion',cameras,'Compare two camera poses on the reviewed 3D build');
 const plays=proof.layouts.filter(v=>v.mode===proof.playState&&!v.settings);
 check('conversion',plays.length>=2&&plays.every(v=>v.triangles>0&&v.depthBits>0&&v.depthTest===true),'Use a depth-tested 3D scene');
 const fixtures=[p.anchors.objective,p.anchors.status,p.anchors.control];
 check('conversion',cameras&&fixtures.every(k=>moved(a.anchors[k],b.anchors[k])),'World fixtures must reproject with the camera');
 const alt=current.runs[p.spatialRun],ground=current.runs[p.controlRun];
 const axis=alt?[alt.start,...alt.events,...alt.actions.map(a=>a.after),alt.crest,alt.end].filter(Boolean).map(e=>e[p.dimension]).filter(number):[];
 const travel=axis.length?Math.max(...axis)-Math.min(...axis):0;
 check('conversion',travel>=p.minTravel&&hit(alt,p.input)&&alt.end[p.state]>alt.start[p.state],'Exercise a consequential third-axis action');
 const gain=alt&&ground&&[alt,ground].every(r=>number(r.end[p.benefit]))?(alt.end[p.benefit]-ground.end[p.benefit])*(p.direction==='higher'?1:-1):null;
 const matched=alt&&ground&&alt.start.pattern===ground.start.pattern&&alt.strategy!==ground.strategy&&
   scope.strategies.some(s=>s.id===alt.strategy)&&scope.strategies.some(s=>s.id===ground.strategy)&&!hit(ground,p.input)&&scope.outcomes.success.includes(ground.end.state)&&scope.outcomes.success.includes(alt.end.state)&&
   [alt,ground].every(r=>r.end[scope.progressKey]>r.start[scope.progressKey]);
 check('depth',matched&&number(gain)&&gain>=p.minimumGain,'Compare two viable routes through the same challenge');
 check('depth',current.metrics.viable>=scope.strategies.length&&current.metrics.consecutiveRuns>=2,'Replay every strategy against one objective');
 if(before&&p.source==='2d'){
  const old=before.runs[p.spatialRun];
  check('depth',old&&old.start.pattern===alt?.start.pattern&&(old.end[p.state]??0)<alt?.end[p.state],'Demonstrate the new interaction against the prior release');
 }
 const samples=proof.layouts;
 check('consolidation',samples.some(v=>!v.cabinet&&!v.settings&&v.mode===proof.titleState&&v.targets.some(k=>located(v.anchors[k]))),'Provide interactive in-world start controls');
 check('consolidation',!proof.errors.length&&samples.every(v=>v.graphicsError===0),'Fix graphics and runtime errors');
 check('consolidation',samples.every(v=>Array.isArray(v.visible)&&!v.visible.length),'Move visible screen overlays into the scene');
 check('consolidation',plays.length>0&&plays.every(v=>fixtures.every(k=>located(v.anchors[k]))&&v.targets.includes(p.anchors.control)),'Keep interactive fixtures in the playable field of view');
 check('consolidation',samples.some(v=>v.mode===proof.pauseState&&located(v.anchors[p.anchors.recovery])&&v.targets.includes(p.anchors.recovery)),'Provide an in-world recovery action');
 check('consolidation',plays.some(v=>v.viewport[0]<=900&&captures.has(v.label)&&!v.cabinet&&v[p.stateKey]===true)&&plays.some(v=>v.viewport[0]>=960&&!v.cabinet),'Verify a compact touch viewport and a full-size view');
 check('consolidation',samples.every(v=>v.targets.every(k=>located(v.anchors[k]))),'All declared hit targets must fit on their world fixtures');
 check('consolidation',samples.some(v=>v.settings&&v.targets.length&&captures.has(v.label)),'Inspect the spatial settings panel');
 const pad=plays.find(v=>v.cabinet&&v[p.stateKey]===true&&captures.has(v.label));
 check('consolidation',pad&&proof.cabinet.join('/')===[proof.playState,proof.pauseState,proof.playState].join('/'),'Test cabinet action, pause and resume');
 check('consolidation',proof.lifecycle.join('/')===[proof.playState,proof.pauseState,proof.playState,proof.titleState,proof.playState].join('/'),'Play, pause, restart, exit and re-enter');
 check('consolidation',proof.saved&&typeof proof.saved.reducedMotion==='boolean'&&typeof proof.saved.muted==='boolean','Read device comfort settings back from the save');
 const pending=[];
 if(proof.hostOverlay!==false)pending.push('Host overlay review');
 const headset=proof.hardware;
 if(!headset)pending.push('Physical headset playtest');
 else{
  assert.equal(headset.bundle,build);assert(name(headset.model)&&name(headset.reviewer)&&headset.reviewer!==scope.worker);
  const capture=read(headset.capture);assert(capture.length>256&&hash(capture)===headset.sha256&&!images.has(headset.sha256));
  assert.equal(headset.kind,'physical');assert(name(headset.controller)&&name(headset.runtime));
  assert.match(headset.hostCommit,/^[a-f0-9]{40}$/);
  for(const k of ['seated','standing','reach','contrast','occlusion','comfort','input','recovery','performance']){
   const test=headset[k];if(test?.passed!==true||!name(test.observation))pending.push(k);
  }
  if(!(number(headset.targetHz)&&headset.targetHz>0&&number(headset.p95FrameMs)&&headset.p95FrameMs>0&&headset.p95FrameMs<=1000/headset.targetHz))pending.push('Headset frame budget');
 }
 return finish({status:pending.length||ids.some(k=>issues[k].length)?'PENDING':'PASS',pending,hostOverlay:proof.hostOverlay,device:headset?.model??null,hostCommit:headset?.hostCommit??null},
   {travel,gain,cameraViews:proof.camera.length,layouts:samples.length,visibleOverlayCount:samples.reduce((n,v)=>n+v.visible.length,0)});
}
export function requireVR(review){
 assert.equal(review.spatial?.verdict,'PASS','Three evolution stages required');
 assert.equal(review.spatial.vr.status,'PASS','Physical headset and host overlay clearance required');
}
