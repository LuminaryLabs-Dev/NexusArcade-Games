import assert from 'node:assert/strict';
import {fresh,step,track} from './model.mjs';
const f=fresh();
assert.equal(step(f),f);
assert(step(f,{brake:true}).v[0]<step(f,{start:true}).v[0]);
assert.equal(step(f,{brake:true}).v[1],step(f,{start:true}).v[1]);
let uncontrolled=f;
while(!['won','lost'].includes(uncontrolled.phase))uncontrolled=step(uncontrolled,{start:true});
assert.equal(uncontrolled.failed,0);
let s=f,commands=[],transfers=[];
while(!['won','lost'].includes(s.phase)){
 let push=-1,brake=false;
 if(s.x[0]<track.bends[0]){
  brake=s.holder===0&&s.x[0]>=81;
 }else if(s.x[1]<track.bends[1]){
  if(s.holder===0&&s.x[0]>=s.x[1]-1.2)push=s.x[1]-s.x[0]<3?1:-1;
  else if(s.holder!==1)push=0;
  else if(s.x[2]<s.x[1]-3&&s.x[2]<track.bends[2]-14)push=2;
  brake=s.holder===1&&s.x[1]>=track.bends[1]-6;
 }else if(s.x[2]<track.bends[2]){
  if(s.holder!==2)push=s.x[0]<s.x[2]-1.2?0:s.x[1]<s.x[2]-1.2?1:2;
  brake=s.holder===2&&s.x[2]>=track.bends[2]-10;
 }
 const prev=commands.at(-1);
 if(!prev||prev.push!==push||prev.brake!==brake)commands.push({tick:s.tick,push,brake});
 const n=step(s,{start:true,push,brake});
 if(n.holder!==s.holder)transfers.push({tick:n.tick,to:n.holder});
 s=n;
}
assert.equal(s.phase,'won');assert.equal(s.tick,267);assert.deepEqual(transfers.map(t=>t.to),[1,0,2]);
console.log({finishTick:s.tick,commands,transfers});
