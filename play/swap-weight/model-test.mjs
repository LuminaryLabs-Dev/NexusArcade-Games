import assert from 'node:assert/strict';
import {fresh,tryAction,outcome} from './model.mjs';
const start=fresh();
const q=[[start,[]]], seen=new Set();
let solution;
for(let k=0;k<q.length;k++){
 const [s,actions]=q[k];
 if(outcome(s)==='won'){solution=actions;break;}
 if(outcome(s)!=='playing')continue;
 const key=JSON.stringify(s.boxes);
 if(seen.has(key))continue;seen.add(key);
 for(let i=0;i<3;i++)for(const a of ['move','swap','ship'])for(let j=0;j<(a==='move'?8:a==='swap'?3:1);j++){
  const r=tryAction(s,i,a,j);if(r.state)q.push([r.state,[...actions,[i,a,j]]]);
 }
}
assert(solution&&solution.length<12);assert(solution.filter(([,a])=>a==='swap').length>=2);
let s=start;
for(const [i,a,j] of solution){const r=tryAction(s,i,a,j);assert.equal(r.status,'moved');s=r.state;}
assert.equal(outcome(s),'won');
const squareAtGate=tryAction(start,0,'move',0).state;
assert.equal(tryAction(squareAtGate,0,'ship').status,'wrongMass');
assert.equal(outcome({...start,moves:12}),'out');
assert.deepEqual(start,fresh());
console.log('Shortest full dispatch',solution.length,JSON.stringify(solution));
