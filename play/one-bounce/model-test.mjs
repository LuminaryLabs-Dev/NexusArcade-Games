import assert from 'node:assert/strict';
import{fresh,step,tossCatch,pop,choose,needed,canCatch,canPick,pick}from'./model.mjs';
const f=fresh(), first=tossCatch(f);
assert.equal(step(f),f);
assert.equal(tossCatch(first).reason,'early');
assert.equal(pick(first,0),first);
const untilBand=s=>{for(let i=0;i<200&&s.phase==='flight'&&!canCatch(s);i++)s=step(s);assert(canCatch(s));return s;};
assert.equal(tossCatch(untilBand(first)).reason,'underfilled');
function run(mode) {
 let state=choose(f,mode),spans=[];
 for(let turn=0;turn<3;turn++){
  state=tossCatch(state);
  while(!canCatch(state)&&state.phase==='flight'){
   if(canPick(state)){
    const i=pop(state.mask);state=pick(state,i);
    assert.equal(pick(state,i),state);
   }
   state=step(state);
  }
  assert(canCatch(state));assert.equal(pop(state.mask),needed(state));
  let t=state;while(canCatch(t))t=step(t);
  spans.push([state.tick,t.tick-state.tick]);
  state=tossCatch(state);
 }
 assert.equal(state.phase,'won');assert.equal(state.turn,2);
 return spans;
}
const low=run('low')[0],high=run('high')[0];
assert(high[0]>low[0]&&high[1]<low[1]);
let s=first;while(s.phase==='flight')s=step(s);
assert.equal(s.reason,'late');assert.equal(tossCatch(s),s);
console.log({low,high,checks:'three turns, two actual arcs, early/late/underfilled misses, no auto scoop'});
