import assert from 'node:assert/strict';
import {inspect,changed,local,sha,text,list,validateScope} from './scope-contract.mjs';
import {progression} from './progression-audit.mjs';
import {replay} from './replay-review.mjs';
import {score} from './quality-score.mjs';
import {shaderReview} from './shader-evolution.mjs';

import {stages,requireVR} from './spatial-evolution.mjs';
export const sequence=['coldStart','naturalEnding','replay','alternative','experiment','failureRecovery','exploit','progression','comparison','weakest'];
export const gates=['installation','accessibility','controls','saves','stability','devices'];
const compare=(a,op,b)=>Number.isFinite(a)&&(op==='>='?a>=b:op==='<='?a<=b:a===b);
function value(obj,key){
 for(const segment of key.split('.')){
  assert(obj!=null&&Object.hasOwn(obj,segment),'Unknown measurement '+key);obj=obj[segment];
 }
 return obj;
}
function measurements(s,t){
 const {ids,...replays}=replay(s,t),audit=progression(s,t.runs);
 const metrics={...replays.metrics,...audit.metrics};
 const runs=Object.fromEntries(t.runs.map(r=>[r.id,r]));
 return {ids,replays,audit,metrics,runs};
}
// A report names local evidence. Always reread bytes, including during publication.
export function assess(root,contract,file){
 const s=validateScope(contract),artifacts={};
 const read=p=>{const b=local(root,p);artifacts[p]=sha(b);return b};
 const json=p=>JSON.parse(read(p));
 const report=json(file),candidate=inspect(read(report.bundle),s);
 const prior=s.baselineSha256?inspect(read(report.baseline),s):null;
 const baseline=!!prior&&candidate.hash===prior.hash;
 const delta=changed(baseline?{...s,version:candidate.meta.version}:s,prior,candidate);
 const trace=(file,build)=>{
  const t=json(file);assert.equal(t.bundle,build.hash,'Wrong trace build');assert.equal(t.version,build.meta.version);
  assert(['human','automated'].includes(t.kind));text(t.reviewer);assert.notEqual(t.reviewer,s.worker,'Independent reviewer required');
  assert.equal(report.reviewer,t.reviewer);assert.match(t.player,/^[a-f0-9]{64}$/);
  assert(Array.isArray(t.errors)&&Number.isFinite(t.elapsedMs)&&t.elapsedMs>0);
  return t;
 };
 const t=trace(report.trace,candidate),old=prior&&trace(report.previousTrace,prior);
 const current=measurements(s,t),before=old&&measurements(s,old);
 const {ids,runs,metrics}=current;
 if(old){
  assert.equal(t.player,old.player,'Unmatched player');assert.equal(t.kind,old.kind,'Unmatched evidence class');
  for(const r of old.runs)assert.equal(runs[r.id]?.strategy,r.strategy,'Unmatched scenario '+r.id);
 }
 const failures=[],blockers=[];
 const spatial=stages({scope:s,hash:candidate.hash,report,trace:t,current,before,read,baseline});
 for(const gate of spatial.results)if(gate.verdict==='ITERATE')failures.push(...gate.failures.map(reason=>gate.stage+' · '+reason));
 const check=(ok,issue)=>{if(!ok)failures.push(issue)};
 const observations=report.observations;
 assert(new Set(report.captures.map(c=>c.run)).size>=2,'Capture multiple runs');
 for(const k of sequence){
  const o=observations[k];assert(ids.has(o?.run),'Missing observation '+k);text(o.note,k);
 }
 list(report.weaknesses,'Ranked weaknesses');list(report.reasonsToReplay,'Replay reason');
 assert(Array.isArray(report.captures)&&report.captures.length>=2,'Play captures required');
 const shots=new Set();
 for(const c of report.captures){
  assert(ids.has(c.run));const b=read(c.file);
  assert(b.length>256&&b.subarray(0,8).equals(Buffer.from('89504e470d0a1a0a','hex')),'Expected PNG gameplay capture');
  assert.equal(artifacts[c.file],c.sha256,'Capture changed');shots.add(c.sha256);
 }
 assert(shots.size>=2,'Duplicate capture');
 const criteria=s.acceptance.map(c=>{
  const n=value(current,c.metric),previous=before?value(before,c.metric):null;
  const pass=compare(n,c.op,c.value);check(pass,c.reason);return {...c,previous,actual:n,pass};
 });
 check(!metrics.crashes,'Runtime errors');check(metrics.completed>=2&&metrics.consecutiveRuns>=2,'Finish consecutive natural attempts');
 check(metrics.viable>=s.strategies.length,'Demonstrate each progression strategy');
 check(metrics.firstActionSeconds!=null&&metrics.firstRewardSeconds!=null,'Observe input and reward');
 if(!['sandbox','campaign'].includes(s.session.type))check(metrics.recovered>0,'Retry after a natural failure');
 if(prior){
  check(!baseline&&delta.length>0,'Unchanged package');
  check(criteria.some(c=>c.pass&&!compare(c.previous,c.op,c.value))||report.improvement?.run&&ids.has(report.improvement.run)&&t.kind==='human'&&report.improvement.note?.trim(),'No measured improvement');
 }
 if(baseline)assert.equal(report.trace,report.previousTrace);
 const human=t.kind==='human';
 if(human){text(t.participant,'Anonymized participant');text(t.consent,'Consent record');text(t.feedback,'Player observations');assert(read(t.record).length>0)}
 const quality=score(report.ratings,ids,human);
 for(const k of gates){
  const g=report.gates[k];text(g?.note,k);assert(ids.has(g.run));
  if(g.status==='failed')failures.push(k);
  else if(g.status!=='passed')blockers.push(k);
 }
 if(s.role==='shader')shaderReview(s,report.shader,read);
 const targets={firstActionSeconds:10,maxRestartMs:2000,decisionSeconds:30,masterySeconds:120,objectiveSeconds:10,feedbackMs:100};
 const pacing=Object.fromEntries(Object.entries(targets).map(([k,goal])=>{
  const actual=metrics[k]??t.observed?.[k]??null;
  return [k,{goal,actual,met:actual==null?null:actual<=goal}];
 }));
 return {game:s.game,gameId:s.gameId,version:candidate.meta.version,pass:s.pass,scope:s.scope,worker:s.worker,reviewer:t.reviewer,kind:t.kind,
  candidateSha256:candidate.hash,baselineSha256:s.baselineSha256,delta,artifacts,criteria,metrics,pacing,quality,replays:current.replays,
  progression:current.audit,observations,weaknesses:report.weaknesses,reasonsToReplay:report.reasonsToReplay,gates:report.gates,
  spatial,failures,blockers,verdict:blockers.length?'BLOCKED':failures.length?'ITERATE':'PASS'};
}
export function production(result){
 assert.equal(result.verdict,'PASS');assert.equal(result.kind,'human','Human gameplay required');
 assert(result.quality.total>=90,'Production candidate required');
 assert(result.replays.voluntaryReplayRate!=null,'Observe real replay choice');
 for(const k of gates)assert.equal(result.gates[k].status,'passed');
 requireVR(result);
}
