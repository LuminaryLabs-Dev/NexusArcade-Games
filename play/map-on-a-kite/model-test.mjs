import assert from 'node:assert/strict';
import {fresh,step} from './model.mjs';
function ride(phases){
 let s=fresh();
 for(const [end,target] of phases)
  while(s.runner<end&&['ready','flying'].includes(s.phase)){
   const reel=Math.abs(s.len-target)>.8?Math.sign(target-s.len):0;
   s=step(s,{run:1,reel});
   assert(Math.hypot(s.x-s.runner,s.y-215)<=s.len+1e-8);
  }
 return s;
}
const f=fresh();
assert.equal(step(f),f);
assert.equal(ride([[157,105],[355,157],[630,126],[788,33]]).phase,'won');
assert.equal(ride([[157,105],[355,157],[515,126],[788,33]]).record,3);
assert.equal(ride([[810,24]]).reason,'roof');
console.log('Map on a Kite: three rings and landing, premature reel misses third ring, short line crashes, and tether stays within its limit.');
