import a from 'node:assert/strict';
import {fresh,step,visible,wallIntersects} from './model.mjs';
export const route=[[0,1,-1],[5,0,-1],[21,1,1],[45,1,0],[49,1,-1],[83,1,1],[90,1,0]],lureAt=69;
const run=lure=>{let s=fresh(),dx=0,dy=0,singles=0;
 while(['ready','running'].includes(s.phase)){
  const q=route.find(r=>r[0]===s.tick);if(q)[,dx,dy]=q;
  s=step(s,{start:true,dx,dy,lure:lure&&s.tick===lureAt});
  singles+=Number(s.seen.filter(Boolean).length===1);
 }return {s,singles};};
a.equal(run(true).s.phase,'won');a.equal(run(true).s.tick,99);a(run(true).singles>5);a.equal(run(true).s.charge,0);
a.equal(run(false).s.last,'spotted');a.equal(run(false).s.tick,73);
a(wallIntersects([0,0],[5,5],[2,2,4,4]));a(!wallIntersects([0,0],[5,5],[2,3.1,3,4]));
a(visible([0,0],[-10,-.1],Math.PI,47,.55,[]));a(!visible([0,0],[-10,-.1],Math.PI,47,.55,[[-8,-1,-6,1]]));
console.log('Identical route wins with one lure or loses to overlap without; single sight and obstacle geometry checked.');
