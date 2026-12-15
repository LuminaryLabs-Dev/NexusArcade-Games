import {suggest} from './trial-identities.mjs';
// Prepare an isolated instruction root. This command never dispatches a model.
import {mkdir,writeFile,realpath,readFile} from 'node:fs/promises';
import {resolve,dirname,join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const [folder,assignment]=process.argv.slice(2);
assert(folder&&assignment,'Use trial.mjs NEW_TRIAL_DIR AUTHORIZED_ASSIGNMENT.json');
const root=await realpath(resolve(dirname(fileURLToPath(import.meta.url)),'..'));
const dir=resolve(folder),record=await realpath(assignment);
const packet=JSON.parse(await readFile(record));
const prompt='Use [@Nexus Arcade Kit](plugin://nexus-arcade-kit@personal) to make a new game';
assert.equal(packet.scope,dir);
assert(['gpt-6-luna','gpt-6.3-astra'].includes(packet.model));
assert.equal(packet.state,'prepared');
assert([prompt,'Make a new game with [@Nexus Arcade Kit](plugin://nexus-arcade-kit@personal)','Make a new game with @Nexus Arcade Kit'].includes(packet.prompt));
assert(packet.authority&&packet.limits&&packet.criteria?.length);
const router=join(root,'skills/nexus-arcade-kit/SKILL.md');
const digest=createHash('sha256').update(await readFile(router)).digest('hex');
await mkdir(dir);
assert.equal(await realpath(dir),dir);
const id=await suggest(dir,dirname(dir));
await writeFile(join(dir,'trial-id.json'),JSON.stringify({id,provisional:true}),{flag:'wx'});
const spine={schema:1,recordType:'working-spine',trialProtocol:1,revision:0,
 identity:{id,provisional:true},stage:'seeded',intent:'',decision:'',originality:'',
 ownership:'Local trial only. Parent owns integration.',sourcePins:{routerSha256:digest},
 candidateSha256:null,observations:[],nextTest:'Compare prior designs and write the player decision before assembly.'};
await writeFile(join(dir,'Spine.json'),JSON.stringify(spine,null,2)+'\n',{flag:'wx'});
const saved=JSON.parse(await readFile(join(dir,'Spine.json'),'utf8'));
assert.deepEqual(saved,spine);
await writeFile(join(dir,'AGENTS.md'),[
 '# Arcade worker trial',
 'Spine.json is seeded. Update it in place. Record differences from recent trials, the player decision and recovery. Run scripts/trial-review.mjs HERE BUNDLE after updating it. Report every gap.',
 'Keep files for packing in candidate/game and candidate/submission.json, outside the trial administration files.',
 'You are the assigned worker. The parent selects and checks the model. Never look for a second model. Build the complete playable package before testing. Return the files even if a player or browser is unavailable. Report missing runtime proof separately.',
 'Before assembly, read the originality check in references/new-game.md. A forked rolling platform course already appears repeatedly. Keep your unique core mechanic, implementing a complete natural session with a reason to replay when the generic console is insufficient. Return native gaps separately.',
 'For a jump route include routes.json at the trial root. Follow the kit replay examples and preserve inputs even if local browser launch fails.',
 'The pinned player URL is in scripts/preview.mjs in the Arcade Kit. Check work/campaign/native-player.mjs under the project root for a local copy. Use scripts/production.test.mjs and scripts/native-primitives.mjs as implementation references. Keep browser or network failures separate from local deterministic checks.',

 'The local Nexus Arcade Kit router is '+router+'. Read it and references/new-game.md before designing.',
 'Read assignment '+record+'. Use Coordination Kit worker-protocol. Honor explicit user model and one-line trial overrides.',
 'Use '+id+' only as a trial placeholder after checking inventory. Do not allocate a permanent number. Supply --trials plus this directory to handoff.mjs.',
 'Use this directory as the isolated trial root. Keep all new files here. No outside writes, cloning, delegation, uploads or publishing.',
 'Use existing project evidence read-only. Project root for fixtures is '+process.cwd()+'.',
 'Return candidate, working Spine, verification evidence and concrete limitations to the parent for review.'
].join('\n')+'\n',{flag:'wx'});
console.log(JSON.stringify({dir,router,digest,prompt:packet.prompt,model:packet.model}));
