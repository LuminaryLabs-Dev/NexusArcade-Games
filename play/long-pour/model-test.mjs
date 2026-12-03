import assert from 'node:assert/strict';
import {initial,step,targets,limit,afterflow} from './model.mjs';
function run(s,act,n){for(let i=0;i<n;i++)s=step(s,act);return s;}
const pour=(s,n)=>run(s,{pour:true},n);
const drain=s=>run(s,{},12);
const inBand=(s,i)=>s.glasses[i]>=targets[i][0]&&s.glasses[i]<=targets[i][1];
const a=pour(initial(),6);assert.ok(a.glasses[0]<targets[0][0]);
assert.equal(step(a,{move:1}).last,'spilled');
let s=drain(a);assert.ok(inBand(s,0));assert.ok(Math.abs(s.glasses[0]-a.glasses[0]-afterflow(a.rate))<1e-10);assert.equal(s.rate,0);
s=run(s,{move:1},2);assert.equal(s.spout,2);assert.equal(s.spill,0);
assert.equal(drain(pour(s,6)).phase,'running');
const won=drain(pour(s,7));assert.equal(won.phase,'won');assert.ok(inBand(won,1));assert.equal(won.spill,0);
const near=pour(initial(),8);assert.ok(inBand(near,0));assert.equal(drain(near).last,'overfilled');
let twice=drain(pour(initial(),4));assert.ok(twice.glasses[0]<targets[0][0]);twice=drain(pour(twice,4));assert.ok(inBand(twice,0));
assert.equal(run(initial(),{},limit+1).last,'service ended');assert.deepEqual(initial().glasses,[0,0]);
console.log('Predictive release wins both fills; late release overfills, moving spills, and small top-ups recover.');
