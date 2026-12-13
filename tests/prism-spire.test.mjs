import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {prism} from '../games/chroma-break/prism-spire/source/prism.mjs';
const cfg=JSON.parse(readFileSync(new URL('../games/chroma-break/prism-spire/source/prism.json',import.meta.url)));
const g=prism(cfg),{s,control,tick,group,predict}=g;
assert.equal(s.mode,'title');control('go');
assert.equal(predict(0,0).length,3);
control('go');tick(.8);assert.equal(s.tiles,3);assert.equal(s.score,300);
control('left');assert.equal(s.lane,11);
control('swap');const last=s.curr;control('swap');assert.equal(last,s.curr);
s.grid=Array.from({length:12},()=>[1]);s.grid[11]=[2,2];s.grid[0]=[2];
assert.equal(group(0,0).length,3);assert.equal(predict(11,2).length,4);
s.curr=2;control('go');tick(1);assert.equal(s.drops.length,1);
tick(2);assert.equal(s.caught,1);
s.power=12;control('purge');assert.ok(s.over);control('go');tick(1);assert.ok(!s.over);
control('restart');s.grid[0]=[1,2,3,2,1,3,1,2];control('go');tick(1);assert.equal(s.breaks,1);
control('pause');const before=s.t;tick(119);assert.equal(before,s.t);tick(2);assert.equal(s.mode,'run');tick(360);assert.equal(s.mode,'end');assert.equal(s.t,300);assert.ok(s.score<cfg.target);
control('go');assert.equal(s.t,0);assert.equal(s.tiles,0);
for(let k=0;k<2;k++){
 s.tiles=k?100:34;control('go');tick(1);assert.equal(s.mode,'rig');if(k)control('next');control('go')
}
assert.deepEqual(s.ranks,[1,1]);tick(299);assert.equal(s.mode,'end');
console.log('Opening, seam, swap, drop, purge, overflow, pause limit, lose, replay and both upgrades passed');
import {validateNativeBuild} from '../scripts/game-entry.mjs';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
const dir=new URL('../games/chroma-break/prism-spire/',import.meta.url);
const meta=JSON.parse(readFileSync(new URL('install/game.json',dir)));
const {scene}=await validateNativeBuild(meta,fileURLToPath(new URL('build/',dir)));
assert.equal(meta.id,'NXA-000004');
assert.equal(scene.world.id,'chroma-break');
assert.equal(scene.arcadeSession.format,'prism-spire/1');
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
