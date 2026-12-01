import assert from 'node:assert/strict';
import {boards,falseClues,verdict} from './model.mjs';
function* permutations(xs){
 if(!xs.length){yield [];return;}
 for(const x of xs)for(const p of permutations(xs.filter(y=>y!==x)))yield [x,...p];
}
for(const b of boards){
 const m=[...permutations(b.items)].map(order=>({order,lie:falseClues(b,order)})).filter(x=>x.lie.length===1);
 assert.equal(m.length,1,JSON.stringify({title:b.title,m}));
 assert.notEqual(falseClues(b,b.items).length,1);
 const {order,lie:[i]}=m[0];
 assert.equal(verdict(b,order,i),'solved');
 assert.equal(verdict(b,order,(i+1)%b.clues.length),'wrong-witness');
 assert.equal(verdict(b,[...order].reverse(),i),'wrong-order');
 console.log({title:b.title,order,lie:i+1});
}
