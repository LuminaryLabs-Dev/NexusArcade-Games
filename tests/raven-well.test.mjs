import {pilgrimage} from '../games/blood-maiden/raven-well/source/pilgrimage.mjs';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const cfg=JSON.parse(readFileSync(new URL('../games/blood-maiden/raven-well/source/realm.json',import.meta.url)));
for(let role of [0,1,2]){
 const {s,key,tick,roles}=pilgrimage(cfg);
 key('act');for(let i=0;i<role;i++)key('next');key('act');
 assert.equal(s.role,role);key('act');assert.ok(s.charge>0);
 key('pause');tick(119);assert.equal(s.mode,'pause');tick(1);assert.equal(s.mode,'run');
 let dest=0,peak=0,hit=0;const goals=[...cfg.sites,cfg.home];
 for(let i=0;i<19000&&s.mode!=='result';i++){
  if(s.mode==='rites'){if(s.upgrades)key('next');key('act')}
  const p=goals[dest],x=p.x-s.p.x,z=p.z-s.p.z;
  if(Math.hypot(x,z)<1)dest=(dest+1)%4;
  tick(1/60,x,z);
  if(s.spirits.some(e=>Math.hypot(e.x-s.p.x,e.z-s.p.z)<1.55)&&!s.charge)key('act');
  for(const e of s.events.splice(0))if(e.kind==='hit')hit++;
  peak=Math.max(peak,s.carry.length);
 }
 console.log(roles[role],s.score,s.visits,s.ranks,peak,hit,s.t,s.wall);
 assert.equal(s.mode,'result');assert.equal(s.t,300);assert.ok(s.wall<=420);
 assert.equal(peak,3);assert.deepEqual(s.ranks,[1,1]);assert.ok(s.visits>=18);
 key('act');key('act');assert.equal(s.score,0);assert.equal(s.t,0)
}

import {validateNativeBuild} from '../scripts/game-entry.mjs';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
const dir=new URL('../games/blood-maiden/raven-well/',import.meta.url);
const meta=JSON.parse(readFileSync(new URL('install/game.json',dir)));
const {scene}=await validateNativeBuild(meta,fileURLToPath(new URL('build/',dir)));
assert.equal(meta.id,'NXA-000001');
assert.equal(scene.world.id,'blood-maiden');
assert.equal(scene.arcadeSession.format,'crimson-pilgrimage/1');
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
