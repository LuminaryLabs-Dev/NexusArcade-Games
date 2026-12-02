import assert from 'node:assert/strict';
import {fresh,face,breathe,slide,fits} from './model.mjs';
const f=fresh();
assert.deepEqual(fits(f).map(x=>x.kind),['wide','thin']);
let s=f;
for(let i=0;i<5;i++)s=slide(s);
assert.equal(s.stage,0);assert.deepEqual(s.dims,[7,5,6]);assert.equal(s.beats,0);
const two=breathe(breathe(s));assert.deepEqual(two.dims,[3,7,8]);assert.equal(slide(two).stage,1);
assert.equal(breathe(breathe(face(two,1))).phase,'burst');
assert(fits(breathe(two)).some(x=>x.kind==='thin'));
let path=[];
s=f;
for(const route of [[0,0],[2,1,1],[2,2]]){
 const prior=s.stage;
 for(const x of route)s=breathe(face(s,x));
 assert.deepEqual(fits(s),[]);
 path.push(s.dims);
 s=slide(s);
 assert(s.stage!==prior||s.phase==='won');
}
assert.equal(s.phase,'won');assert.equal(s.beats,7);
s=f;for(let i=0;i<18;i++)s=breathe(face(s,i%3));assert.equal(s.phase,'late');
console.log({path,checks:'three passes, carry forward pressure, separate too thin/too wide, burst and deadline'});
