import a from 'node:assert/strict';
import {initial,step} from './model.mjs';
const run=(s,n,input)=>{while(n-->0)s=step(s,input);return s;};
const base=initial();a.ok(run(base,5,1).vx<run(base,5,-1).vx);
a.equal(run(base,150,0).last,'missed gate 1');a.equal(run(base,150,1).last,'stall');
let s=base,cleared=[];
for(const c of [0,0,1,1,0,-1,-1,0,0,1,1,0]){
 const old=s.next;s=run(s,5,c);if(s.next>old)cleared.push(s.next);
}
a.deepEqual(cleared,[1,2,3]);a.equal(s.phase,'won');a.equal(s.tick,60);
console.log('A controlled pitch route clears all three gates; idle misses and constant pull stalls.');

let center=base;for(const c of [0,1,1,0,0,0,-1,-1,1,1,1,-1,-1])center=run(center,5,c);
a.equal(center.phase,'won');a.equal(center.tick,65);
