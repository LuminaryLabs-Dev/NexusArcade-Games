import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,mkdtempSync,writeFileSync,rmSync,existsSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {session,validateScope,changed,local,sha,passes} from './scope-contract.mjs';
import {replay} from './replay-review.mjs';
import {score,weights,classify} from './quality-score.mjs';
import {progression} from './progression-audit.mjs';
import {discover} from './engine-map.mjs';
import {space,particles} from './arcade-effects.mjs';
import {production} from './gameplay-review.mjs';
import {shaderJobs,shaderReview} from './shader-evolution.mjs';
const scope=JSON.parse(readFileSync(new URL('../examples/switchyard/scope.json',import.meta.url)));
const read=f=>JSON.parse(readFileSync(f));
const tmp=t=>{const dir=mkdtempSync(join(tmpdir(),'arcade-v9-'));t.after(()=>rmSync(dir,{recursive:true,force:true}));return dir};
const run=(file,...args)=>execFileSync(process.execPath,[fileURLToPath(new URL('./'+file+'.mjs',import.meta.url)),...args],{stdio:'pipe'}).toString();

test('seven natural sessions and deliberately timed rounds',()=>{
 for(const type of ['rapid-retry','short-rounds','standard-arcade','survival','endless','campaign','sandbox'])session({...scope.session,type});
 assert.throws(()=>session({...scope.session,limitSeconds:300}));
 assert.throws(()=>session({...scope.session,forcedTimeLimit:true}));
 session({...scope.session,forcedTimeLimit:true,limitSeconds:45,timerReason:'Tide recedes'});
});
test('scope is exact and preserves identity and saves',()=>{
 validateScope(scope);assert.equal(passes.length,8);
 for(const field of [{primaryObjective:['a','b']},{strategies:scope.strategies.slice(0,1)},{pass:9},{allowedFiles:['build/*']},{allowedFiles:['source/../oops']}])assert.throws(()=>validateScope({...scope,...field}));
 const a={hash:scope.baselineSha256,operation:'update',meta:{version:scope.version},entry:{id:scope.gameId,saveNamespace:'yard'},files:new Map()};
 const b={...a,files:new Map([['build/game.nexus',Buffer.from('a')]])};
 assert.deepEqual(changed(scope,a,b),['build/game.nexus']);
 assert.throws(()=>changed(scope,a,{...b,entry:{...a.entry,saveNamespace:'lost'}}));
 b.files.set('build/index.html',Buffer.from('x'));assert.throws(()=>changed(scope,a,b),/Out of scope/);
});
test('cold loss and immediate recovery count without inferring desire',()=>{
 const attempt=(i,state)=>{const end={state,t:30,delivered:i};
  return {id:'r'+i,group:'one',strategy:'route',wallStart:i*30000,wallMs:30000,start:{delivered:0,pattern:String(i)},end,
   events:[{t:0,delivered:0},end],actions:[{key:'B',t:1,after:{t:1}}],restartMs:i?120:null,voluntaryReplay:!!i}};
 const t={kind:'automated',runs:[attempt(0,'GAME_OVER'),attempt(1,'WAVE_CLEAR')],errors:[]};
 const out=replay(scope,t);assert.equal(out.metrics.recovered,1);assert.equal(out.metrics.maxRestartMs,120);
 assert.equal(out.voluntaryReplayRate,null);assert.equal(replay(scope,{...t,kind:'human'}).voluntaryReplayRate,.5);
 assert.equal(progression(scope,t.runs).metrics.viable,1);
 t.runs[1].end.delivered=0;assert.equal(progression(scope,t.runs).metrics.viable,0);
 t.runs[1].id='r0';assert.throws(()=>replay(scope,t),/Duplicate/);
});
test('partial and synthetic evidence cannot award enjoyment or production',()=>{
 const obs={score:95,run:'one',observation:'Player restarted unprompted'},ids=new Set(['one']);
 assert.equal(score({balance:obs},ids,false).total,null);
 assert.throws(()=>score({balance:obs},new Set(),true));
 assert.throws(()=>score({enjoyment:obs},ids,false));
 assert.equal(Object.values(weights).reduce((a,b)=>a+b),100);
 const q=score(Object.fromEntries(Object.keys(weights).map(k=>[k,obs])),ids,true);
 assert.equal(q.total,95);assert.equal(q.classification,'Premium candidate');
 assert.deepEqual([0,50,65,75,85,90,95].map(classify),['Prototype','Functional','Playable','Developed','Polished','Production candidate','Premium candidate']);
 assert.throws(()=>production({kind:'automated',verdict:'PASS',quality:q}));
});
test('engine export lookup never fabricates vendor domains',t=>{
 const f=join(tmp(t),'package.json');
 writeFileSync(f,JSON.stringify({name:'nexusengine',exports:{'./domains/interaction/input':'./x'}}));
 assert.equal(discover(f).routes.filter(x=>x.entry).length,1);
 writeFileSync(f,JSON.stringify({repository:'LuminaryLabs-Dev/NexusEngine',exports:['createEngine']}));
 assert(discover(f).routes.every(x=>x.entry===null));
});
test('scale, letterboxing, deterministic pooling, expiration and reduced motion',()=>{
 const x=space({width:1200,height:720,unitsPerMetre:60}),v=x.fit(844,390);
 assert.deepEqual(v.point(422,195),{x:600,y:360});assert.equal(v.point(0,0),null);assert.equal(x.metres(1.5),90);
 const exercise=()=>{const f=particles({capacity:2,seed:7}),out=[];assert.equal(f.burst({x:0,y:0,count:100}),2);
 f.step(.1);f.draw((...a)=>out.push(a));assert.equal(out.length,2);
 f.step(1);f.draw(()=>assert.fail());f.reduce(true);assert.equal(f.burst({x:0,y:0}),0);return out};
 assert.deepEqual(exercise(),exercise());
});
test('separate shader jobs reject regressions and mismatched captures',()=>{
 const jobs=shaderJobs(['build/a.frag','build/b.frag']);assert.notEqual(jobs[0].worker,jobs[1].worker);
 assert.throws(()=>shaderJobs(['a','a']));
 const comparison={device:'mobile',scene:'yard',resolution:'1080p',camera:'still',quality:'high',sampleFrames:120};
 const data={before:{...comparison,image:'x',gpuP95ms:3},after:{...comparison,image:'y',gpuP95ms:2},x:'before',y:'after'};
 const r={...jobs[0],...comparison,guide:'guide',lumina:'review',borg:'review',fallback:'kept',bindings:'kept',fidelity:'clear rails',before:'before',after:'after',independentFidelityPass:true};
 const check=()=>shaderReview(jobs[0],r,key=>Buffer.from(JSON.stringify(data[key])));
 check();data.after.gpuP95ms=4;assert.throws(check);data.after.camera='other';assert.throws(check);
});
test('short prompt seed is isolated, provisional and resumable',t=>{
 const dir=tmp(t),one=JSON.parse(run('new-game',dir)),two=JSON.parse(run('new-game',dir));
 assert.notEqual(one.id,two.id);assert.equal(read(join(one.dir,'state.json')).game,one.slug);
 assert.equal(read(join(one.dir,'Spine.json')).session.forcedTimeLimit,false);
 assert.equal(read(join(one.dir,'candidate/game/install/game.json')).registryPending,true);
 assert(existsSync(join(one.dir,'candidate/game/build/src/arcade-effects.mjs')));
 assert.throws(()=>local(one.dir,'../other'));assert.throws(()=>run('product-loop','evolve','init',one.dir,'scope.draft.json'));
});
test('collection cannot skip games or repeat a completed pass',t=>{
 const dir=tmp(t),f=join(dir,'queue.json'),index=join(dir,'index.json');
 writeFileSync(index,JSON.stringify({games:[{id:scope.gameId,slug:scope.game}]}));
 run('pilot','init',f,index);run('pilot','start',f,scope.game);
 assert.throws(()=>run('pilot','next-pass',f));assert.throws(()=>run('pilot','start',f,scope.game));
 const q=read(f);q.jobs[0].phase='done';writeFileSync(f,JSON.stringify(q));
 assert.match(run('pilot','next-pass',f),/Pass 2/);assert.equal(read(f).history.length,1);
});

test('a functional release cannot satisfy pass eight or mix both verdicts',async()=>{
 const {reviewPass}=await import('./production-review.mjs');
 await assert.rejects(reviewPass({pass:8,scopedPlay:{evolution:'unused'}},'.'),/Final pass/);
 await assert.rejects(reviewPass({pass:1,scopedPlay:{},review:{}},'.'),/one review mode/);
});
