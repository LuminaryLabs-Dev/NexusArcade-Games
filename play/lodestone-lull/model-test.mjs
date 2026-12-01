import assert from 'node:assert/strict';
import {tick,fresh,nest} from './model.mjs';
const guide=[[480,110],[600,92],[735,92],[834,137],[978,137],[1081,107],[1197,107],[1335,133],[1460,133],[nest.x,nest.y-30]];
const s=fresh();let j=0;
for(let i=0;i<9000&&s.status==='running';i++){
 const [x,y]=guide[j];const m=s.magnet;
 const dx=x-m.x,dy=y-m.y;
 if(Math.abs(dx)<13&&Math.abs(dy)<8&&j<guide.length-1)j++;
 const input=(p,d)=>Math.max(-1,Math.min(1,p/22-d/220));
 tick(s,input(dx,m.vx),input(dy,m.vy),j===guide.length-1);
}
assert.equal(s.status,'won',JSON.stringify({j,...s}));
assert.equal(s.damage,0);
const bad=fresh();
for(let i=0;i<300;i++)tick(bad,0,1);
assert.equal(bad.damage,1);
for(let i=0;i<110;i++)tick(bad,0,-1);
for(let i=0;i<190;i++)tick(bad,0,1);
assert.equal(bad.status,'broken');
assert.equal(fresh().damage,0);
assert.equal(fresh().tick,0);
console.log({cleanNest:true,ticks:s.tick,heldContactCountsOnce:true,twoSeparateHitsBreak:true});
