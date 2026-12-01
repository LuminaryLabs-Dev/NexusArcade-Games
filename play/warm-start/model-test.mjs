import assert from 'node:assert/strict';
import {create,begin,vent,advance,shifts} from './model.mjs';
const s=create();assert(begin(s,'washer'));assert(!vent(s));advance(s,4000);
assert.equal(s.score,10);assert.equal(s.heat,38);
assert(begin(s,'clip'));advance(s,9000);assert.equal(s.scrap,1);assert.equal(s.score,10);assert.equal(s.heat,59);
assert(vent(s));advance(s,12000);assert.equal(s.heat,37);
assert(begin(s,'knob'));advance(s,17000);assert.equal(s.score,32);
advance(s,29000);assert(begin(s,'hinge'));advance(s,30000);assert.equal(s.score,32);assert(s.ended);assert(!vent(s));
const n=create();let ms=0;
for(const name of ['washer','knob','clip','collar']){const job=n.queue.find(j=>j.id===name);assert(begin(n,name));ms+=job.ms;advance(n,ms);}
assert.equal(n.good,4);assert.equal(n.score,97);
assert.equal(shifts[1].jobs.length,6);assert.equal(create(1).heat,28);
console.log('heat, legal job, scrap, vent, mutually exclusive actions, cutoff, restart, chain passed');
