import assert from 'node:assert/strict';
import {fresh,step} from './model.mjs';
const s=fresh();
const into=(at,jump,material,until)=>{
 for(let i=0;i<until;i++){
  if(at(s))return;
  step(s,1,jump&&i===0,material);
 }
 assert(at(s),JSON.stringify(s));
};
into(x=>x.x>=97,false,'copper',100);
into(x=>x.support===1,true,'copper',120);
into(x=>x.x>=199,false,'copper',100);
step(s,1,true,'copper');assert.equal(s.support,null);
into(x=>x.support===2,false,'glass',140);
into(x=>x.x>=306,false,'glass',100);
step(s,1,true,'glass');assert.equal(s.support,null);
into(x=>x.support===3,false,'cloth',130);
into(x=>x.x>=404,false,'cloth',100);
into(x=>x.outcome==='won',true,'cloth',150);
const wrong=fresh();
for(let i=0;i<40;i++)step(wrong,1,false,'glass');
step(wrong,1,true,'glass');
for(let i=0;i<175;i++)step(wrong,1,false,'glass');
assert.equal(wrong.outcome,'fell');
const lost={...fresh(),x:180,support:1,foot:158};
step(lost,0,false,'glass');assert.equal(lost.support,null);assert(lost.foot>158);
const held=fresh();
for(let i=0;i<160;i++)step(held,0,true,'copper');assert.equal(held.support,0);assert.equal(held.vy,0);
assert.equal(fresh().tick,0);
console.log('All four jumps, wrong material fall, support drops, no repeat jump and fresh retry verified.');
