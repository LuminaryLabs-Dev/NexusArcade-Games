import { inspectPackage } from './project-package.mjs';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { createHash } from 'node:crypto';
import { lstat, readFile, readdir } from 'node:fs/promises';
import { protectedPath } from './game-path-policy.mjs';

function blobId(bytes) {
  return createHash('sha1').update('blob ' + bytes.length + '\0').update(bytes).digest('hex');
}


async function prepare(snapshot, input, operation) {
  if (!snapshot || !input || !['add','update'].includes(operation))
    throw Error('Use --snapshot <main.json> --input <package> --operation add|update');
  const {base, listing, metadataBySlug} = JSON.parse(await readFile(snapshot, 'utf8'));
  if (!/^[0-9a-f]{40}$/.test(base) || !/^[0-9a-f]{40}$/.test(listing?.sha) ||
      listing.truncated !== false || !Array.isArray(listing.tree) || !metadataBySlug)
    throw Error('Require a pinned main commit, complete recursive GitHub tree and metadata.');
  const remote = new Map(listing.tree.map(e => [e.path,e]));
  const files = [];
  const names = new Set();
  let bytes = 0;
  let metadata;
  const projects = new Map();
  async function collect(rel) {
    for (const entry of await readdir(path.join(input, rel), {withFileTypes:true})) {
      const name = entry.name;
      if (name.startsWith('.') || /[\\:\x00-\x1f]/.test(name) || name === 'node_modules')
        throw Error('Unexpected package entry: ' + name);
      const file = path.posix.join(rel, name);
      if (protectedPath(file)) throw Error('Protected deployment path: ' + file);
      const key = file.normalize('NFC').toLowerCase();
      if (names.has(key)) throw Error('Case or Unicode collision: ' + file);
      names.add(key);
      if (entry.isDirectory()) { await collect(file); continue; }
      if (!entry.isFile()) throw Error('Expected regular file: ' + file);
      const target = path.join(input, file);
      const info = await lstat(target);
      if (info.size > 8*1024*1024 || bytes + info.size > 100*1024*1024 || files.length >= 5000)
        throw Error('Package exceeds inspection budget: ' + file);
      const data = await readFile(target);
      bytes += data.length;
      if (file.startsWith('build/') && /\.(nexus|json)$/.test(file)) projects.set(file.slice(6), data);
      if (file === 'install/game.json') metadata = JSON.parse(data);
      files.push({path:file, mode:info.mode & 0o111 ? '100755' : '100644',
        sha:blobId(data)});
    }
  }
  const roots = (await readdir(input)).sort();
  if (roots.join(',') !== 'build,install,source') throw Error('Supply exactly source/, build/, install/ in the input folder.');
  for (const dir of roots) {
    if (!(await lstat(path.join(input,dir))).isDirectory()) throw Error('Expected directory: '+dir);
    await collect(dir);
  }
  if (!metadata || typeof metadata.slug !== 'string' || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(metadata.slug) ||
      !/^NXA-\d{6}$/.test(metadata.id) || metadata.id === 'NXA-000000' ||
      typeof metadata.title !== 'string' || !metadata.title.trim() || metadata.source ||
      (operation === 'add' && metadata.registryPending !== true)) throw Error('Supply local candidate metadata with title, slug, permanent ID and registryPending=true.');
  if (files.some(f => f.path.startsWith('install/') && f.path !== 'install/game.json') ||
      !files.some(f => f.path.startsWith('source/')))
    throw Error('Require editable source and only install/game.json.');
  const paths = new Set(files.filter(f => f.path.startsWith('build/')).map(f => f.path.slice(6)));
  const runtime = inspectPackage(metadata, paths, entry => projects.get(entry));
  if (operation === 'add' && runtime.format !== 'nexus-project') throw Error('New games require a .nexus project.');
  const prefix = 'games/' + metadata.slug;
  if (protectedPath(prefix)) throw Error('Protected destination: '+prefix);
  if (remote.has(prefix) !== (operation === 'update')) throw Error('Slug does not match requested operation.');
  const identities = new Set();
  for (const entry of listing.tree) {
    const match = /^games\/([a-z0-9][a-z0-9-]*)\/install\/game\.json$/.exec(entry.path);
    if (!match) continue;
    const raw = metadataBySlug[match[1]];
    if (typeof raw !== 'string' || blobId(Buffer.from(raw)) !== entry.sha)
      throw Error('Missing or stale remote metadata: '+entry.path);
    const previous = JSON.parse(raw);
    if (previous.slug !== match[1] || identities.has(previous.id)) throw Error('Inconsistent catalog identity.');
    identities.add(previous.id);
    if ((previous.id === metadata.id) !== (previous.slug === metadata.slug))
      throw Error('Permanent ID collision or replacement.');
    if (previous.slug === metadata.slug && runtime.format === 'legacy-html' &&
        (previous.project || remote.has(prefix+'/build/game.nexus'))) throw Error('Cannot silently downgrade a scene project.');
    if (previous.slug === metadata.slug && (previous.source || previous.registryPending !== metadata.registryPending))
      throw Error('External-source conversion or registration state change is outside payload updates.');
  }
  if (operation === 'update' && !identities.has(metadata.id)) throw Error('No existing game identity.');
  files.sort((a,b) => Buffer.compare(Buffer.from(a.path), Buffer.from(b.path)));
  const entries = [];
  for (const file of files) {
    const target = prefix+'/'+file.path;
    const previous = remote.get(target);
    for (let dir=path.posix.dirname(target); dir!=='.'; dir=path.posix.dirname(dir)) {
      if (remote.has(dir) && remote.get(dir).type !== 'tree') throw Error('Ancestor conflict: '+dir);
    }
    if (previous && !['100644','100755'].includes(previous.mode)) throw Error('Path type conflict: '+target);
    if (!previous || previous.sha !== file.sha || previous.mode !== file.mode)
      entries.push({...file,path:target,type:'blob'});
  }
  return {runtime, base, baseTree:listing.sha, id:metadata.id, slug:metadata.slug, operation,
    games:identities.size, candidateGames:identities.size + Number(operation === 'add'), bytes, entries};
}

try {
  const {values} = parseArgs({options:{snapshot:{type:'string'},input:{type:'string'},operation:{type:'string'}}});
  console.log(JSON.stringify(await prepare(values.snapshot,values.input,values.operation),null,2));
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
