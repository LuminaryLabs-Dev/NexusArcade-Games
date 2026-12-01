import assert from 'node:assert/strict';
import{fresh,advance}from'./model.mjs';
let frontier=[[fresh(),[]]];
for(let turn=0;turn<12;turn++){
 const layer=new Map();
 for(const [s,trace]of frontier)for(const [i,to] of [[null,null],...s.crates.flatMap((c,i)=>Array.from({length:6},(_,j)=>[i,j]))]){
  const next=advance(s,i,to);if(!next||next.phase==='lost')continue;
  const key=JSON.stringify(next.crates),steps=[...trace,[i,to]];
  if(!layer.has(key)||layer.get(key)[1].filter(([i])=>i!==null).length>steps.filter(([i])=>i!==null).length)layer.set(key,[next,steps]);
 }
 frontier=[...layer.values()];
}
assert(frontier.length);
const [,trace]=frontier.sort((a,b)=>a[1].filter(([i])=>i!==null).length-b[1].filter(([i])=>i!==null).length)[0];
let s=fresh();for (const step of trace)s=advance(s,...step);
assert.equal(s.phase,'won');assert.equal(s.crates.filter(c=>c.at===null).length,3);
s=fresh();for(let n=0;n<4;n++)s=advance(s);
assert.equal(s.phase,'lost');assert.equal(s.miss,0);
assert.deepEqual(fresh().crates.map(c=>c.heat),[2,2,2]);
console.log('Minimal-slide fresh shift:',JSON.stringify(trace));
