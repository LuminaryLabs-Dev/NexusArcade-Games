import assert from 'node:assert/strict';
import {leaves,onGrid,count,create,adjust,check,undo,grid} from './model.mjs';
for(const leaf of leaves){
 const exact=[];let partial=0;
 for(let x=0;x<grid;x++)for(let y=0;y<grid;y++)for(let r=0;r<4;r++){
  const pose={x,y,r};if(!onGrid(leaf,pose))continue;const c=count(leaf,pose);
  if(c===leaf.marks.length)exact.push(pose);
  if(c===2)partial++;
 }
 assert.deepEqual(exact,[leaf.target]);assert(partial>0);
}
const s=create();assert.equal(check(s).kind,'miss');assert(adjust(s,1,0,0));assert(undo(s));assert.deepEqual(s.pose,leaves[0].start);
assert(adjust(s,2,-1,1));assert.equal(check(s).kind,'locked');assert.equal(s.index,1);
assert(adjust(s,2,2,2));assert.equal(check(s).kind,'finished');assert(!adjust(s,1,0,0));assert.equal(create().locked,0);
console.log('Unique solutions, two-clue non-solutions, undo, ordered lock and clean retry verified');
