import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {history,verify} from './iteration-history.mjs';
import {text,local,sha,inspect} from './scope-contract.mjs';
export function reconcile(root,priorFile,releaseFile,output){
 const prior=JSON.parse(local(root,priorFile)),release=JSON.parse(local(root,releaseFile));
 const {scope:s,rows}=history(root),r=verify(root,release.candidateSha256);
 assert.equal(prior.gameId,r.gameId);assert.equal(prior.candidateSha256??null,s.baselineSha256);
 assert.equal(release.version,r.version);assert.equal(release.game,r.game);
 const install=JSON.parse(local(root,release.install));
 assert.equal(install.slug,s.game);assert.equal(install.version,s.version);assert.equal(install.id,s.gameId);
 const manifest=JSON.parse(local(root,release.manifest));
 const record=JSON.parse(local(root,rows.at(-1).file));
 const build=inspect(local(root,record.bundle),s);
 assert.deepEqual(build.meta,install,'Install metadata drift');
 for(const key of ['id','slug','version','entry'])assert.equal(manifest[key],install[key],'Manifest '+key);
 assert.equal(manifest.source.ref,release.source);assert.match(release.source,/^[a-f0-9]{40}$/);
 assert.equal(manifest.source.basePath,'games/'+s.game+'/build');
 const paths=new Set([...build.files.keys()].filter(k=>k.startsWith('build/')));
 for(const file of manifest.files){
  const name='build/'+file.path;
  assert(paths.delete(name),'Unexpected or duplicate '+name);
  const bytes=build.files.get(name);
  assert.equal(bytes.length,file.bytes);assert.equal(sha(bytes),file.sha256,'Registry differs from reviewed '+name);
 }
 assert.equal(paths.size,0,'Incomplete release');
 const list=k=>prior.evidence?.[k]??[];
 const raw=record;
 const evidence={gameplaySessions:[...list('gameplaySessions'),r.artifacts[raw.trace]],
  humanReviews:[...list('humanReviews')],automatedTests:[...list('automatedTests')],recordings:[...list('recordings')],performanceReports:[...list('performanceReports')]};
 evidence[r.kind==='human'?'humanReviews':'automatedTests'].push({candidate:r.candidateSha256,metrics:r.metrics,observations:r.observations});
 if(release.recording)evidence.recordings.push(release.recording);
 if(release.performance)evidence.performanceReports.push(release.performance);
 assert.notEqual(prior.revision,release.revision);text(release.revision);text(release.nextAction);
 const next={schema:2,game:s.game,gameId:s.gameId,version:s.version,revision:release.revision,priorRevision:prior.revision,
  candidateSha256:r.candidateSha256,identity:install.title,creativeIntent:s.creativeIntent,primaryObjective:s.primaryObjective,
  gameplay:{coreMechanics:s.preserve,interactions:s.implement,strategies:s.strategies,synergies:s.playerExperience,progression:r.progression,replayDrivers:r.reasonsToReplay},
  session:s.session,quality:r.quality,spatial:r.spatial,spatialContract:s.spatial,evidence,release,
  evolution:{currentPass:s.pass,currentScope:s.scope,completedImprovements:[...(prior.evolution?.completedImprovements??[]),s.plan],
   rejectedApproaches:[...(prior.evolution?.rejectedApproaches??[]),...rows.filter(x=>x.review.verdict!=='PASS').map(x=>({hash:x.review.candidateSha256,reasons:x.review.failures}))],
   knownWeaknesses:r.weaknesses,nextHighestImpactImprovement:release.nextAction}};
 writeFileSync(output,JSON.stringify(next,null,2)+'\n',{flag:'wx'});
 assert.deepEqual(JSON.parse(readFileSync(output)),next);return {revision:release.revision,hash:r.candidateSha256};
}
