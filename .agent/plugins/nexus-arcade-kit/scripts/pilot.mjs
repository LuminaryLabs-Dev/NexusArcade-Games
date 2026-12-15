import {history,verify,progress} from './iteration-history.mjs';
import {passes} from './scope-contract.mjs';
import {inventory,evaluate} from './submission.mjs';
import {execFileSync} from 'node:child_process';
import {readFileSync,writeFileSync,renameSync,unlinkSync,openSync,closeSync} from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const [cmd,path,slug,arg]=process.argv.slice(2);
const read=f=>JSON.parse(readFileSync(f,'utf8'));
const hash=f=>createHash('sha256').update(readFileSync(f)).digest('hex');
const steps=['align','scope','build','review','publish','verify','reel','bank','spine','reconcile','done'];
const model='gpt-6.3-astra',effort='low';
const text=v=>typeof v==='string'&&v.trim().length>0;
function validate(job,record){
 const requireKeys=keys=>keys.split(' ').forEach(k=>assert(text(record[k]),'Missing '+k));
 assert.equal(record.slug,job.slug);
 assert.equal(record.id,job.id);
 assert.equal(record.phase,job.phase);
 requireKeys('evidence');
 if(job.phase==='align'){requireKeys('worker question plan baseline');assert.equal(record.model,model);assert.equal(record.effort,effort)}
 if(job.phase==='scope'){
   requireKeys('objective controls feedback progression acceptance evolution');
   const {scope}=history(record.evolution);
   assert.equal(scope.game,job.slug);assert.equal(scope.gameId,job.id);
   assert.equal(scope.worker,job.records.align.worker);assert.equal(scope.primaryObjective,record.objective);
   assert.equal(scope.pass,job.pass);
   job.contract=hash(record.evolution+'/evolution/approved.json');
 }
 if(job.phase==='build'){
   requireKeys('bundle version');const bundle=read(record.bundle);assert.deepEqual(evaluate(bundle,inventory(bundle)).gaps,[]);const b=JSON.parse(inventory(bundle).get('install/game.json'));
   assert.equal(b.slug,job.slug);assert.equal(b.id,job.id);assert.equal(b.version,record.version);
   job.hash=hash(record.bundle);job.version=record.version;
 }
 if(steps.indexOf(job.phase)>2){
   assert.equal(record.sha256,job.hash);assert.equal(hash(job.records.build.bundle),job.hash);
 }
 if(['review','publish'].includes(job.phase)){
   const root=job.records.scope.evolution;
   assert.equal(hash(root+'/evolution/approved.json'),job.contract);
   const result=verify(root,job.hash);
   if(job.phase==='review'){
    requireKeys('reviewer action recovery');assert.equal(record.reviewer,result.reviewer);
    job.iterations=progress(root).iteration;
   }
 }
 if(job.phase==='publish'){for(const k of ['registry','source'])assert.match(record[k],/^[a-f0-9]{40}$/)}
 if(job.phase==='verify'){requireKeys('website rooftop playtest');assert.equal(record.registry,job.records.publish.registry);assert.equal(record.passed,true)}
 if(job.phase==='reel'){const duration=Number(execFileSync('ffprobe',['-v','error','-select_streams','v:0','-show_entries','stream=duration','-of','csv=p=0',record.video]));assert(Math.abs(duration-180)<0.04);requireKeys('video gameplayReview');assert.equal(record.seconds,180);job.videoHash=hash(record.video)}
 if(job.phase==='bank'){requireKeys('assetId parentId url');assert.equal(job.videoHash,record.remoteHash);assert.equal(record.parentId,record.bankFolderId);assert.equal(record.verified,true)}
 if(job.phase==='spine')requireKeys('revision nextAction');
 if(job.phase==='reconcile'){
   assert.equal(record.revision,job.records.spine.revision);
   assert.equal(record.registry,job.records.publish.registry);
   assert.equal(record.assetId,job.records.bank.assetId);
   assert.deepEqual(record.discrepancies,[]);
   const state=read(record.productCheckpoint);
   assert.equal(state.game,job.slug);assert.equal(state.gameId,job.id);
   const matched=state.history.findLast(h=>h.completed&&h.reports?.['game-polish']?.candidateSha256===job.hash&&h.reports['content-bank']?.assetId===record.assetId);
   assert(matched,'Full product evidence required');
   const play=matched.reports['game-polish'];
   if(play.acceptance==='scoped')assert(job.pass<8&&job.pass===play.pass,'Pass mismatch');
   else assert(play.review,'Independent production review required');
 }
}
assert(path&&['init','start','advance','status','iterate','next-pass'].includes(cmd),'pilot.mjs init FILE INDEX | start FILE SLUG | advance FILE SLUG REPORT | status FILE | iterate FILE SLUG | next-pass FILE');
const lock=path+'.lock',fd=openSync(lock,'wx');
try{
 let s;
 if(cmd==='init'){
  const games=read(slug).games.map(({slug,id})=>({slug,id}));
  assert(games.length&&games.every(g=>/^[a-z0-9-]+$/.test(g.slug)&&/^NXA-\d{6}$/.test(g.id)));
  for(const k of ['slug','id'])assert.equal(new Set(games.map(g=>g[k])).size,games.length);
  s={games,jobs:[],pass:1,model,effort};writeFileSync(path,JSON.stringify(s),{flag:'wx'});
 }else s=read(path);
 const now=Date.now(),job=s.jobs.find(j=>j.slug===slug);
 if(cmd==='start'){
  const game=s.games.find(g=>g.slug===slug);assert(game&&!job,'Unknown or already started');
  const started=arg?Date.parse(arg):now;assert(started<=now);s.jobs.push({...game,pass:s.pass,started,phase:'align',records:{}});
 }
 if(cmd==='advance'){
  assert(job&&job.phase!=='done');const r=read(arg);validate(job,r);
  job.records[job.phase]={...r,at:now};job.phase=steps[steps.indexOf(job.phase)+1];
  if(job.phase==='done')job.finished=now;
 }
 if(cmd==='iterate'){
  assert.equal(job.phase,'review');
  const p=progress(job.records.scope.evolution);
  assert.equal(p.verdict,'ITERATE');assert.notEqual(p.next,'Design review');
  (job.attempts??=[]).push({build:job.records.build,reason:p.next,at:now});
  delete job.records.build;job.phase='build';
 }
 if(cmd==='next-pass'){
  assert(s.pass<passes.length&&s.jobs.length===s.games.length&&s.jobs.every(j=>j.phase==='done'),'Finish the whole collection first');
  (s.history??=[]).push({pass:s.pass,jobs:s.jobs});s.jobs=[];s.pass++;
 }
 if(['start','advance','iterate','next-pass'].includes(cmd)){writeFileSync(path+'.tmp',JSON.stringify(s,null,2));renameSync(path+'.tmp',path)}
 const done=s.jobs.filter(j=>j.finished).length;
 console.log('['+String(done).padStart(3,'0')+'/'+s.games.length+'] Pass '+s.pass+' '+passes[s.pass-1]);
 for(const j of s.jobs)console.log(j.slug,j.phase,'iteration',j.iterations??(j.attempts?.length??0)+1,Math.floor(((j.finished||now)-j.started)/1000)+'s');
}finally{closeSync(fd);unlinkSync(lock)}
