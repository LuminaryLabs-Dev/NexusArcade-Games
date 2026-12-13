import {validateInterface} from './interface.mjs';
// Builder-side v1 proposal. Keep this adapter aligned with the host's pinned decoder.
export function projectEntry(metadata, paths) {
  if (metadata.project !== undefined) return packagePath(metadata.project, '.nexus');
  return paths.has('game.nexus') ? 'game.nexus' : null;
}

function packagePath(value, suffix = '') {
  if (typeof value !== 'string' || !value.endsWith(suffix) ||
      /[\\:%?#\x00-\x1f]/.test(value) || value.split('/').some(p => !p || p.startsWith('.')))
    throw Error('Expected a package-relative file path: ' + value);
  return value;
}

function strings(items, label) {
  if (!Array.isArray(items) || items.some(item => typeof item !== 'string' || !item.trim()) ||
      new Set(items).size !== items.length) throw Error('Invalid ' + label);
  return items;
}

export function inspectPackage(metadata, paths, readProject) {
  const project = projectEntry(metadata, paths);
  if (!project) {
    if(metadata.entry!==undefined && metadata.entry!=='index.html') throw Error('Missing or unsupported game entry');
    if (!paths.has('index.html')) throw Error('Missing Nexus project or legacy build/index.html.');
    return {format:'legacy-html', entry:'index.html'};
  }
  if (!paths.has(project)) throw Error('Missing project entry: '+project);
  const descriptor = JSON.parse(readProject(project));
  if (descriptor.schemaVersion !== 1 || descriptor.id !== metadata.id ||
      typeof descriptor.version !== 'string' || !descriptor.version.trim() ||
      descriptor.version !== metadata.version) throw Error('Nexus project version or game identity mismatch.');
  const scenes = strings(descriptor.scenes, 'scene paths');
  if (!scenes.includes(descriptor.startScene)) throw Error('Starting scene must be listed in scenes.');
  for (const file of [...scenes,...strings(descriptor.assets,'asset paths')]) {
    if (!paths.has(packagePath(file)) || file === project) throw Error('Missing packaged scene or asset: '+file);
  }
  const inputActions = strings(descriptor.inputActions, 'input actions');
  if (!inputActions.length || typeof descriptor.saveNamespace !== 'string' || !descriptor.saveNamespace.trim())
    throw Error('Declare input actions and the existing save namespace.');
  const requiredCapabilities = strings(descriptor.requiredCapabilities, 'requested capabilities');
  if (descriptor.generation !== undefined) {
    const generation = descriptor.generation;
    if (!generation || !paths.has(packagePath(generation.recipe)) ||
        typeof generation.generatorRevision !== 'string' || !generation.generatorRevision.trim() ||
        !(Number.isSafeInteger(generation.seed) || (typeof generation.seed === 'string' && generation.seed.length)))
      throw Error('Generated worlds require a packaged recipe, generator revision and seed.');
  }
  if(requiredCapabilities[0]==='arcade-interface-v1'){
    if(project!=='game.nexus')throw Error('Expected game.nexus');
    const scene=JSON.parse(readProject('main.scene.json'));
    const files=validateInterface(metadata,descriptor,scene);
    return {format:'nexus-project',runtime:'arcade-interface-v1',entry:project,startScene:descriptor.startScene,inputActions,saveNamespace:descriptor.saveNamespace,requiredCapabilities,files,htmlFallback:false,requiresPlayerApproval:true};
  }
  configured(metadata,project,descriptor,readProject);
  return {engineRef,format:'nexus-project',entry:project,startScene:descriptor.startScene,
    inputActions,saveNamespace:descriptor.saveNamespace,requiredCapabilities,htmlFallback:paths.has('index.html')};
}

// Games/scripts/game-entry.mjs at c00c2dce1e74f1055b9ece5824abaeb05095ab67.
// Pin drift requires a coordinated decoder review, never implicit conversion.
export const engineRef='491677d17082ef5567eb3368b629e4f5b2468bfd';
function configured(metadata, project, descriptor, readProject) {
  if (metadata.entry!=='game.nexus'||project!=='game.nexus'||metadata.source)
    throw Error('Native installs require entry game.nexus and a local build');
  if (metadata.offlineSessionDigest!==undefined)
    throw Error('Offline sessions require the Games offline-session validator');
  const caps=descriptor.requiredCapabilities;
  if(caps.length!==1||caps[0]!=='configured-scene')
    throw Error('Expected configured-scene capability at the current console pin');
  for(const path of descriptor.scenes){
    if(!/^[a-zA-Z0-9_-]+(?:\/[a-zA-Z0-9_-]+)*\.json$/.test(path))
      throw Error('Unsupported scene path: '+path);
    const s=JSON.parse(readProject(path));
    if(s?.sceneFormat!=='nexusengine.configured-scene/1'||
       s.engine?.repository!=='LuminaryLabs-Dev/NexusEngine'||s.engine.ref!==engineRef)
      throw Error('Configured scene format or NexusEngine pin mismatch in '+path);
    if(!s.settings||!Array.isArray(s.packet?.assembly?.nodes)||!s.packet.assembly.nodes.length)
      throw Error('Missing evaluated scene or settings: '+path);
    const tree=s.composition;
    if(tree?.schema!=='nexusengine.composition-tree/1' || !Array.isArray(tree.nodes) ||
       !tree.rootNodeId || !tree.nodes.some(n=>n?.id===tree.rootNodeId) ||
       !/^sha256:[0-9a-f]{64}$/.test(tree.registryHash||''))
      throw Error('Missing Engine composition tree or root in '+path+'. Use a compatible pinned composition, then verify it with the native player.');
    const ids=new Set(s.packet.assembly.nodes.map(n=>n.id));
    if(ids.size!==s.packet.assembly.nodes.length)throw Error('Duplicate node in '+path);
    const players=new Set();
    let available=0;
    for(const [id,b] of Object.entries(s.bindings??{})){
      if(!ids.has(id))throw Error('Orphan binding '+id);
      if(b.collectible&&Number.isFinite(b.points))available+=Math.max(0,b.points);
      if(!b.player)continue;
      if(!ids.has(b.characterId)||!b.playerId||players.has(b.playerId))
        throw Error('Invalid player binding '+id+' in '+path);
      players.add(b.playerId);
    }
    checkFinishBounds(s,path);
    if(['proximity','pointer'].includes(s.settings.mode)&&s.settings.goal>available)
      throw Error('Unreachable goal in '+path+': '+s.settings.goal+' required, '+available+' collectible points available');
  }
}

// Reject a provably disjoint gate only for the pinned rolling-player contract.
// Rotated, parented, animated or non-unit meshes need a native route replay.
function checkFinishBounds(s,path) {
  const {mode,bounds,rolling}=s.settings;
  if(mode!=='proximity'||!rolling||!Number.isFinite(bounds)||bounds<=0)return;
  const nodes=s.packet.assembly.nodes, binding=n=>s.bindings?.[n.id];
  const players=nodes.filter(n=>binding(n)?.player), gates=nodes.filter(n=>binding(n)?.finish);
  if(players.length!==1||!gates.length||binding(players[0]).characterId!==players[0].id)return;
  const fits=(a,v)=>a?.length===v.length&&v.every((x,j)=>a[j]===x);
  const vector=a=>Array.isArray(a)&&a.length===3&&a.every(Number.isFinite);
  function simple(n) {
    const t=n.transform,b=s.packet.meshes?.find?.(m=>m.id===n.meshId)?.bounds;
    return !n.parent&&!n.animationIds?.length&&!n.rigId&&!n.skinId&&!n.shapeId&&
      fits(t?.rotation,[0,0,0,1])&&vector(t.translation)&&
      vector(t.scale)&&t.scale.every(x=>x>0)&&fits(b?.min,[-.5,-.5,-.5])&&fits(b?.max,[.5,.5,.5]);
  }
  if(![...players,...gates].every(n=>simple(n)&&!binding(n).movingPlatform))return;
  const radius=Math.max(...players[0].transform.scale)/2;
  if(gates.every(({transform:t})=>[0,2].some(j=>
    Math.abs(t.translation[j])>bounds+t.scale[j]/2+radius+1e-6)))
    throw Error('Finish outside playable bounds in '+path+'. Move the gate or expand bounds, then replay a winning route.');

  // Ignore horizontal gaps and allow a full additional radius of clearance.
  // Only reject a mandatory gate above every possible landing from this spawn.
  // The pinned player uses ocean for the background. It does not change jump physics.
  const {gravity,jumpSpeed,jumping}=s.settings;
  if(!jumping||![gravity,jumpSpeed].every(x=>Number.isFinite(x)&&x>0))return;
  const platforms=nodes.filter(n=>binding(n)?.collider);
  if(!platforms.length||nodes.some(n=>binding(n)?.checkpoint&&!binding(n)?.collider))return;
  if(platforms.some(n=>!simple(n)||(binding(n).movingPlatform&&binding(n).travel?.[1]!==0)))return;
  const rise=jumpSpeed**2/(2*gravity);
  let feet=players[0].transform.translation[1]-radius;
  if(!Number.isFinite(feet)||!players[0].transform.scale.every(v=>v===radius*2))return;
  const tops=platforms.map(n=>n.transform.translation[1]+n.transform.scale[1]/2).sort((a,b)=>a-b);
  for(const h of tops){
    if(h>feet+rise+radius+1e-6)break;
    feet=Math.max(feet,h);
  }
  if(gates.every(({transform:t})=>t.translation[1]-t.scale[1]/2>feet+rise+3*radius+1e-6))
    throw Error('Finish above reachable platforms in '+path+'. Check jump height and replay each route in the native player.');
}
