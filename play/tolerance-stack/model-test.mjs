import assert from 'node:assert/strict';
import {jobs,fresh,request,inspect,undo} from './model.mjs';
const expected=[[[2,false],[3,true],[0,false]],[[1,false],[2,true],[0,false]]];
for(const [n,j] of jobs.entries()){
 const wins=[],choice=[0,0,0];
 function enumerate(s){
  for(let i=0;i<j.parts.length;i++)for(const f of [false,true]){
   const r=request(j,s,i,f);
   if(r.ok){choice[s.length]++;if(r.won)wins.push(r.stack);else enumerate(r.stack);}
  }
 }
 enumerate(fresh());
 assert.deepEqual(wins,[expected[n]]);
 assert(choice[0]>=3&&choice[1]>=4);
 let thicknessMatches=0;
 for(let a=0;a<5;a++)for(let b=a+1;b<5;b++)for(let c=b+1;c<5;c++) if(j.parts[a][1]+j.parts[b][1]+j.parts[c][1]===j.height)thicknessMatches++;
 assert(thicknessMatches>=2);
 assert.equal(request(j,[],0,true).reason,'offset');
 let s=[];
 for(const [i,f] of wins[0])s=request(j,s,i,f).stack;
 assert.deepEqual(inspect(j,s),{x:-1,h:j.height});
 assert.equal(request(j,s,0,false).reason,'complete');
 assert.deepEqual(undo(s),wins[0].slice(0,2));
 assert.deepEqual(fresh(),[]);
 console.log(j.name,JSON.stringify(wins[0]),'legal placements by depth',choice,'thickness-only matches',thicknessMatches);
}
