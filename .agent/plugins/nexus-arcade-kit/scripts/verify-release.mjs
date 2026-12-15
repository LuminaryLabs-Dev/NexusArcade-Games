// Read-only release verification. Browser and headset observations are separate gates.
import {createHash} from 'node:crypto';
import {protectedPath} from './game-path-policy.mjs';

const slug = process.argv[2];
if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug ?? '')) throw Error('Use verify-release.mjs <game-slug>');
const repo = 'LuminaryLabs-Dev/NexusArcade-Games';
const sha = /^[0-9a-f]{40}$/;
const cdn = 'https://cdn.jsdelivr.net/gh/';
async function fetchBytes(url) {
  const response = await fetch(url, {redirect:'error', signal:AbortSignal.timeout(25000)});
  if (!response.ok) throw Error(response.status + ' ' + url);
  return Buffer.from(await response.arrayBuffer());
}
const json = async url => JSON.parse(await fetchBytes(url));
const pointer = await json('https://raw.githubusercontent.com/' + repo + '/main/registry/latest.json');
if (pointer.schemaVersion !== 1 || !sha.test(pointer.ref) || pointer.indexPath !== 'registry/index.json') {
  throw Error('Unexpected registry pointer');
}
const base = cdn + repo + '@' + pointer.ref + '/';
const index = await json(base + pointer.indexPath);
const matches = index.games.filter(game => game.slug === slug);
if (index.schemaVersion !== 1 || index.registryVersion !== pointer.registryVersion || matches.length !== 1) {
  throw Error('Check registry version and game identity');
}
const [game] = matches;
if (!/^NXA-\d{6}$/.test(game.id) || game.manifestPath !== 'registry/games/' + game.id + '.json') {
  throw Error('Unexpected manifest path');
}
const manifest = await json(base + game.manifestPath);
const {source, files, entry} = manifest;
if (manifest.schemaVersion !== 1 || manifest.id !== game.id || manifest.version !== game.version ||
    manifest.slug !== slug || entry !== (game.entry ?? 'index.html') || !sha.test(source.ref) ||
    source.repository !== repo || source.basePath !== 'games/' + slug + '/build') {
  throw Error('Check local game source, identity and entry');
}
const seen = new Set(), content=new Map();
let bytes = 0;
for (const file of files) {
  const name = file.path;
  if (seen.has(name) || name.split('/').some(p => !p || p.startsWith('.')) ||
      /[\\%?#:\x00-\x1f]/.test(name) || protectedPath(name)) throw Error('Unexpected path: ' + name);
  seen.add(name);
  const url = cdn + repo + '@' + source.ref + '/' + source.basePath + '/' + name.split('/').map(encodeURIComponent).join('/');
  const data = await fetchBytes(url);
  if (data.length !== file.bytes || createHash('sha256').update(data).digest('hex') !== file.sha256) {
    throw Error('Integrity failure: ' + name);
  }
  if(entry==='game.nexus' && (name===entry || name.endsWith('.json')))content.set(name,data);
  bytes += data.length;
}
if (!seen.has(entry)) throw Error('Missing entry');
const {inspectPackage}=await import('./project-package.mjs');
const runtime=inspectPackage(game,seen,name=>content.get(name));
let interfaceApproval;
if(runtime.runtime==='arcade-interface-v1'){
  const d=JSON.parse(content.get('game.nexus'));
  if(Object.hasOwn(d,'releaseSignature')){
    const {verifyRelease}=await import('./package-player.mjs');
    if(!await verifyRelease(slug,d,files))throw Error('Invalid player signature for '+slug);
    interfaceApproval='verified-signature';
  }else{
    // Legacy byte grants are enforced at launch by the pinned host.
    interfaceApproval='unsigned-check-host-grant';
  }
}
console.log(JSON.stringify({runtime,interfaceApproval,
  slug, id: game.id, version: game.version, registry: pointer.ref, source: source.ref,
  files: seen.size, bytes, integrity: 'PASS', entry,
  website: 'https://luminarylabs.dev/nexus-arcade/?game=' + slug + '#library',
  cabinet: 'https://luminarylabs-dev.github.io/NexusArcade-VR/',
  playtests: 'NOT RUN'
}, null, 2));
