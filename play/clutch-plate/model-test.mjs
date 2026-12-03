import a from 'node:assert/strict';
import {step,fresh,aligned,limit} from './model.mjs';
export function strategy(s,mode='smart'){
 if(mode==='smart')return {clutch:s.outer===0,seat:aligned(s)};
 return {clutch:mode==='hold',seat:aligned(s)};
}
const run=(mode='smart',begin=step(fresh(),{start:true}))=>{let s=begin;while(s.phase==='running')s=step(s,strategy(s,mode));return s;};
const won=run();a.equal(won.phase,'won');a.equal(won.job,3);a.ok(won.holds>=3);
a.equal(run('hold').phase,'lost');a.equal(run('free').phase,'lost');a.equal(run('free').job,1);
const miss=step(step(fresh(),{start:true}),{seat:true});a.equal(miss.misses,1);a.equal(miss.stall,3);a.equal(miss.outer,8);a.equal(run('smart',miss).phase,'won');
a.equal(run('hold').tick,limit);a.deepEqual(step(won,{reset:true}),fresh());
console.log('Three indexed clutch plates seat in '+won.tick+' beats; stall recovery, one-input losses and exact reset passed.');
