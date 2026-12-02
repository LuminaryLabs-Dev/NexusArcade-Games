import assert from 'node:assert/strict';
import {fresh,step,pass,look,maxTicks} from './model.mjs';
const f=fresh();assert.equal(step(f),f);
assert.equal(pass(step(f,{start:true})).reason,'angle');
let fast=f;while(!look(fast).angle)fast=step(fast,{start:true,drive:1});
assert.equal(pass(fast).reason,'speed');
let idle=f;for(let i=0;i<maxTicks;i++)idle=step(idle,{start:true});
assert.equal(idle.reason,'timeout');
let s=f,log=[],prior=0,hold=false;
while(!['won','lost'].includes(s.phase)){
 const peek=look(s);
 if(s.phase==='spinning'&&peek.angle&&peek.speed){
  const v=s.speed;log.push([s.tick,'pass',s.grip,s.angle.toFixed(1),v.toFixed(1)]);s=pass(s);assert(s.speed>0&&s.speed<v);continue;
 }
 if(s.speed<3.6)hold=true;else if(s.speed>=5.8)hold=false;
 const drive=Number(hold);
 if(drive!==prior)log.push([s.tick,drive]);
 prior=drive;s=step(s,{drive,start:true});
}
assert.equal(s.phase,'won');assert.equal(s.passes,3);assert.equal(s.grip,'Thumb');
console.log(log);
