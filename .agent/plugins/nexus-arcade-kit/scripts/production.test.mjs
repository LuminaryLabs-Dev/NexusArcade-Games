import {test} from 'node:test';
import assert from 'node:assert/strict';
import {inspectPackage,engineRef} from './project-package.mjs';
import {review} from './production-review.mjs';
import {createHash} from 'node:crypto';
import {mkdtemp,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
const hash=b=>createHash('sha256').update(b).digest('hex');
const meta={id:'NXA-999721',title:'Pilot',slug:'pilot',entry:'game.nexus',version:'0.1.0',registryPending:true};
const d={...meta,schemaVersion:1,scenes:['scene.json'],startScene:'scene.json',inputActions:['jump'],saveNamespace:'pilot',assets:[],requiredCapabilities:['configured-scene']};
const scene={composition:{schema:'nexusengine.composition-tree/1',registryHash:'sha256:'+'a'.repeat(64),rootNodeId:'root',nodes:[{id:'root'}]},sceneFormat:'nexusengine.configured-scene/1',engine:{ref:engineRef,repository:'LuminaryLabs-Dev/NexusEngine'},packet:{assembly:{nodes:[{id:'pilot'}]}},settings:{seconds:45},bindings:{pilot:{player:true,characterId:'pilot',playerId:'p'}}};
const check=(s=scene,m=meta,g=d)=>inspectPackage(m,new Set(['game.nexus','scene.json']),p=>JSON.stringify(p==='game.nexus'?g:s));
test('actual configured-scene contract and legacy HTML',()=>{
 for(const composition of [undefined,{schema:'nexusengine.composition/1'},{...scene.composition,nodes:[]}])
   assert.throws(()=>check({...scene,composition}),/Missing Engine composition tree/);
 assert.equal(check().engineRef,engineRef);
 assert.throws(()=>check({...scene,settings:{goal:11,mode:'proximity'}}),/Unreachable goal/);
 assert.equal(inspectPackage({},new Set(['index.html'])).format,'legacy-html');
 assert.throws(()=>check(scene,{...meta,entry:'index.html'}));
 assert.throws(()=>check(scene,meta,{...d,requiredCapabilities:[]}));
 assert.throws(()=>check({...scene,engine:{...scene.engine,ref:'main'}}));
 assert.throws(()=>check({...scene,bindings:{pilot:{player:true,playerId:'p',characterId:'stale'}}}),/Invalid player/);
});
test('publication needs live discovery, all cabinets, matched source and bytes',async t=>{
 const dir=await mkdtemp(path.join(tmpdir(),'arcade-review-'));
 t.after(()=>rm(dir,{recursive:true,force:true}));
 const files=['install/game.json','source/author.json','build/game.nexus','build/scene.json'].map((path,i)=>({path,text:JSON.stringify([meta,scene,d,scene][i])}));
 const bytes=JSON.stringify({schemaVersion:1,operation:'add',brief:'Test',files});
 await writeFile(path.join(dir,'bundle'),bytes);
 const payload=hash(JSON.stringify(files.slice(2).map(f=>[f.path.slice(6),hash(f.text)])));
 const r={candidateSha256:hash(bytes),version:meta.version,gameId:meta.id,game:meta.slug,cycle:1};
 const q=r.review={...r,engine:engineRef,bundle:'bundle',discovery:'public',publishable:true,original:true,threeDimensional:true,tests:{},blockers:[],payload,websitePayload:payload,session:{type:'short-rounds',expectedEngagementMinutes:5,forcedTimeLimit:false,naturalEnding:'Finish',restartBehavior:'Replay',continueReason:'Higher route'},expectedCabinets:['a','b'],cabinets:['a','b'].map(id=>({id,play:'fixture',payload,passed:true}))};
 for(const k of ['consumer','websiteCommit','rooftopCommit','source'])q[k]='a'.repeat(40);
 for(const k of 'lock provider rollback intent core kit rules host publicApi saveCompatibility visual interaction accessibility performance audio reviewer deviations'.split(' '))q[k]='fixture';
 for(const k of 'start choice failure recovery win replay close reopen headset isolation pacing restart progression mastery settings results identity independentReview'.split(' '))q.tests[k]='fixture';
 await assert.rejects(review(r,dir),/Gameplay review workspace/);
 for(const bad of [{discovery:'isolated'},{cabinets:q.cabinets.slice(1)},{websitePayload:'wrong'},{tests:{}},{version:'other'},{session:{type:'unknown'}},{blockers:['unverified']}])
   await assert.rejects(review({...r,review:{...q,...bad}},dir));
 await writeFile(path.join(dir,'bundle'),bytes+' ');
 await assert.rejects(review(r,dir),/Bundle changed/);
});

test('rolling rescue needs at least one reachable gate, including edge contact',()=>{
 const node=(id,z,scale)=>({id,meshId:'unit',transform:{translation:[0,1,z],rotation:[0,0,0,1],scale}});
 const gate=node('finish',-20,[1.5,2,1]);
 const s={...scene,settings:{mode:'proximity',bounds:19,rolling:true},
  packet:{assembly:{nodes:[node('pilot',13,[.9,.9,.9]),gate]},
   meshes:[{id:'unit',bounds:{min:[-.5,-.5,-.5],max:[.5,.5,.5]}}]},
  bindings:{...scene.bindings,finish:{finish:true}}};
 assert.throws(()=>check(s),/Finish outside playable bounds/);
 for(const bounds of [19.05,24])check({...s,settings:{...s.settings,bounds}});
 check({...s,bindings:{...s.bindings,finish:{finish:true,movingPlatform:true}}});
 gate.transform.translation=[20.21,1,0];
 assert.throws(()=>check(s),/Finish outside playable bounds/);
 s.packet.assembly.nodes.push(node('other',8,[1,1,1]));
 s.bindings.other={finish:true};
 check(s);
});

test('a vertical gap can cut off both branches even when score and bounds pass',()=>{
 const node=(id,y,h)=>({id,meshId:'unit',transform:{translation:[0,y,0],rotation:[0,0,0,1],scale:[1,h,1]}});
 const nodes=[node('pilot',1,.9),node('launch',.2,.7),node('ledge',2.7,.7),node('finish',6,1)];
 nodes[0].transform.scale=[.9,.9,.9];
 const s={...scene,settings:{mode:'proximity',rolling:true,bounds:24,jumping:true,gravity:18,jumpSpeed:7},
  packet:{assembly:{nodes},meshes:[{id:'unit',bounds:{min:[-.5,-.5,-.5],max:[.5,.5,.5]}}]},
  bindings:{...scene.bindings,launch:{collider:true},ledge:{collider:true,movingPlatform:true,travel:[1,0,0]},finish:{finish:true,collider:true}}};
 assert.throws(()=>check(s),/above reachable platforms/);
 const sea={...s,settings:{...s.settings,ocean:true}};
 assert.throws(()=>check(sea),/above reachable platforms/);
 check({...sea,settings:{...sea.settings,jumpSpeed:13.4}});
 check({...s,settings:{...s.settings,jumpSpeed:12.4}});
 s.bindings.ledge.travel=[0,3,0];check(s);
});
