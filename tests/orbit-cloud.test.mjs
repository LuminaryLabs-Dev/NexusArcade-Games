import {mechanic} from '../games/orbit-swap/build/sim.mjs';
import {test} from 'node:test';
import assert from 'node:assert/strict';
test('fixed clock, pause lease, settings, restart and boundary',()=>{
 for(const type of [true,false]){
  const m=mechanic(type)({});
  m.step({row:1,act:true});assert.equal(m.step({act:true}).sound,false);
  m.step({restart:true});m.step({pause:true});for(let i=0;i<7199;i++)m.step({});
  assert.equal(m.snapshot().mode,'pause');assert.equal(m.step({}).mode,'results');assert.equal(m.step({restart:true}).hp,5);
  assert.equal(m.step({debit:7200}).mode,'results');
 }
 const a=mechanic(true)({});a.step({act:true});for(let i=1;i<18000;i++)a.step({});
 assert.equal(a.snapshot().mode,'run');assert.equal(a.step({}).mode,'results')
});
test('10 solvable rotations, swaps and upgrades',()=>{
 const m=mechanic(true)({});let s=m.step({act:true});const go=i=>s=m.step(i);
 for(let level=1;level<=10;level++){
   if(s.mode==='upgrade')go({act:true,turn:level%2});
   for(let i=0;i<3&&s.stage===level;i++){
    if(i)go({row:1});
    let ring=s.rings[i],bad=ring.faces.findIndex((x,k)=>x!==(i+level+k)%3);
    const move=k=>{let n=(k+s.rings[i].offset)%6;for(let j=0;j<Math.min(n,6-n)&&s.stage===level;j++)go({turn:n>3?1:-1})};
    if(bad>=0){move(bad);go({act:true})}
    move(0)
   }
   assert.equal(s.stage,level+1)
 }
 assert.deepEqual(s.powers,[2,1])
});
test('rain falls on fire, catch refills, loss and replay',()=>{
 const m=mechanic(false)({});const a=m.step({act:true});a.x=1.04;a.flames[2]=2;a.drops=[{x:0,y:1.86,spd:.03,i:2}];
 const c=mechanic(false)({saved:a});let s=c.step({act:true});for(let n=0;n<35;n++)s=c.step({});
 assert.equal(s.flames[2],0);assert(s.score>=120);for(let n=0;n<18000&&s.mode!=='results';n++)s=c.step({act:s.mode==='upgrade'});assert.equal(s.mode,'results');assert.equal(c.step({restart:true}).score,0)
});

test('both installed scenarios use the tested simulation',async()=>{
 const {readFile}=await import('node:fs/promises');
 const sim=slug=>readFile(new URL('../games/'+slug+'/build/sim.mjs',import.meta.url));
 assert.deepEqual(await sim('orbit-swap'),await sim('cloud-pockets'));
});
