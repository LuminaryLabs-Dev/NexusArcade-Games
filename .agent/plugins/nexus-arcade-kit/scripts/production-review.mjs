import {history,verify} from './iteration-history.mjs';
import {production} from './gameplay-review.mjs';
import {session,local,inspect,sha} from './scope-contract.mjs';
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
  assert.match(q.engine,/^[0-9a-f]{40}$/,'Immutable Engine pin');
  for(const k of ['consumer','websiteCommit','rooftopCommit','source'])assert.match(q[k],/^[0-9a-f]{40}$/,k);
  for(const k of ['lock','provider','rollback','intent','core','kit','rules','host','publicApi','saveCompatibility','visual','interaction','accessibility','performance','audio','reviewer','deviations'])text(q[k],k);
  const bytes=await readFile(resolve(base,q.bundle));
  assert.equal(createHash('sha256').update(bytes).digest('hex'),r.candidateSha256,'Bundle changed');
  const bundle=JSON.parse(bytes);
  const files=inventory(bundle);
  assert.deepEqual(evaluate(bundle,files).gaps,[]);
  const meta=JSON.parse(files.get('install/game.json'));
  const paths=new Set([...files.keys()].filter(p=>p.startsWith('build/')).map(p=>p.slice(6)));
  const target=inspectPackage(meta,paths,p=>files.get('build/'+p));
  if(target.runtime==='arcade-interface-v1'){
    const raw=files.get('build/vendor/provenance.json');
    assert(raw,'Supply verified Engine provenance');
    const source=JSON.parse(raw);
    assert.equal(source.repository,'LuminaryLabs-Dev/NexusEngine');
    assert.equal(q.engine,source.commit);
    assert.equal(source.sha256,createHash('sha256').update(files.get('build/vendor/nexusengine.mjs')).digest('hex'));
  }else assert.equal(q.engine,engineRef,'Check configured scene pin');
  const pairs=[...paths].sort().map(path=>[path,createHash('sha256').update(files.get('build/'+path)).digest('hex')]);
  assert.equal(q.payload,createHash('sha256').update(JSON.stringify(pairs)).digest('hex'),'Payload differs from package');
  assert.equal(meta.id,r.gameId);assert.equal(meta.slug,r.game);assert.equal(meta.version,r.version);
  assert.equal(meta.entry,'game.nexus');
  session(q.session);
  assert.equal(q.discovery,'public','Isolated installs remain pending');
  assert.equal(q.publishable,true);
  // The reviewed scene and device proof establish dimensionality.
  assert.equal(q.original,true);
  assert.deepEqual(q.blockers,[]);
  for(const k of ['start','choice','failure','recovery','win','replay','close','reopen','headset','isolation','pacing','restart','progression','mastery','settings','results','identity','independentReview'])text(q.tests?.[k],k);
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
  text(q.evolution,'Gameplay review workspace');
  const root=resolve(base,q.evolution);
  assert.deepEqual(history(root).scope.session,q.session);
  const result=verify(root,r.candidateSha256);
  assert.equal(result.reviewer,q.reviewer);
  production(result);
  assert.equal(result.spatial.vr.hostCommit,q.rooftopCommit,'Recheck VR on this host revision');
}

// The first seven collection passes require a proven functional release.
// Only review() can produce a final production decision.
export async function reviewPass(r,base){
 if(!r.scopedPlay){await review(r,base);return 'production'}
 assert(!r.review,'Supply one review mode');
 assert(Number.isInteger(r.pass)&&r.pass>=1&&r.pass<=7,'Final pass requires production evidence');
 const q=r.scopedPlay,root=resolve(base,q.evolution);
 const {scope,rows}=history(root);
 assert.equal(scope.pass,r.pass);
 const result=verify(root,r.candidateSha256);
 for(const k of ['gameId','game','version'])assert.equal(r[k],result[k],'Scoped '+k);
 const read=key=>JSON.parse(local(root,key));
 const published=read(q.release),web=read(q.website),roof=read(q.rooftop);
 assert.equal(published.integrity,'PASS');assert.equal(published.entry,'game.nexus');
 assert.equal(published.id,r.gameId);assert.equal(published.slug,r.game);
 assert.equal(published.version,r.version);assert.match(published.registry,/^[0-9a-f]{40}$/);
 assert.match(published.source,/^[0-9a-f]{40}$/);
 const manifest=read(q.manifest);
 assert.equal(manifest.source.ref,published.source);
 assert.equal(manifest.version,r.version);assert.equal(manifest.id,r.gameId);assert.equal(manifest.slug,r.game);
 const {files,entry}=inspect(local(root,read(rows.at(-1).file).bundle),scope);
 const paths=new Set([...files.keys()].filter(k=>k.startsWith('build/')));
 for(const f of manifest.files){
  const name='build/'+f.path;assert(paths.delete(name),'Invalid release inventory');
  const b=files.get(name);assert.equal(b.length,f.bytes);assert.equal(sha(b),f.sha256);
 }
 assert.equal(paths.size,0);assert.equal(manifest.files.length,published.files);
 if(entry.releaseSignature)assert.equal(published.interfaceApproval,'verified-signature');
 assert.equal(web.id,r.gameId);assert.equal(web.mode,'public');assert.equal(web.registry,published.registry);
 assert.deepEqual(web.errors,[]);assert(web.delta&&web.closed&&web.offline&&web.reopened,'Live website lifecycle');
 assert.equal(roof.installed,r.gameId);assert.equal(roof.ref,published.registry);
 assert.deepEqual(roof.issues,[]);assert(roof.changed&&roof.offlineReopen,'Live cabinet lifecycle');
 return 'scoped';
}
