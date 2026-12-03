import assert from 'node:assert/strict';
import {initial,step,error,orders,ranges} from './model.mjs';
for(const o of orders){
 let combinations=[];
 for(let c=0;c<=ranges[0];c++)for(let f=0;f<=ranges[1];f++)if(4*c-f===o)combinations.push([c,f]);
 assert.equal(combinations.length,1);
}
let s=initial();for(let i=0;i<40;i++)s=step(s);assert.equal(s.settled,0);
for(const [c,f] of [[2,3],[3,1],[1,2]]){
 while(s.coarse!==c)s=step(s,{move:c-s.coarse});
 while(s.fine!==f)s=step(s,{slider:1,move:f-s.fine});
 assert.equal(error(s),0);
 const prior=s.order;s=step(s,{accept:true});assert.equal(s.order,prior);
 for(let i=0;i<50&&s.settled<3;i++)s=step(s);
 assert.ok(s.settled>=3);
 s=step(s,{accept:true});assert.equal(s.order,prior+1);assert.deepEqual([s.coarse,s.fine],[c,f]);
}
assert.equal(s.phase,'won');assert.deepEqual(initial(),initial());
console.log('Three unique torque matches settle and advance; early accept fails and weights persist.');
