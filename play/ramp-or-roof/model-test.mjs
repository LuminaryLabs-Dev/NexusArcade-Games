import assert from 'node:assert/strict';
import {fresh,advance} from './model.mjs';
const f=fresh();
assert.equal(advance(f,'roll',0),null);
assert.equal(advance(f,'roll',1),null);
assert.deepEqual(advance(f,'flip').wet,[0]);
const routes=[['w','w','f','0','0','1','f','w','f','1','1'],['0','0','f','1','f','1','1']];
const ops={w:'wait',f:'flip','0':'roll','1':'roll'};
for(const [board,route] of routes.entries()){
 let s=fresh(board);const panels=new Set([s.panel]);
 for(const op of route){
  s=advance(s,ops[op],op==='1'?1:0);
  assert(s);panels.add(s.panel);
  assert.equal(s.wet.length,0);
 }
 assert.equal(s.phase,'clear');assert.deepEqual(s.at,[3,3]);
 assert.deepEqual([...panels].sort(),['ramp','roof']);
}
let late=f;
while(late.phase==='ready')late=advance(late,'wait');
assert.equal(late.phase,'late');assert.equal(advance(late,'flip'),null);
console.log('Two complete weather routes, separate wet and deadline losses, mode and occupancy blocks.');
