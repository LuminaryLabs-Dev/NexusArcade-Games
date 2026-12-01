import assert from 'node:assert/strict';
import {fresh,step} from './model.mjs';
function play(mode){
 const s=fresh();
 for(let i=0;s.outcome==='playing'&&i<5000;i++){
  const aim=(s.p?.type==='wood'?-1:1)*mode*.80;
  step(s,Math.abs(aim-s.angle)>.01?Math.sign(aim-s.angle):0);
 }
 return s;
}
const good=play(1);assert.equal(good.outcome,'won');assert.equal(good.good,6);assert.equal(good.hits,6);
const flat=play(0);assert.equal(flat.outcome,'lost');assert.equal(flat.good,0);assert(flat.results.every(r=>r.hit&&r.bank==='center'));
const bad=play(-1);assert.equal(bad.outcome,'lost');assert.equal(bad.good,0);assert(bad.results.every(r=>r.hit&&r.bank!=='center'));
assert.equal(fresh().tick,0);
console.log('Correct tilt 6/6; flat contacts 6/6 but all miss; reverse tilt misroutes all six.',good.tick);
