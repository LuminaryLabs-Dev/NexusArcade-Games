import assert from 'node:assert/strict';
import{arches,fresh,step}from'./model.mjs';
const run=(s,n)=>{
 for(let i=0;i<n;i++)step(s,true);step(s,false);
 for(let i=0;i<110&&s.phase==='coast';i++)step(s,false);
 return s;
};
const picks=[];
for(const [gate]of arches.entries()){
 const pass=[];
 for(let n=1;n<=100;n++){const s=run({...fresh(),gate},n);if(s.gate===gate+1)pass.push(n);}
 assert(pass.length>=4);picks.push(pass[Math.floor(pass.length/2)]);
 assert.equal(run({...fresh(),gate},2).reason,'out');assert.equal(run({...fresh(),gate},100).reason,'wide');
 console.log(gate+1,pass[0],pass.at(-1));
}
const s=fresh();for(const p of picks)run(s,p);assert.equal(s.phase,'done');console.log('Suggested hold ticks:',picks);
