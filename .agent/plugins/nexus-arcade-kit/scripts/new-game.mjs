// One local creation route for a fresh agent. No network access, signing or registration.
import {mkdirSync,mkdtempSync,writeFileSync,copyFileSync,readFileSync} from 'node:fs';
import {join,resolve,dirname,basename} from 'node:path';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';
import {suggest} from './trial-identities.mjs';
import {discover} from './engine-map.mjs';
const kit=dirname(fileURLToPath(import.meta.url));
const parent=resolve(process.argv[2]||'work/nexus-arcade/trials');
const engine=discover(process.argv[3]);mkdirSync(parent,{recursive:true});
const dir=mkdtempSync(join(parent,'arcade-'));
const id=await suggest(dir,parent),slug=basename(dir).toLowerCase();
const save=(file,v)=>writeFileSync(join(dir,file),typeof v==='string'?v:JSON.stringify(v,null,2)+'\n',{flag:'wx'});
const identity={id,slug,provisional:true};
save('trial-id.json',identity);
save('Spine.json',{schema:2,recordType:'working-spine',stage:'seeded',identity,game:slug,gameId:id,revision:0,candidateSha256:null,
 intent:'',decision:'',originality:'',observations:[],primaryObjective:null,
 gameplay:{coreMechanics:[],strategies:[],synergies:[],progression:[],replayDrivers:[]},
 session:{type:null,expectedEngagementMinutes:5,forcedTimeLimit:false},quality:{},evidence:{},evolution:{currentPass:1},
 nextTest:'Choose a distinctive spatial action. Record the first decision, a natural ending, immediate replay and an alternative strategy.'});
save('domains.json',engine);
const files=['game.nexus','main.scene.json','src/game.mjs','src/arcade-effects.mjs'];
save('scope.draft.json',{game:slug,gameId:id,version:'0.1.0',baselineSha256:null,pass:1,role:'gameplay',worker:'author',
 scope:'One playable original game',creativeIntent:'',primaryObjective:'',weakness:'New game',plan:'',
 implement:[],playerExperience:[],preserve:['NexusEngine ownership','Host contracts'],exclude:['Registry writes','Host changes'],
 allowedFiles:['install/game.json',...files.flatMap(f=>['build/'+f,'source/'+f])],
 session:{type:null,expectedEngagementMinutes:5,forcedTimeLimit:false,naturalEnding:'',restartBehavior:'',continueReason:''},
 spatial:{"source":"new","unit":"","scaleReference":"","dimension":"","spatialDecision":"","tradeoff":"","input":"","state":"","stateKey":"","benefit":"","direction":"higher","controlRun":"","spatialRun":"","minTravel":null,"minimumGain":null,"anchors":{"objective":"","status":"","control":"","recovery":""}},
 strategies:[],progressKey:'score',outcomes:{success:['won'],failure:['lost']},
 acceptance:[{metric:'metrics.viable',op:'>=',value:2,reason:'Two strategies that advance the same objective'}]});
for(const layer of ['build','source']){
 const to=join(dir,'candidate/game',layer,'src');mkdirSync(to,{recursive:true});
 copyFileSync(join(kit,'arcade-effects.mjs'),join(to,'arcade-effects.mjs'));
}
mkdirSync(join(dir,'candidate/game/install'));
save('candidate/game/install/game.json',{id,slug,registryPending:true,entry:'game.nexus',version:'0.1.0',title:'',controls:[]});
save('candidate/submission.json',{schemaVersion:1,operation:'add',brief:'',requirements:{mirrorSource:true,minScenes:1,requiredFiles:['build/game.nexus','build/main.scene.json']}});
execFileSync(process.execPath,[join(kit,'product-loop.mjs'),'start',join(dir,'state.json'),slug]);
save('AGENTS.md',[
 '# Local arcade game',
 'Use the installed Nexus Arcade Kit. Read references/new-game.md, references/evolution.md, references/spatial-evolution.md and domains.json. Work only in this trial.',
 'Choose an original premise against recent games. Use one objective, two strategies and a consequence that changes the next decision.',
 'Fill the working Spine and scope draft, include every required asset, approve the scope before coding. Keep the provisional slug consistent.',
 'Make position or height change an outcome. Put all visible game UI in the scene. Verify conversion, depth and consolidation. Track physical VR independently.',
 'Build the playable 3D game in candidate/game. Run the actual player and retry. Pack, assemble, inspect and review the exact build. Record gaps and return the candidate.',
 'Never publish a trial, claim human enjoyment from bots or count setup as a playable game.'
].join('\n')+'\n');
const spine=JSON.parse(readFileSync(join(dir,'Spine.json')));
console.log(JSON.stringify({dir,id,slug,stage:spine.stage,next:spine.nextTest}));
