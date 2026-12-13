import {tide} from '../games/bubble-raft-assault/gale-run/source/tide.mjs';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const cfg=JSON.parse(readFileSync(new URL('../games/bubble-raft-assault/gale-run/source/tide.json',import.meta.url)));
for(const route of ['surface','high','mix','idle']){
 const {s,control,tick,lane,row}=tide(cfg);
 control('go');control('pause');tick(52);control('pause');tick(.01);control('pause');tick(67);assert.equal(s.mode,'pause');tick(1);assert.equal(s.mode,'run');
 let misses=0;
 for(let i=0;i<21000&&s.mode!=='end';i++){
  if(s.mode==='rig'){if(route==='high'||route==='mix'&&s.ranks[0])control('next');control('go')}
  const p=row(s.nr),air=route==='high'||route==='mix'&&s.nr%3!==0&&s.oxygen>0,eta=(p.z-s.dist)/s.speed;
  const error=lane(p,air?p.high:p.low)-s.x-s.v*.097;
  if(air&&eta<1.73&&eta>.66&&!s.held)control('go');
  if(eta<=.66&&s.held)control('up');
  tick(1/60,route==='idle'?0:Math.abs(error)<.18?0:Math.sign(error));
 }
 console.log(route,s.t,s.wall,s.score,s.air,s.low,s.hits,s.misses,s.ranks);
 assert.equal(s.mode,'end');assert.equal(s.t,300);assert.ok(Math.abs(s.wall-420)<.001);
 if(route==='surface')assert.ok(s.low>100&&s.air===0&&s.score>cfg.target);
 if(route==='high')assert.ok(s.air===2&&s.oxygen===0&&s.score<cfg.target);
 if(route==='mix')assert.ok(s.air>60&&s.low>30&&s.score>cfg.target);
 if(route==='idle')assert.ok(s.misses>40&&s.score<cfg.target);
 control('go');assert.equal(s.score,0);assert.equal(s.mode,'run')
}
import {validateNativeBuild} from '../scripts/game-entry.mjs';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
const dir=new URL('../games/bubble-raft-assault/gale-run/',import.meta.url);
const meta=JSON.parse(readFileSync(new URL('install/game.json',dir)));
const {scene}=await validateNativeBuild(meta,fileURLToPath(new URL('build/',dir)));
assert.equal(meta.id,'NXA-000002');
assert.equal(scene.world.id,'bubble-raft-assault');
assert.equal(scene.arcadeSession.format,'gale-run/1');
for(const [key,value] of Object.entries(cfg))assert.deepEqual(scene.arcadeSession[key],value);
for(const [name,h] of Object.entries(scene.arcadeSession.sourceHashes)){
 const data=readFileSync(new URL('source/'+name,dir));assert.equal(createHash('sha256').update(data).digest('hex'),h);
}
// Both hosts install from the game's standard build path. Keep the 2D entry intact.
for(const file of ['game.nexus','scene.json']){
 const fixture=readFileSync(new URL('build/'+file,dir));
 for(const target of ['source','build'])
  assert.deepEqual(readFileSync(new URL('../'+target+'/'+file,dir)),fixture);
}
