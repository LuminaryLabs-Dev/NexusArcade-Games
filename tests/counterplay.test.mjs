import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {validateOfflineSession} from '../scripts/offline-session.mjs';
import * as solo from '../games/knockout-circuit/counterplay/build/simulation.mjs';
import * as published from '../games/knockout-circuit/build/simulation.mjs';

test('Knockout Circuit has a complete local solo package and mirrored source',async()=>{
 const path=new URL('../games/knockout-circuit/counterplay/',import.meta.url);
 const meta=JSON.parse(await readFile(new URL('install/game.json',path)));
 const dir=fileURLToPath(new URL('build/',path));
 const {descriptor:d,scene}=await validateOfflineSession(meta,dir);
 assert.equal(d.id,'NXA-000006');
 assert.equal(d.version,'0.5.0');
 assert.equal(scene.entry,'index.html');
 assert.equal(scene.session,'session.mjs');
 assert.equal(scene.onlineDependencies.length,5);
 for(const name of ['game.nexus',...d.assets,...d.scenes]){
  assert.deepEqual(await readFile(new URL('source/'+name,path)),await readFile(new URL('build/'+name,path)));
 }
 await assert.rejects(validateOfflineSession({...meta,offlineSessionDigest:'0'.repeat(64)},dir),/inventory mismatch/);
});
test('Campaign rewards a timed block over holding forward and punch',()=>{
 function bout(i,guard,upgrades){
  let s=solo.createInitialKnockoutState({mode:'campaign',bossIndex:i,upgrades}),parries=0;
  for(let tick=0;tick<1800&&s.phase!=='ended';tick++){
   const [me,them]=s.fighters,d=them.x-me.x;
   const block=guard&&!me.braced&&(them.tell>0||them.windupTicks>0);
   const move=block?-1:!guard||d>118?1:d<96?-1:0;
   const host={move,punch:!block&&(!guard||d<=135)};
   s=solo.stepKnockoutState(solo.applyKnockoutInputs(s,{host}));
   if(s.events.some(e=>e.type==='counter'&&e.tick===s.tick))parries++;
  }
  assert.equal(s.phase,'ended');return {winner:s.winner,parries}
 }
 for(const kind of ['power','armor','drive']){
  const upgrades={power:0,armor:0,drive:0};
  for(let i=0;i<5;i++){
   const {winner,parries}=bout(i,true,upgrades);
   assert.equal(winner,0);assert.ok(parries>0);
   if(i===4)assert.equal(bout(i,false,upgrades).winner,1);
   if(upgrades[kind]<3)upgrades[kind]++;else upgrades[kind==='armor'?'drive':'armor']++
  }
 }
});
test('Preexisting network mode yields identical host and guest replays',()=>{
 for(const authoritative of [true,false]){
  let a=published.createInitialKnockoutState({authoritative}),b=solo.createInitialKnockoutState({authoritative});
  for(let t=0;t<1200;t++){
   const input={host:{move:t%90<70?1:-1,punch:t%4===0},local:{move:t%85<65?-1:1,punch:t%3===0}};
   a=published.stepKnockoutState(published.applyKnockoutInputs(a,input));
   b=solo.stepKnockoutState(solo.applyKnockoutInputs(b,input));
   assert.deepEqual(a,b)
  }
 }
});
