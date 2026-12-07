import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {createSceneRuntime} from './engine/kits/simulation/configured-scene-runtime-kit/runtime.js';
const s=JSON.parse(readFileSync('build/scene.json')),id=JSON.parse(readFileSync('review/scene-ids.json'));
const geometry=Object.fromEntries(s.packet.assembly.nodes.map(o=>[o.id,{position:o.transform.translation,collisionPosition:o.transform.translation,halfExtents:o.transform.scale.map(x=>Math.max(.1,x/2)),radius:Math.max(o.transform.scale[0],o.transform.scale[2])/2}]));
const sample=(q,ceil)=>{
 const hits=Object.keys(s.bindings).filter(k=>s.bindings[k].collider).map(k=>[k,geometry[k]]).filter(([,g])=>{
  return g.position[1]+g.halfExtents[1]<=ceil&&[0,2].every(a=>Math.abs(q[a]-g.position[a])<=g.halfExtents[a]);
 }).sort(([,a],[,b])=>b.position[1]+b.halfExtents[1]-a.position[1]-a.halfExtents[1]);
 return hits.length?{groundHeight:hits[0][1].position[1]+hits[0][1].halfExtents[1],normal:{x:0,y:1,z:0},surface:{fallZone:false,traction:.8,colliderId:hits[0][0]}}:{groundHeight:-1000,normal:{x:0,y:1,z:0},surface:{fallZone:true}};
};
const sync=positions=>{for(const [k,pos] of Object.entries(positions))geometry[k].position=pos;};
const g=createSceneRuntime(s,geometry,sample,sync);
g.step(.05,{});assert(g.state.elapsed>0&&g.state.score===0);
g.pause();const t=g.state.elapsed;for(let i=0;i<40;i++)g.step(.05,{});assert.equal(g.state.elapsed,t);g.pause();
assert.equal(g.state.status,'playing');
const near=g.getSnapshot();near.state.elapsed=299.95;near.state.secondsLeft=1;g.loadSnapshot(near);
for(let i=0;i<6020&&g.state.status==='playing';i++)g.step(.05,{});
assert.equal(g.state.status,'lost');assert(g.state.elapsed>=300&&g.state.elapsed<300.06);assert.equal(g.state.secondsLeft,0);
const ult=g.state.elapsed;g.step(.05,{x:1});assert.equal(g.state.elapsed,ult);
g.reset();assert.equal(g.state.score,0);assert.equal(g.state.elapsed,0);assert.equal(g.state.secondsLeft,300);
writeFileSync('review/seeded-expiry.json',JSON.stringify({sameEngine:true,geometrySource:'actual scene assembly with analytic AABB support; browser separately uses real render raycasts',seededNearBoundary:true,activeCap:300,expiryElapsed:ult,explicitPauseFreezes:true,terminalInputStable:true,restart:true}));
console.log('Configured Engine time horizon, pause, terminal state and clean restart passed.');
