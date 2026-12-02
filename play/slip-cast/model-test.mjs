import a from 'node:assert/strict';
import {rink,newShot,step} from './model.mjs';
export function replay(aim=-8,flip=false,lo=36,hi=82){
 let s=step(newShot(),{aim,flip,launch:true});
 while(s.phase==='running')s=step(s,{sweep:s.tick>=lo&&s.tick<hi});
 return s;
}
const s=replay();a.equal(s.last,'house');a.equal(s.tick,142);a.equal(s.contact,0);a(Math.hypot(s.x-85,s.y-30)<.02);
a.equal(replay(8,true).last,'house');
for(let aim=-9;aim<=9;aim++)for(const flip of [false,true])for(const [lo,hi] of [[0,0],[0,360]])a.notEqual(replay(aim,flip,lo,hi).phase,'won');
let c=step(newShot(),{launch:true});
while(c.phase==='running'&&!c.contact)c=step(c,{sweep:true});
a(c.contact>0);a(Math.hypot(c.gvx,c.gvy)>.3);a(c.vx<.9);
a.deepEqual(newShot().gx,rink.guard[0]);a.equal(step(s,{sweep:true}),s);
console.log('Timed left and right sweep wins; neither always nor never can win at any release angle. Guard impact transfers velocity.');
