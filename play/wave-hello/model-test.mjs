import a from 'node:assert/strict';
import {fresh,step,stations} from './model.mjs';
const initial=fresh();a.equal(step(initial),initial);
function run(seq){
 let s=fresh(),first=[];while(['ready','running'].includes(s.phase)){
  s=step(s,{start:true,impulse:seq.find(p=>p[0]===s.tick)?.[1]});
  s.chimes.forEach((c,i)=>{if(c&&first[i]===undefined)first[i]=s.tick;});
 }return{s,first};
}
const {s,first}=run([[0,1],[16,-1]]);a.equal(s.last,'bells');a.equal(s.tick,51);a(first[0]<=16);a(first[1]>16);
a.deepEqual(run([[0,1]]).s.chimes,[true,false]);
a.deepEqual(run([[0,-1]]).s.chimes,[false,true]);
a.deepEqual(run([[0,1],[5,-1]]).s.chimes,[false,true]);
a.equal(run([[0,1],[5,1]]).s.last,'spill');
a.deepEqual(run([[0,1],[35,-1]]).s.chimes,[true,false]);
let z=step(initial,{start:true,impulse:1});a(stations.every(({node})=>z.y[node]===0));z=step(z,{impulse:-1});a.equal(z.shots,1);
console.log('Crest then delayed trough wins; early cancellation, late trough, single pulses and amplified spill differ.');
