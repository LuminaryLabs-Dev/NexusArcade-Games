import assert from 'node:assert/strict';
import {mkdirSync,readdirSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {local,sha,validateScope} from './scope-contract.mjs';
import {assess} from './gameplay-review.mjs';

const write=(p,data)=>writeFileSync(p,JSON.stringify(data,null,2)+'\n',{flag:'wx'});
export function begin(root,file){
 const scope=validateScope(JSON.parse(local(root,file)));
 const dir=join(root,'evolution');mkdirSync(dir);
 const started=scope.started??new Date().toISOString();
 assert(Date.parse(started)<=Date.now(),'Invalid start time');
 write(join(dir,'approved.json'),{scope,started});
}
export function history(root){
 const header=local(root,'evolution/approved.json');
 const {scope,started}=JSON.parse(header),rows=[];
 let parent=sha(header);
 for(const file of readdirSync(join(root,'evolution')).filter(f=>/^\d+\.json$/.test(f)).sort()){
  const raw=local(root,'evolution/'+file),row=JSON.parse(raw);
  assert.equal(row.iteration,rows.length+1);assert.equal(row.parent,parent,'Altered history');
  parent=sha(raw);rows.push(row);
 }
 return {scope,started,rows,parent};
}
export function record(root,file){
 const h=history(root),n=h.rows.length+1,last=h.rows.at(-1);
 assert(!last?.designReview,'Repeated failures. Reassess the design in a fresh scoped loop.');
 const verdict=assess(root,h.scope,file);
 assert(!h.rows.some(r=>r.review.candidateSha256===verdict.candidateSha256&&r.review.artifacts[file]===verdict.artifacts[file]),'Duplicate attempt');
 const row={iteration:n,parent:h.parent,at:new Date().toISOString(),file,review:verdict,
  designReview:verdict.verdict==='ITERATE'&&verdict.candidateSha256!==h.scope.baselineSha256&&h.rows.slice(-2).filter(r=>r.review.verdict==='ITERATE'&&r.review.candidateSha256!==h.scope.baselineSha256).length===2};
 // Preserve every input and the last passing build across failed experiments.
 const dir=join(root,'evolution',String(n));mkdirSync(dir);
 for(const [p,hash] of Object.entries(verdict.artifacts)){
  const b=local(root,p);assert.equal(sha(b),hash);writeFileSync(join(dir,hash),b);
 }
 write(join(root,'evolution',String(n).padStart(5,'0')+'.json'),row);
 return row;
}
export function verify(root,expected){
 const h=history(root),row=h.rows.at(-1);
 assert(row&&row.review.verdict==='PASS','Scoped gameplay review pending');
 for(const [file,hash] of Object.entries(row.review.artifacts)){
  assert.equal(sha(local(root,'evolution/'+row.iteration+'/'+hash)),hash,'Archived evidence changed: '+file);
 }
 const review=assess(root,h.scope,row.file);
 assert.deepEqual(review,row.review,'Evidence changed');
 assert.equal(review.candidateSha256,expected,'Different game build');
 return review;
}
export function progress(root){
 const h=history(root),r=h.rows.at(-1),best=h.rows.findLast(x=>x.review.verdict==='PASS');
 return {game:h.scope.game,scope:h.scope.scope,pass:h.scope.pass,worker:h.scope.worker,role:h.scope.role,
  iteration:h.rows.length,elapsedSeconds:Math.floor((Date.now()-Date.parse(h.started))/1000),verdict:r?.review.verdict??'READY',
  stages:r?.review.spatial?.results,vr:r?.review.spatial?.vr,
  priorBest:best?.review.candidateSha256,comparisons:r?.review.criteria.map(c=>[c.metric,c.previous,c.actual]),
  next:r?.designReview?'Design review':r?.review.blockers[0]??r?.review.failures[0]??(best?'Publish and verify':'Execute approved plan')};
}
