import { build } from 'esbuild';
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

const PIN = '491677d17082ef5567eb3368b629e4f5b2468bfd';
const THREE = '0.186.1';
const output = path.resolve(process.argv[2] || '../Website/nexus-arcade/native');
const localRoot = process.env.NEXUS_ENGINE_SOURCE_ROOT ? path.resolve(process.env.NEXUS_ENGINE_SOURCE_ROOT) : null;
if (localRoot) {
  const checkedOutRef = execFileSync('git', ['-C', localRoot, 'rev-parse', 'HEAD'], { encoding: 'utf8' }).trim();
  if (checkedOutRef !== PIN) throw new Error(`NEXUS_ENGINE_SOURCE_ROOT must be the exact immutable Engine revision ${PIN}; got ${checkedOutRef}`);
}
const base = `https://raw.githubusercontent.com/LuminaryLabs-Dev/NexusEngine/${PIN}/`;
const threeSourceUrl = `https://cdn.jsdelivr.net/npm/three@${THREE}/build/three.module.js`;
const pkg = localRoot ? JSON.parse(await readFile(path.join(localRoot, 'package.json'), 'utf8')) : await (async () => {
  const response = await fetch(`${base}package.json`);
  if (!response.ok) throw new Error(`Pinned Engine package metadata unavailable: HTTP ${response.status}`);
  return response.json();
})();
const packageMap = Object.fromEntries(Object.entries(pkg.exports).filter(([, v]) => typeof v === 'string').map(([k, v]) => [k === '.' ? 'nexusengine' : `nexusengine/${k.slice(2)}`, new URL(v, base).href]));
packageMap.three = threeSourceUrl;
const sources = {};
async function source(url) {
  if (localRoot && url.startsWith(`https://cdn.jsdelivr.net/npm/three@${THREE}/`)) {
    const relative = decodeURIComponent(new URL(url).pathname.split(`/three@${THREE}/`)[1]);
    const bytes = await readFile(path.resolve(path.dirname(fileURLToPath(import.meta.url)), `../node_modules/three/${relative}`));
    sources[url] = { bytes: bytes.byteLength, sha256: createHash('sha256').update(bytes).digest('hex') };
    return bytes.toString('utf8');
  }
  if (localRoot && url === `https://cdn.jsdelivr.net/npm/three@${THREE}/LICENSE`) {
    const bytes = await readFile(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../node_modules/three/LICENSE'));
    sources[url] = { bytes: bytes.byteLength, sha256: createHash('sha256').update(bytes).digest('hex') };
    return bytes.toString('utf8');
  }
  if (localRoot && url.startsWith(base)) {
    const relative = decodeURIComponent(new URL(url).pathname.slice(new URL(base).pathname.length));
    const target = path.resolve(localRoot, relative);
    if (!target.startsWith(`${localRoot}${path.sep}`)) throw new Error(`Pinned source escaped source root: ${url}`);
    const bytes = await readFile(target);
    sources[url] = { bytes: bytes.byteLength, sha256: createHash('sha256').update(bytes).digest('hex') };
    return bytes.toString('utf8');
  }
  if (localRoot && url.startsWith('file:')) {
    const bytes = await readFile(fileURLToPath(url));
    sources[url] = { bytes: bytes.byteLength, sha256: createHash('sha256').update(bytes).digest('hex') };
    return bytes.toString('utf8');
  }
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Pinned source unavailable: HTTP ${response.status} ${url}`);
  const contents = await response.text();
  sources[url] = { bytes: Buffer.byteLength(contents), sha256: createHash('sha256').update(contents).digest('hex') };
  return contents;
}
const plugin = { name: 'immutable-engine-source', setup(buildContext) {
  buildContext.onResolve({ filter: /.*/ }, args => {
    const url = packageMap[args.path] || (args.path.startsWith('.') ? new URL(args.path, args.importer).href : args.path.startsWith('https:') ? args.path : null);
    if (!url) throw new Error(`Unmapped import ${args.path} from ${args.importer}`);
    return { path: url, namespace: 'pinned-http' };
  });
  buildContext.onLoad({ filter: /.*/, namespace: 'pinned-http' }, async args => ({ contents: await source(args.path), loader: args.path.endsWith('.json') ? 'json' : 'js' }));
} };
const entry = `
export { mountGame, gameMessage } from 'nexusengine/kits/simulation/configured-scene-runtime/browser';
export { createSceneRuntime } from 'nexusengine/kits/simulation/configured-scene-runtime';
export const ENGINE_PIN = '${PIN}';
export const SCENE_FORMAT = 'nexusengine.configured-scene/1';
`;
await mkdir(output, { recursive: true });
await build({ stdin: { contents: entry, sourcefile: 'nexus-arcade-native-runtime.mjs' }, plugins: [plugin], bundle: true, format: 'esm', platform: 'browser', target: 'es2022', minify: true, legalComments: 'inline', outfile: path.join(output, `engine-${PIN}.mjs`) });
const engineLicense = await source(`${base}LICENSE`);
const threeLicenseUrl = `https://cdn.jsdelivr.net/npm/three@${THREE}/LICENSE`;
const threeLicense = await source(threeLicenseUrl);
const bundlePath = path.join(output, `engine-${PIN}.mjs`);
const bundleBytes = await readFile(bundlePath);
await writeFile(path.join(output, 'THIRD-PARTY-LICENSES.txt'), `NexusEngine ${PIN}\n${engineLicense}\n\nThree.js ${THREE}\n${threeLicense}\n`);
const licenseBytes = await readFile(path.join(output, 'THIRD-PARTY-LICENSES.txt'));
await writeFile(path.join(output, 'provenance.json'), `${JSON.stringify({ schemaVersion: 1, engine: { repository: 'LuminaryLabs-Dev/NexusEngine', ref: PIN, packageVersion: pkg.version }, adapter: 'kits/simulation/configured-scene-runtime-kit/browser/player.js:mountGame', three: { version: THREE, source: threeLicenseUrl }, builder: `esbuild@${(await import('esbuild')).version}`, bundle: { path: path.basename(bundlePath), bytes: bundleBytes.length, sha256: createHash('sha256').update(bundleBytes).digest('hex') }, licenses: { path: 'THIRD-PARTY-LICENSES.txt', bytes: licenseBytes.length, sha256: createHash('sha256').update(licenseBytes).digest('hex') }, sources }, null, 2)}\n`);
console.log(JSON.stringify({ output, engineRef: PIN, engineSources: Object.keys(sources).length, bundleBytes: bundleBytes.byteLength, bundleSha256: createHash('sha256').update(bundleBytes).digest('hex') }, null, 2));
