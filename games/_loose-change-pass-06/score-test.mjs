import assert from 'node:assert/strict';
import {writeFileSync} from 'node:fs';
import {initialScore,updateScore,TICKS_PER_RUN} from './stage/score-attack.mjs';
import {route} from './stage/world.mjs';
import {initial,step} from './stage/drive.mjs';
const f=(tick,s,events=[])=>({tick,s,events});
const before=updateScore(initialScore(),f(80,0));assert.equal(before.start,null);
const on=updateScore(before,f(81,0,[{kind:'launch'}]));
assert.equal(on.start,81);
let tally=updateScore(on,f(82,80));assert.equal(tally.points,300);
assert.equal(updateScore(tally,f(83,0)).points,300);
tally=updateScore(tally,f(81+TICKS_PER_RUN-1,100));assert.equal(tally.locked,false);
const sealed=updateScore(tally,f(81+TICKS_PER_RUN,125));assert.equal(sealed.points,500);assert(sealed.locked);
assert.equal(updateScore(sealed,f(81+TICKS_PER_RUN+1,5000)),sealed);
const r=route('06-review');let score=initialScore(),s=initial(),atLock;
for(let n=0;n<TICKS_PER_RUN+301;n++){s=step(r,s,{launch:n===0,drive:true});const next=updateScore(score,s);if(!score.locked&&next.locked)atLock={tick:s.tick,s:s.s,points:next.points};score=next;}
assert.equal(atLock.tick,18001);assert(s.s>atLock.s+30);assert.equal(atLock.points,score.points);
writeFileSync('review/score-test.json',JSON.stringify({startOnLaunch:true,resetProof:true,atLock,continued:s.s,final:score},null,2));
