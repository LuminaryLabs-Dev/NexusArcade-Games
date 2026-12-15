import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {stages,validateSpatial,requireVR} from './spatial-evolution.mjs';
const s=JSON.parse(readFileSync(new URL('../examples/switchyard/scope.json',import.meta.url)));
const sha=b=>createHash('sha256').update(b).digest('hex');
function fixture(){
 const scope=structuredClone(s),p=scope.spatial,build='b'.repeat(64),trace={reviewer:'reviewer',player:'a'.repeat(64)};
 const shot=i=>Buffer.concat([Buffer.from('89504e470d0a1a0a','hex'),Buffer.alloc(300,i)]);
 const files={device:shot(100)};
 const layouts=['front','side','small','pad','recover','home','options'].map((label,i)=>{
  const anchors=Object.fromEntries(Object.values(p.anchors).map(k=>[k,{x:10,y:6,z:2,u:i===1?.4:.5,v:.5,w:.1,h:.15}]));
  return {label,anchors,targets:Object.keys(anchors),mode:['go','go','go','go','stop','home','home'][i],view:i,viewport:[i===2?800:1200,600],visible:[],
    triangles:42,depthBits:24,depthTest:true,graphicsError:0,cabinet:i===3,settings:i===6,[p.stateKey]:true};
 });
 const captures=layouts.map(({label},i)=>({file:label,label,sha256:sha(files[label]=shot(i))}));
 const proof={...trace,layouts,captures,bundle:build,hostControls:'c'.repeat(64),camera:['front','side'],playState:'go',pauseState:'stop',titleState:'home',
  cabinet:['go','stop','go'],lifecycle:['go','stop','go','home','go'],saved:{muted:false,reducedMotion:true},errors:[],hostOverlay:'External bar'};
 const run=(i)=>({start:{pattern:'Dawn',delivered:0,z:0,bridgeDelivered:0},events:[{z:76}],actions:[{key:i?p.input:'b'}],end:{score:950+150*i,delivered:6,bridgeDelivered:i,state:'WAVE_CLEAR'},strategy:i?'bridge':'route'});
 const current={runs:{[p.controlRun]:run(0),[p.spatialRun]:run(1)},metrics:{viable:4,consecutiveRuns:2}},before={runs:{[p.spatialRun]:run(0)}};
 const review=()=>stages({scope,current,before,report:{spatial:'views'},hash:build,trace,read:k=>k==='views'?Buffer.from(JSON.stringify(proof)):files[k]});
 return {scope,current,proof,review,files};
}
test('require a scoped scale, input, spatial decision and comparison',()=>{
 for(const patch of [{source:'new'},{dimension:'score'},{stateKey:''},{minTravel:0},{controlRun:s.spatial.spatialRun},{tradeoff:null},{anchors:{}}])
  assert.throws(()=>validateSpatial({...s,spatial:{...s.spatial,...patch}}));
});
test('a flat simulation, camera-fixed sign or reused view cannot pass conversion',()=>{
 for(const breakIt of [
  f=>f.current.runs['bridge-0'].events[0].z=0,
  f=>f.proof.layouts[1].anchors.timetable.u=.5,
  f=>f.proof.layouts[1].depthTest=false,
  f=>f.proof.camera[1]='front']){
  const f=fixture();breakIt(f);assert.deepEqual(f.review().results.map(q=>q.verdict),['ITERATE','PENDING','PENDING']);
 }
});
test('reject stale build and altered captures',()=>{
 let f=fixture();f.proof.bundle='stale';assert.throws(f.review,/another build/);
 f=fixture();f.files.front[14]++;assert.throws(f.review,/capture mismatch/);
});
test('compare the same challenge, distinct strategies and measurable gain',()=>{
 for(const breakIt of [r=>r.end.score=950,r=>r.start.pattern='Noon',r=>r.strategy='route']){
  const f=fixture();breakIt(f.current.runs['bridge-0']);assert.equal(f.review().results[1].verdict,'ITERATE');
 }
});
test('consolidation stops on HUDs, edge clipping, missing recovery, cabinet errors or lost settings',()=>{
 for(const change of [p=>p.layouts[3].visible.push('HUD'),p=>p.layouts[2].anchors.timetable.u=1,p=>p.cabinet.pop(),
  p=>p.layouts[4].targets=[],p=>p.saved={},p=>p.errors.push('startup'),p=>p.layouts[5].targets=[]]){
  const f=fixture();change(f.proof);assert.equal(f.review().results[2].verdict,'ITERATE');
 }
});
test('cabinet emulation and hardware are separate gates',()=>{
 const f=fixture(),p=f.proof;assert.equal(f.review().verdict,'PASS');const check=()=>requireVR({spatial:f.review()});assert.throws(check);
 const modes='seated standing reach contrast occlusion comfort input recovery performance'.split(' ');
 p.hardware={kind:'physical',bundle:p.bundle,model:'test',controller:'test',runtime:'test',hostCommit:'d'.repeat(40),reviewer:'other',capture:'device',sha256:sha(f.files.device),targetHz:90,p95FrameMs:10,
  ...Object.fromEntries(modes.map(k=>[k,{passed:true,observation:'fixture '+k}]))};
 assert.throws(check);p.hostOverlay=false;check();
 p.hardware.p95FrameMs=13;assert.throws(check);
 p.hardware.p95FrameMs=10;p.hardware.reach.observation='';assert.throws(check);
});
