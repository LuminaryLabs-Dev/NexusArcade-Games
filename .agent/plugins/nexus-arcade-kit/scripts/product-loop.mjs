import {evolve} from './evolution.mjs';
import {reviewPass} from './production-review.mjs';
import { mkdir, readFile, writeFile, rename, rm } from 'node:fs/promises';
import { createReadStream } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { createHash, randomUUID } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import assert from 'node:assert/strict';

const phases = ['spine-baseline','game-building','game-updating','game-polish','highlight-reel','content-bank','spine-update','spine-reconciliation'];
const [command,file,revision,report] = process.argv.slice(2);
const fields = (obj, names) => {
  for (const key of names.split(' ')) assert(typeof obj?.[key] === 'string' && obj[key].trim(), 'Missing '+key);
};
async function probe(path) {
  const args=['-v','error','-select_streams','v:0','-show_entries','stream=duration,avg_frame_rate','-of','json',path];
  const [v]=JSON.parse(execFileSync('ffprobe',args,{encoding:'utf8'})).streams;
  const [n,d]=String(v?.avg_frame_rate).split('/').map(Number);
  assert(n>0 && d>0 && Math.abs(Number(v?.duration)-180)<=Math.min(0.1,d/n),'Expected 180 seconds of video');
  const hash=createHash('sha256');
  for await (const chunk of createReadStream(path)) hash.update(chunk);
  return {sha256:hash.digest('hex'),seconds:Number(v.duration),path};
}
async function verify(s,r,base) {
  fields(r,'gameId observations evidence nextAction');
  for(const k of ['game','cycle','phase']) assert.equal(r[k],s[k],k+' mismatch');
  assert.match(r.gameId,/^NXA-(?!000000)\d{6}$/);
  if(s.gameId) assert.equal(r.gameId,s.gameId,'Game ID changed');
  s.gameId=r.gameId;
  const a=s.reports;
  const build=a['game-polish'];
  if(build) for(const k of ['version','candidateSha256']) assert.equal(r[k],build[k],k+' changed, restart review');
  switch(s.phase) {
    case 'spine-baseline':
      fields(r,'spineRevision comparison objective');
      break;
    case 'game-building':
    case 'game-updating':
    case 'game-polish':
      assert.match(r.candidateSha256,/^[a-f0-9]{64}$/);
      if(s.phase==='game-updating') fields(r,'improvement');
      if(s.phase==='game-polish') {
        fields(r,'version playtest website rooftop');
        assert.equal(r.passed,true);
        r.acceptance=await reviewPass(r,base);
      }
      break;
    case 'highlight-reel':
      fields(r,'video gameplayReview');
      r.media=await probe(resolve(base,r.video));
      r.uploadKey=JSON.stringify([s.gameId,r.version,s.cycle,r.media.sha256]);
      break;
    case 'content-bank': {
      const reel=a['highlight-reel'];
      fields(r,'assetId url readback');
      assert.equal(r.destination,'Luminary Content Bank');
      assert.equal(new URL(r.url).protocol,'https:');
      assert.equal(r.uploadKey,reel.uploadKey);
      assert.equal(r.originalSha256,reel.media.sha256);
      assert.equal(r.verified,true);
      assert.equal(r.remote?.sha256,reel.media.sha256);
      assert.equal(r.remote.assetId,r.assetId);
      assert.equal(r.remote.url,r.url);
      fields(r.remote,'parentId playback');
      assert.equal(r.remote.parentId,r.bankFolderId);
      break;
    }
    case 'spine-update': {
      fields(r,'spineRevision stage gameplay complexity scenes assets commits defects');
      assert.notEqual(r.spineRevision,a['spine-baseline'].spineRevision);
      for(const k of ['assetId','url']) assert.equal(r[k],a['content-bank'][k]);
      for(const k of ['playtest','website','rooftop']) assert.equal(r[k],build[k]);
      break;
    }
    case 'spine-reconciliation': {
      const spine=a['spine-update'];
      assert(build.review||build.scopedPlay,'Missing current gameplay evidence');
      assert.equal(await reviewPass(build,dirname(build.source.evidence)),build.acceptance??'production');
      fields(r,'spineRevision comparison');
      assert.equal(r.spineRevision,spine.spineRevision);
      assert.equal(r.nextAction,spine.nextAction);
      assert.deepEqual(r.discrepancies,[]);
      for(const k of ['gameId','cycle','version','candidateSha256','assetId','url','stage','gameplay','complexity','scenes','assets','commits','defects','playtest','website','rooftop'])
        assert.deepEqual(r.actual?.[k],spine[k],'Project mismatch: '+k);
      break;
    }
  }
}
async function run(){
  assert(file && ['start','status','advance','restart'].includes(command),'Use start FILE SLUG, status FILE, advance FILE REVISION REPORT or restart FILE REVISION REASON');
  const path=resolve(file);
  if(command==='start'){
    assert(revision && /^[a-z0-9]+(-[a-z0-9]+)*$/.test(revision),'Invalid slug');
    await mkdir(dirname(path),{recursive:true});
    const initial={schema:2,game:revision,revision:0,cycle:1,phase:phases[0],reports:{},history:[],lastReport:null};
    await writeFile(path,JSON.stringify(initial),{flag:'wx'});
    return initial;
  }
  const s=JSON.parse(await readFile(path,'utf8'));
  assert(Number.isSafeInteger(s.revision)&&s.revision>=0,'Invalid revision');
  if(s.schema===undefined){
    assert(s.phase===phases[1+s.revision%3] && s.cycle===Math.floor(s.revision/3)+1,'Invalid legacy checkpoint');
    Object.assign(s,{schema:2,legacy:{...s},phase:phases[0],reports:{},history:[]});
  }
  const index=phases.indexOf(s.phase);
  assert(s.schema===2 && index>=0 && Number.isSafeInteger(s.cycle) && s.cycle>0 &&
    s.cycle===1+(s.legacy?.revision ? Math.floor(s.legacy.revision/3):0)+s.history.filter(x=>x.completed).length &&
    s.revision===(s.legacy?.revision??0)+index+s.history.reduce((n,x)=>n+Object.keys(x.reports).length+Number(!x.completed),0),'Inconsistent checkpoint');
  assert.deepEqual(Object.keys(s.reports),phases.slice(0,index));
  if(command==='status') return s;
  assert(revision===String(s.revision)&&report?.trim(),'Check revision and report');
  if(command==='restart'){
    s.history.push({cycle:s.cycle,completed:false,reason:report,reports:s.reports});
    s.reports={}; s.phase=phases[0];
  }else{
    const evidence=resolve(report);
    assert.notEqual(evidence,path);
    const content=await readFile(evidence,'utf8');
    const r=JSON.parse(content);
    await verify(s,r,dirname(evidence));
    s.lastReport={evidence,digest:createHash('sha256').update(content).digest('hex'),phase:s.phase,cycle:s.cycle};
    s.reports[s.phase]={...r,source:s.lastReport};
    if(index===phases.length-1){
      s.history.push({cycle:s.cycle++,completed:true,reports:s.reports});
      s.reports={};
    }
    s.phase=phases[(index+1)%phases.length];
  }
  s.revision++;
  const temp=path+'.'+randomUUID();
  try{
    await writeFile(temp,JSON.stringify(s),{flag:'wx'});
    await rename(temp,path);
  }finally{await rm(temp,{force:true});}
  return s;
}
(command==='evolve'?Promise.resolve().then(()=>evolve(process.argv.slice(3))):run()).then(s=>console.log(JSON.stringify(s))).catch(e=>{console.error(process.env.DEBUG?e.stack:e.message);process.exitCode=1;});
