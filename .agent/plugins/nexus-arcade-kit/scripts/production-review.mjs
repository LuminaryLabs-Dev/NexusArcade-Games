import {inventory,evaluate} from './submission.mjs';
import {inspectPackage} from './project-package.mjs';
import assert from 'node:assert/strict';
import {engineRef} from './project-package.mjs';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
const text=(v,key)=>assert(typeof v==='string'&&v.trim(),key+' is required');
export async function review(r,base){
  const q=r.review;
  assert(q,'Attach a current production review');
  for(const k of ['candidateSha256','version','gameId','game','cycle'])assert.equal(q[k],r[k],'Stale review '+k);
  assert.equal(q.engine,engineRef,'Check current console engine pin');
  for(const k of ['consumer','websiteCommit','rooftopCommit','source'])assert.match(q[k],/^[0-9a-f]{40}$/,k);
  for(const k of ['lock','provider','rollback','intent','core','kit','rules','host','publicApi','saveCompatibility','visual','interaction','accessibility','performance','audio','reviewer','deviations'])text(q[k],k);
  const bytes=await readFile(resolve(base,q.bundle));
  assert.equal(createHash('sha256').update(bytes).digest('hex'),r.candidateSha256,'Bundle changed');
  const bundle=JSON.parse(bytes);
  const files=inventory(bundle);
  assert.deepEqual(evaluate(bundle,files).gaps,[]);
  const meta=JSON.parse(files.get('install/game.json'));
  const paths=new Set([...files.keys()].filter(p=>p.startsWith('build/')).map(p=>p.slice(6)));
  inspectPackage(meta,paths,p=>files.get('build/'+p));
  const pairs=[...paths].sort().map(path=>[path,createHash('sha256').update(files.get('build/'+path)).digest('hex')]);
  assert.equal(q.payload,createHash('sha256').update(JSON.stringify(pairs)).digest('hex'),'Payload differs from package');
  assert.equal(meta.id,r.gameId);assert.equal(meta.slug,r.game);assert.equal(meta.version,r.version);
  assert.equal(meta.entry,'game.nexus');
  assert.deepEqual(q.timing,{active:300,pause:120,wall:420});
  assert.equal(q.discovery,'public','Isolated installs remain pending');
  assert.equal(q.publishable,true);
  assert.equal(q.threeDimensional,true);
  assert.equal(q.original,true);
  assert.deepEqual(q.blockers,[]);
  for(const k of ['start','choice','failure','recovery','win','replay','close','reopen','headset','isolation','countdown','pauseExpiry','wallLimit','progression','finalMinute','settings','results','identity','independentReview'])text(q.tests?.[k],k);
  assert(Array.isArray(q.expectedCabinets)&&q.expectedCabinets.length,'Read live cabinet inventory');
  const expected=new Set(q.expectedCabinets);
  assert.equal(expected.size,q.expectedCabinets.length,'Duplicate expected cabinet');
  for(const cabinet of q.cabinets){
    text(cabinet.id,'cabinet ID');
    assert(expected.delete(cabinet.id),'Unexpected or duplicate cabinet');
    assert.equal(cabinet.payload,q.payload);
    text(cabinet.play,'Cabinet gameplay evidence');
    assert.equal(cabinet.passed,true);
  }
  assert.match(q.payload,/^[a-f0-9]{64}$/);
  assert.equal(q.websitePayload,q.payload);
  assert.equal(expected.size,0,'Missing cabinet tests');
}
