import assert from 'node:assert/strict';
import {trails,create,fit,step,available} from './model.mjs';
function replay(index,ops){const s=create(index);for(const item of ops){if(item==='step')assert(step(s));else assert(fit(s,item));}return s;}
assert.equal(replay(0,[1,'step','step',2,'step','step',3,'step','step',1,'step']).status,'won');
assert.equal(replay(1,[2,'step','step',3,'step','step',1,'step','step']).status,'won');
assert.equal(replay(1,[1,'step',2,'step','step',3,'step','step',1,'step']).status,'won');
const fall=replay(0,[1,'step','step',2,'step']);assert(step(fall,-1));assert.equal(fall.left,0);assert.deepEqual(available(fall),[2]);
const bad=create(0);assert(fit(bad,1));assert(step(bad,-1));assert.equal(bad.status,'fell');assert(!fit(bad,1));
assert.equal(replay(1,[1,'step','step']).status,'stranded');
assert.equal(create().status,'ready');assert.equal(trails.length,2);
console.log('First trail, two second-trail routes, fall, stranded, worn treads and restart verified');
