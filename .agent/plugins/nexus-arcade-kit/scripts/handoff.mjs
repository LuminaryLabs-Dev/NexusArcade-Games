import {siblings} from './trial-identities.mjs';
import {dirname} from 'node:path';
import {realpath} from 'node:fs/promises';
// Read-only preflight. Do not reserve IDs, mutate the Spine or infer playability.
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {evaluate,inventory} from './submission.mjs';
const [file,...indexes]=process.argv.slice(2);
const pos=indexes.indexOf('--trials');
const trial=pos<0?null:await realpath(indexes.splice(pos,2)[1]);
assert(file&&indexes.length,'Use handoff.mjs BUNDLE FULL_INVENTORY.json [REGISTRY.json ...]');
const sha=b=>createHash('sha256').update(b).digest('hex');
const bytes=await readFile(file),bundle=JSON.parse(bytes),files=inventory(bundle);
const report=evaluate(bundle,files);
const metadata=JSON.parse(files.get('install/game.json'));
const {id,slug,version}=metadata;
const ids=new Map(),slugs=new Map(),snapshots=[];
for(const path of indexes){
 const raw=await readFile(path),source=JSON.parse(raw);
 snapshots.push({path,sha256:sha(raw)});
 assert(Array.isArray(source.games)&&source.games.length,'Missing inventory');
 for(const g of source.games){
  assert(g.id&&g.slug,'Incomplete inventory identity');
  if((ids.has(g.id)&&ids.get(g.id)!==g.slug)||(slugs.has(g.slug)&&slugs.get(g.slug)!==g.id))throw Error('Conflicting inventories '+g.id);
  ids.set(g.id,g.slug);slugs.set(g.slug,g.id);
 }
}
if(bundle.operation==='add'&&(ids.has(id)||slugs.has(slug)))report.gaps.push('Identity conflict with '+(ids.get(id)??slugs.get(slug)));
if(bundle.operation==='update'&&ids.get(id)!==slug)report.gaps.push('Existing ID and slug must match');
if(trial){
 for(const other of await siblings(dirname(trial))){
  if(other.dir===trial){
   if(other.rel==='trial-id.json'&&other.id!==id&&bundle.operation==='add')report.gaps.push('Trial ID changed');
  }else if(id===other.id||slug===other.slug)report.gaps.push('Sibling trial conflict in '+other.dir);
 }
}
const build=[...files.keys()].filter(x=>x.startsWith('build/')).sort().map(x=>[x.slice(6),sha(files.get(x))]);
report.gaps=[...new Set(report.gaps)];
const status=report.gaps.length?'needs-work':'ready-for-playtest';
console.log(JSON.stringify({id,slug,version,operation:bundle.operation,candidateSha256:sha(bytes),payload:sha(JSON.stringify(build)),snapshots,status,gaps:report.gaps,playtest:'NOT RUN',publication:'NOT VERIFIED'},null,2));
if(report.gaps.length)process.exitCode=2;
