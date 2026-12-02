import assert from 'node:assert/strict';
import {reach,fresh,step} from './model.mjs';
const f=fresh();assert.equal(step(f),f);
assert(step(f,{start:true}).x>step(f,{start:true,hoist:true}).x);
function sail(level){
 let s=f,commands=[],old={};
 while(!['won','lost'].includes(s.phase)){
  const h=reach.houses[s.boxes],gap=(h?.y??85)-s.y,steer=gap>4?1:gap< -4?-1:0;
  const hoist=level==='always'||level==='correct'&&!!h&&s.x>=h.x-reach.rangeX-.9&&s.x<=h.x+reach.rangeX&&Math.abs(gap)<=reach.rangeY;
  const move={start:true,steer,hoist};
  if(old.steer!==steer||old.hoist!==hoist)commands.push([s.tick,steer,Number(hoist)]);
  s=step(s,move);old=move;
 }
 return {s,commands};
}
const win=sail('correct');
assert.equal(win.s.phase,'won');assert.equal(win.s.boxes,3);
assert.equal(sail('never').s.reason,'missed');
assert.equal(sail('always').s.reason,'flood');
console.log(win);
