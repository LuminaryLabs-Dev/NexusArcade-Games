import {forage} from '../games/bumble-beez/honey-waltz/source/forage.mjs';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const cfg=JSON.parse(readFileSync(new URL('../games/bumble-beez/honey-waltz/source/garden.json',import.meta.url)));
const fresh=()=>{const g=forage(cfg);g.control('go');return g};
{
 const {s,tick,control}=fresh();tick(4);control('pause');tick(75);control('next');control('go');tick(10);assert.equal(s.mode,'settings');
 control('go');assert.equal(s.audio,false);control('pause');control('pause');tick(4);control('pause');tick(36);
 assert.ok(Math.abs(s.t-9)<.01);assert.equal(s.rest,120);assert.equal(s.mode,'run');tick(450);assert.equal(s.t,300);assert.equal(s.wall,420);assert.equal(s.mode,'end');
 control('go');assert.equal(s.score,0);assert.equal(s.t,0);assert.equal(s.rest,0);
}
for(const strategy of ['singles','bouquets','mixed','idle']){
 const {s,tick,control,capacity}=fresh();
 for(let i=0;i<6200&&s.mode!=='end';i++){
  if(s.mode==='rig'){if(strategy==='bouquets'||strategy==='mixed'&&s.ranks[0])control('next');control('go')}
  if(strategy==='idle'){tick(.05);continue}
  let options=s.flowers.filter(f=>!f.rest);
  const dist=f=>Math.hypot(f.x-s.x,f.z-s.z);
  const cost=f=>dist(f)+(s.bag.includes(f.type)&&strategy!=='singles'?6:0);
  let f=options.sort((a,b)=>cost(a)-cost(b))[0];
  if(!f||s.bag.length>=(strategy==='singles'?1:strategy==='bouquets'?3:capacity()))f={x:0,z:0};
  if(!s.cool&&s.clouds.some(c=>dist(c)<2.6)&&dist(f)>4)control('go');
  tick(.05,f.x-s.x,f.z-s.z);
 }
 console.log(strategy,s.t,s.trips,s.sets,s.lost,s.score,s.ranks);
 assert.equal(s.mode,'end');
 if(strategy==='idle')assert.equal(s.score,0);
 if(strategy==='mixed'){assert(s.sets>0&&s.score>=cfg.target);assert.deepEqual(s.ranks,[1,1])}
 control('go');assert.equal(s.score,0);assert.equal(s.best>0,strategy!=='idle')
}

import {validateNativeBuild} from '../scripts/game-entry.mjs';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
const dir=new URL('../games/bumble-beez/honey-waltz/',import.meta.url);
const meta=JSON.parse(readFileSync(new URL('install/game.json',dir)));
const {scene}=await validateNativeBuild(meta,fileURLToPath(new URL('build/',dir)));
assert.equal(meta.id,'NXA-000003');
assert.equal(scene.world.id,'bumble-beez');
assert.equal(scene.arcadeSession.format,'honey-waltz/1');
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
