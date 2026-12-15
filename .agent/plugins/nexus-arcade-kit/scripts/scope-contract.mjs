import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync,realpathSync} from 'node:fs';
import {resolve,sep} from 'node:path';
import {inventory,evaluate} from './submission.mjs';
import {inspectPackage} from './project-package.mjs';
import {validateSpatial} from './spatial-evolution.mjs';
export const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
export const passes=['Playable games','Enjoyment and response','Depth and synergies','Progression and replay','World, assets and shaders','Audio and presentation','Performance, balance and accessibility','Independent production verification'];
export const roles='gameplay progression systems replayability balance environment blender shader feedback audio interface performance independent-reviewer'.split(' ');
export const text=(s,k='text')=>assert(typeof s==='string'&&s.trim(),k+' required');
export const list=(xs,k)=>{assert(Array.isArray(xs)&&xs.length,k+' required'); for(const s of xs)text(s,k)};
export function local(root,key){
 text(key,'file');assert(!key.includes('\\')&&key.split('/').every(p=>p&&p!=='.'&&p!=='..'),'Unsafe path');
 const base=realpathSync(root),f=realpathSync(resolve(base,key));
 assert(f.startsWith(base+sep),'Outside workspace');return readFileSync(f);
}
export function session(s){
 assert(['rapid-retry','short-rounds','standard-arcade','survival','endless','campaign','sandbox'].includes(s.type),'Unknown session');
 assert(Number.isFinite(s.expectedEngagementMinutes)&&s.expectedEngagementMinutes>0);
 assert.equal(typeof s.forcedTimeLimit,'boolean');
 if(s.forcedTimeLimit){assert(Number.isFinite(s.limitSeconds)&&s.limitSeconds>0);text(s.timerReason)}
 else assert(s.limitSeconds==null,'Untimed session');
 for(const k of ['naturalEnding','restartBehavior','continueReason'])text(s[k],k);
}
export function validateScope(s){
 assert.match(s.game,/^[a-z0-9-]+$/);assert.match(s.gameId,/^NXA-\d{6}$/);
 assert(Number.isInteger(s.pass)&&passes[s.pass-1]);assert(roles.includes(s.role)&&s.role!=='independent-reviewer');
 for(const k of ['worker','scope','creativeIntent','primaryObjective','version','plan','weakness'])text(s[k],k);
 for(const k of ['playerExperience','implement','preserve','exclude','allowedFiles'])list(s[k],k);
 for(const p of s.allowedFiles)assert(/^(build|source|install)\/(?!.*\.\.)(?:[\w.-]+\/)*[\w.-]+$/.test(p),'Exact package paths required');
 session(s.session);text(s.progressKey);list(s.outcomes?.success,'success outcomes');list(s.outcomes?.failure,'failure outcomes');
 assert(!s.outcomes.failure.some(state=>s.outcomes.success.includes(state)),'Ambiguous outcome');
 assert(s.strategies.length>=2&&new Set(s.strategies.map(a=>a.id)).size===s.strategies.length);
 for(const a of s.strategies)for(const k of ['id','action','tradeoff','contribution'])text(a[k],k);
 assert(s.acceptance.length&&new Set(s.acceptance.map(c=>c.metric)).size===s.acceptance.length);
 for(const c of s.acceptance){
  text(c.metric);text(c.reason);assert(['>=','<=','==='].includes(c.op)&&Number.isFinite(c.value));
 }
 assert(s.baselineSha256===null||/^[a-f0-9]{64}$/.test(s.baselineSha256));
 if(s.role==='shader'){text(s.shader);assert(s.allowedFiles.includes(s.shader))}
 validateSpatial(s);
 return s;
}
export function inspect(bytes,s){
 const b=JSON.parse(bytes),files=inventory(b);assert.deepEqual(evaluate(b,files).gaps,[]);
 const meta=JSON.parse(files.get('install/game.json'));
 assert.equal(meta.id,s.gameId);assert.equal(meta.slug,s.game);assert.equal(meta.entry,'game.nexus');
 inspectPackage(meta,new Set([...files.keys()].filter(p=>p.startsWith('build/')).map(p=>p.slice(6))),p=>files.get('build/'+p));
 const entry=JSON.parse(files.get('build/game.nexus'));
 return {files,entry,meta,hash:sha(bytes),operation:b.operation};
}
export function changed(s,prior,next){
 assert.equal(next.meta.version,s.version);assert.equal(prior?.hash??null,s.baselineSha256);
 if(!prior)assert.equal(next.operation,'add','Updates need a baseline');
 else{
  if(next.hash!==prior.hash)assert.equal(next.operation,'update');
  for(const k of ['id','saveNamespace'])assert.equal(next.entry[k],prior.entry[k],'Preserve '+k);
  assert.deepEqual(next.meta.controls,prior.meta.controls,'Controls need a separate migration');
 }
 const before=prior?.files??new Map();
 const delta=[...new Set([...before.keys(),...next.files.keys()])].filter(p=>!before.has(p)||!next.files.has(p)||!before.get(p).equals(next.files.get(p)));
 for(const p of delta)assert(s.allowedFiles.includes(p),'Out of scope '+p);
 return delta;
}
