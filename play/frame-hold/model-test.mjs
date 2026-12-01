import assert from 'node:assert/strict';
import {advance,fresh,budget} from './model.mjs';
const q=[[fresh(),[]]], seen=new Set(), cases={};
while(q.length){
 const [s,h]=q.shift();
 if(!['ready','running'].includes(s.status)){if(!cases[s.status])cases[s.status]=[s,h];continue;}
 const id=JSON.stringify(s);if(seen.has(id))continue;seen.add(id);
 for(const d of [-1,0,1]){const n=advance(s,d);if(n)q.push([n,[...h,d]]);}
}
assert(cases.won);assert(cases.collision);assert(cases.unwound);
let s=fresh();assert.deepEqual(advance(s,0).pos,[2,1]);assert.deepEqual(s,fresh());
for(const d of cases.won[1])s=advance(s,d);
assert.equal(s.status,'won');
assert.equal(cases.unwound[0].beat,budget);
assert.equal(advance(s,0),null);
console.log(JSON.stringify(cases,null,2));
