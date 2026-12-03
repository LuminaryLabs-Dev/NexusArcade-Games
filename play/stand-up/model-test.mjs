import a from 'node:assert/strict';
import {fresh,step,predict} from './model.mjs';
const repeat=(s,k,n)=>{while(n--)s=step(s,k);return s;};
const toss=(s,q)=>{s=step(repeat(step(s,'press'),'tick',q),'release');for(let i=0;i<60&&s.phase==='flight';i++)s=step(s,'tick');a.equal(s.phase,'result');return s;};
let s=fresh();
a.equal(step(step(s,'press'),'cancel').attempts,0);a.equal(step(step(s,'press'),'release').attempts,0);
assertPrediction(s);
function assertPrediction(s){for(let aim=0;aim<3;aim++)for(let q=1;q<=22;q++){const n={...s,aim,q};const p=predict(n);a.equal(toss({...s,aim},q).outcome==='Upright!',p.position&&p.upright);}}
for(const [i,q] of [6,12,15].entries()){
 if(i)s=step(s,'right');
 a.equal(s.aim,i); assertPrediction(s);
 s=toss(s,q);a.equal(s.outcome,'Upright!');s=step(s,'next');
}
a.equal(s.phase,'won');a.equal(s.attempts,3);a.deepEqual(step(s,'reset'),fresh());
a.equal(toss(step(fresh(),'right'),6).outcome,'Missed the shelf.');
a.equal(toss(fresh(),5).outcome,'Too much or too little spin.');
s=fresh();for(let i=0;i<6;i++)s=step(toss(s,1),'next');a.equal(s.phase,'lost');a.equal(s.level,0);a.deepEqual(step(s,'reset'),fresh());
console.log('Analytic trajectory agrees with 198 simulated throws; win, position and spin misses, attempt cap and reset pass.');
