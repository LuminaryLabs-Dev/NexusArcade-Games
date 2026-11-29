import path from 'node:path';
import { readFile, readdir, realpath, stat } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { pathToFileURL } from 'node:url';
const NATIVE_ENGINE_REF='491677d17082ef5567eb3368b629e4f5b2468bfd';

export function args(argv) {
  const result = {};
  for(let i=0;i<argv.length;i+=2){
    if(!['--repo','--game'].includes(argv[i]) || !argv[i+1] || argv[i+1].startsWith('--')) throw new Error('Use --repo <repository> --game <slug>.');
    if(result[argv[i]]) throw new Error(`Repeated argument ${argv[i]}`);
    result[argv[i]]=argv[i+1];
  }
  return result;
}
export async function contained(root, relative) {
  if(typeof relative!=='string'||path.isAbsolute(relative)||relative.split(/[\\/]/).includes('..'))throw new Error(`Unsafe relative path: ${relative}`);
  const target=await realpath(path.join(root,relative));
  if(target!==root&&!target.startsWith(root+path.sep))throw new Error(`Path leaves repository: ${relative}`);
  return target;
}
async function inventory(root, relative) {
  const start=await contained(root,relative), result=[];let total=0;
  async function visit(dir, prefix='') {
    for(const e of await readdir(dir,{withFileTypes:true})) {
      const local=path.join(prefix,e.name), full=await contained(root,path.join(relative,local));
      if(e.isSymbolicLink())throw new Error(`Symlink payload is not supported: ${local}`);
      if(e.isDirectory()) await visit(full,local);
      else if(e.isFile()){
        const size=(await stat(full)).size;total+=size;
        if(size>8*1024*1024||total>100*1024*1024||result.length>=5000)throw new Error('Payload exceeds bounded inspection budget.');
        const bytes=await readFile(full);result.push({path:local.split(path.sep).join('/'),bytes:bytes.length,sha256:createHash('sha256').update(bytes).digest('hex')});
      }
    }
  }
  await visit(start);return result.sort((a,b)=>a.path.localeCompare(b.path));
}
export async function inspectGame(repository, slug) {
  if(!repository||!slug||!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug))throw new Error('Explicit repository and safe game slug required.');
  const root=await realpath(repository);
  const metadata=JSON.parse(await readFile(await contained(root,`games/${slug}/install/game.json`),'utf8'));
  if(metadata.slug!==slug||!/^NXA-\d{6}$/.test(metadata.id))throw new Error('Game identity is invalid.');
  const source=await inventory(root,`games/${slug}/source`), build=await inventory(root,`games/${slug}/build`);
  const native=metadata.packageType==='native-scene';
  if(native){
    if(metadata.sceneFormat!=='nexusengine.configured-scene/1'||metadata.engine?.repository!=='LuminaryLabs-Dev/NexusEngine'||metadata.engine?.ref!==NATIVE_ENGINE_REF)throw new Error('Native scene metadata requires the supported format and pinned Engine revision.');
    if(!build.some(f=>f.path==='scene.json'))throw new Error('Missing build/scene.json.');
    if(build.length!==1||build[0].path!=='scene.json')throw new Error('Native scene packages currently contain only scene.json data.');
    const scene=JSON.parse(await readFile(await contained(root,`games/${slug}/build/scene.json`),'utf8'));
    if(scene.sceneFormat!==metadata.sceneFormat||scene.engine?.repository!==metadata.engine.repository||scene.engine?.ref!==NATIVE_ENGINE_REF||!scene.packet?.assembly?.nodes||!scene.packet?.meshes||!scene.packet?.materials||!scene.settings||!scene.bindings)throw new Error('scene.json is not a payload for the pinned configured-scene runtime.');
  }else if(!build.some(f=>f.path==='index.html'))throw new Error('Missing build/index.html.');
  return {schemaVersion:1,game:slug,id:metadata.id,status:metadata.status,packageType:native?'native-scene':'legacy-html',sceneFormat:native?metadata.sceneFormat:undefined,engine:native?metadata.engine:undefined,registryPending:metadata.registryPending===true,sourceBuildIdentical:JSON.stringify(source)===JSON.stringify(build),sourceFiles:source.length,buildFiles:build.length,payloadBytes:build.reduce((n,f)=>n+f.bytes,0),files:build,scope:'Structural inspection only; gameplay, browser and acceptance are not assessed.'};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(path.resolve(process.argv[1])).href){
 try{const a=args(process.argv.slice(2));console.log(JSON.stringify(await inspectGame(a['--repo'],a['--game']),null,2));}
 catch(e){console.error(e.message);process.exitCode=1;}
}
