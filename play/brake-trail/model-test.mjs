import assert from 'node:assert/strict';
import{fresh,start,drop,step,bends}from'./model.mjs';
function play(gaps){const s=fresh();start(s);for(let k=0;k<4000&&s.phase==='running';k++){
 if(gaps.length>s.patches.length&&s.lead>=bends[s.patches.length]-gaps[s.patches.length])assert(drop(s));
 step(s);
}return s;}
const win=play([33,33,33]);assert.equal(win.phase,'won');assert.equal(win.cleared,3);
const empty=play([]);assert.equal(empty.phase,'lost');assert.equal(empty.cleared,0);
const early=play([75]);assert.equal(early.phase,'lost');assert.equal(early.cleared,0);
const late=play([6]);assert.equal(late.phase,'lost');assert.equal(late.cleared,0);
const s=fresh();assert(!drop(s));start(s);assert(drop(s));assert(!drop(s));
console.log('Three safe bends, no patch loss, early and late loss, overlap and prestart rejection.',win.tick);
