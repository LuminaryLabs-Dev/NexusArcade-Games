import assert from 'node:assert/strict';
import {fresh,preview,advance,height,maxBeats} from './model.mjs';
let s=fresh();
assert.equal(preview(s,1).toH,3);assert.equal(advance(s,1).beats,0);
for(const dir of [0,0,1,1])s=advance(s,dir);
assert.equal(s.at,2);
const p=s.phases[1],h=height(2,s.phases);
for(let i=0;i<3;i++){
 const old=s;s=advance(s);assert.equal(s.phases[1],p);assert.equal(height(2,s.phases),h);
 assert.notEqual(s.phases[0],old.phases[0]);assert.notEqual(s.phases[2],old.phases[2]);
}
s=advance(s,1);assert.equal(s.phases[1],p);
s=advance(s,1);assert.notEqual(s.phases[1],p);assert.equal(s.phase,'won');assert.equal(s.beats,9);
let idle=fresh();for(let i=0;i<maxBeats;i++)idle=advance(idle);
assert.equal(idle.phase,'lost');assert.equal(advance(idle),idle);assert.deepEqual(fresh().phases,[0,0,0]);
console.log('Nine-beat exit, occupied lift freezes, vacated lift resumes, blocked preview and timeout are verified.');
