import a from 'node:assert/strict';
import {fresh,step,gates} from './model.mjs';
export const replay=[[0,0],[9,1],[12,2],[19,1],[25,0],[28,1],[58,2],[67,1],[99,0],[108,1],[111,2],[117,1],[129,0],[130,1]];
const f=fresh();a.strictEqual(step(f,{inflate:true,pocket:1}),f);
const run=(s,t,p,inflate=true)=>{for(let j=0;j<t;j++)s=step(s,{start:true,inflate,pocket:p});return s;};
a.equal(run(f,80,0).last,'capsize');
a.equal(run(f,80,1).last,'reeds');
const charged=run(f,9,0),vented=run(charged,25,0,false);
a(vented.air[0]<charged.air[0]);a(Math.abs(vented.roll)<Math.abs(charged.roll));a.equal(vented.phase,'sailing');
const src=run(f,12,1), side=run(f,12,2);a.equal(src.x,0);a(side.x>0);a(src.vz>side.vz);
let s=f,p=0,marks=[];
for(let tick=0;tick<139;tick++){
 const cmd=replay.find(e=>e[0]===tick);if(cmd)p=cmd[1];
 const before=s.passed;s=step(s,{start:true,inflate:true,pocket:p});
 if(s.passed!==before){a(Math.abs(s.cross-gates[before].x)<=gates[before].w);marks.push(s.tick);}
}
a.equal(s.phase,'won');a.deepEqual(marks,[58,99,139]);
console.log('Both reeds and reflection in 139 ticks; distinct capsize and reed strike, retained air and vent recovery checked.');
