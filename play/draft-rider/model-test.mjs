import assert from 'node:assert/strict';
import {initial,step} from './model.mjs';
function race(policy){let s=initial();while(s.phase==='ready'||s.phase==='running')s=step(s,policy(s));return s;}
const solved=race(s=>s.x>=84?{move:s.lane===1?1:0,sprint:true}:s.x>=40&&s.x<59?{move:s.lane===1?1:0}:{move:s.lane===2?-1:0});
assert.equal(solved.phase,'won');
assert.equal(race(s=>({move:s.tick===0?1:0,sprint:true})).phase,'lost');
assert.equal(race(()=>({})).phase,'lost');
let s=initial();while(s.x<43)s=step(s);assert.ok(s.hit);assert.ok(s.energy>=0);
console.log('Draft and detour win; constant solo sprint and missing the detour lose.');
