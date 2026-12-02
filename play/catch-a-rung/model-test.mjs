import a from 'node:assert/strict';
import {fresh,step,reach,bob} from './model.mjs';
const init=fresh();a.equal(step(init),init);a.equal(step(init,{start:true,reach:true}).last,'drop');
let s=init,grips=[];
while(['running','ready'].includes(s.phase)){
 if(reach(s)){const old=s,pt=bob(s);s=step(s,{reach:true});a.deepEqual(bob(s),pt);a(Math.abs(s.omega*s.len-old.omega*old.len*Math.cos(old.angle-s.angle))<1e-10);grips.push(s.tick);}
 else s=step(s,{start:true,pump:1});
}
a.deepEqual(grips,[9,29]);a.equal(s.last,'deck');
let idle=init;while(['running','ready'].includes(idle.phase))idle=step(idle,{start:true});a.equal(idle.last,'timeout');
console.log('Two timed catches preserve world position and tangent velocity; early reaches drop.');
