import assert from 'node:assert/strict';
import {step,fresh,course} from './model.mjs';
const f=fresh();assert.equal(step(f),f);assert.equal(f.nearest.gates.length,0);assert.equal(f.outer.gates[0].i,0);
let low=f;
while(low.phase!=='lost')low=step(low,{start:true});
assert.equal(low.crash,0);
let nearOnly=f;
while(!['won','lost'].includes(nearOnly.phase)){
 const g=nearOnly.nearest.gates.find(g=>g.i===nearOnly.gate),d=g?g.y-nearOnly.y:0;
 nearOnly=step(nearOnly,{start:true,alt:d>5?1:d< -5?-1:0});
}
assert.equal(nearOnly.phase,'lost');
assert.equal(nearOnly.crash,1);

let s=f, prior=0, commands=[];
while(!['won','lost'].includes(s.phase)){
 const target=course.gates[s.gate]?.y??89, err=target-s.y;
 const alt=err>5?1:err< -5?-1:0;
 if(alt!==prior){commands.push([s.tick,alt]);prior=alt;}
 s=step(s,{start:true,alt});
 assert(s.tick-s.nearest.tick<2&&s.tick-s.outer.tick<18);
}
assert.equal(s.phase,'won');assert.equal(s.gate,3);
console.log({finishTick:s.tick,commands,checks:'real three-gap collision, different sample cadence, restart seed'});
