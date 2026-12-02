import a from 'node:assert/strict';
import {axle,dock,fresh,parked,step} from './model.mjs';
export const route=[[1,1],[-1,0],[-1,-1],[-1,0],[-1,1],[-1,1],[-1,0]];
let s=fresh();a.equal(step(s),s);
for(const [axis,turn] of route)for(let i=0;i<4;i++){
 s=step(s,{start:true,axis,turn});
 a(Math.abs(Math.hypot(s.x-axle(s)[0],s.y-axle(s)[1])-dock.hitch)<1e-9);
 a.equal(s.phase,'running');
}
a.equal(parked(s),false);s=step(s,{brake:true});a.equal(s.last,'parked');a.equal(s.tick,29);a(parked(s));
for(const [turn,last] of [[0,'rail'],[1,'jackknife']]){
 let z=fresh();while(['ready','running'].includes(z.phase))z=step(z,{start:true,axis:-1,turn});a.equal(z.last,last);
}
a.equal(step(fresh(),{start:true,brake:true}).phase,'running');
console.log('Hitch stays rigid, staged countersteer parks, straight reverse hits rail, sustained turn folds hitch.');
