import {pathToFileURL} from 'node:url';
import { createHash } from 'node:crypto';
import { lstat, mkdir, mkdtemp, readFile, readdir, rename, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { protectedPath } from './game-path-policy.mjs';
import { inspectPackage } from './project-package.mjs';

const MiB = 1024 * 1024;
const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');

function checkPath(name) {
  if (typeof name !== 'string' || !/^(source\/|build\/|install\/game\.json$)/.test(name) ||
      name.split('/').some(part => !part || part.startsWith('.') || part === 'node_modules') ||
      /[\\:\x00-\x1f]/.test(name) || protectedPath(name)) {
    throw Error('Invalid game path: ' + name);
  }
}

function decode(entry) {
  const formats = ['text', 'parts', 'base64'].filter(key => Object.hasOwn(entry, key));
  if (formats.length !== 1) throw Error('Choose one file encoding: ' + entry.path);
  if (formats[0] === 'parts') {
    if (!Array.isArray(entry.parts) || !entry.parts.every(part => typeof part === 'string')) {
      throw Error('Expected ordered text parts: ' + entry.path);
    }
    return Buffer.from(entry.parts.join(''));
  }
  const value = entry[formats[0]];
  if (typeof value !== 'string') throw Error('Expected string: ' + entry.path);
  if (formats[0] === 'text') return Buffer.from(value);
  const bytes = Buffer.from(value, 'base64');
  if (bytes.toString('base64') !== value) throw Error('Invalid base64: ' + entry.path);
  return bytes;
}

export function inventory(bundle) {
  if (bundle.schemaVersion !== 1 || !['add', 'update'].includes(bundle.operation) ||
      !Array.isArray(bundle.files) || bundle.files.length > 5000) {
    throw Error('Expected schemaVersion 1, operation add/update and up to 5000 files');
  }
  const files = new Map();
  const seen = new Map();
  let size = 0;
  for (const entry of bundle.files) {
    const name = entry.path;
    checkPath(name);
    const segments = name.split('/');
    for (let i = 1; i <= segments.length; i++) {
      const prefix = segments.slice(0, i).join('/');
      const key = prefix.normalize('NFC').toLowerCase();
      if (seen.has(key) && (seen.get(key) !== prefix || prefix === name || files.has(prefix))) {
        throw Error('Conflicting file or directory: ' + prefix);
      }
      seen.set(key, prefix);
    }
    const bytes = decode(entry);
    size += bytes.length;
    if (bytes.length > 8 * MiB || size > 100 * MiB) throw Error('Package size exceeded');
    if (entry.sha256 !== undefined && entry.sha256 !== sha256(bytes)) throw Error('Hash mismatch: ' + name);
    files.set(name, bytes);
  }
  return files;
}

export function evaluate(bundle, files) {
  const gaps = [];
  const needs = bundle.requirements ?? {};
  const target = needs.complexity;
  if (target !== undefined && (!Number.isInteger(target) || target < 1 || target > 10)) {
    throw Error('Complexity must be an integer from 1 to 10');
  }
  const required = needs.requiredFiles ?? [];
  if (!Array.isArray(required)) throw Error('Expected requiredFiles array');
  for (const name of required) {
    checkPath(name);
    if (!files.has(name)) gaps.push('Missing ' + name);
  }
  for (const [name, bytes] of files) if (!bytes.length) gaps.push('Empty ' + name);
  const paths = [...files.keys()];
  if (!paths.some(name => name.startsWith('source/'))) gaps.push('Missing editable source');
  const build = new Set(paths.filter(name => name.startsWith('build/')).map(name => name.slice(6)));
  if (needs.mirrorSource === true) {
    const relativePaths = new Set([...build, ...paths.filter(name => name.startsWith('source/')).map(name => name.slice(7))]);
    for (const name of relativePaths) {
      const source = files.get('source/' + name);
      const built = files.get('build/' + name);
      if (!source || !built || !source.equals(built)) gaps.push('Rebuild mismatched file: ' + name);
    }
  }
  const minimum = needs.minScenes ?? 0;
  if (!Number.isSafeInteger(minimum) || minimum < 0) throw Error('Invalid minScenes');
  let runtime;
  try {
    const raw = files.get('install/game.json');
    if (!raw) throw Error('Missing install/game.json');
    const meta = JSON.parse(raw);
    if (!/^NXA-\d{6}$/.test(meta.id) || meta.id === 'NXA-000000' ||
        typeof meta.slug !== 'string' || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(meta.slug) ||
        typeof meta.title !== 'string' || !meta.title.trim() || meta.source ||
        (bundle.operation === 'add' && meta.registryPending !== true)) {
      gaps.push('Check permanent ID, slug, title and local registration metadata');
    }
    runtime = inspectPackage(meta, build, name => files.get('build/' + name));
    if (runtime.format === 'nexus-project') {
      const descriptor = JSON.parse(files.get('build/' + runtime.entry));
      if (descriptor.scenes.length < minimum) gaps.push('Expand scenes from ' + descriptor.scenes.length + ' to ' + minimum);
    } else if (bundle.operation === 'add' || minimum) gaps.push('A .nexus project is required');
  } catch (error) {
    gaps.push(error.message);
  }
  return {
    status: gaps.length ? 'needs-work' : 'ready-for-playtest',
    complexityReview: target === undefined ? undefined : {
      target,
      scope: target <= 3 ? 'focused' : target <= 6 ? 'medium' : 'major',
      status: 'pending-playtest'
    },
    gaps, runtime, operation: bundle.operation, brief: bundle.brief, requirements: needs,
    inventory: [...files].map(([name, bytes]) => ({ path: name, bytes: bytes.length, sha256: sha256(bytes) }))
  };
}

async function pack(folder, output) {
  const root = path.resolve(folder);
  const spec = path.join(root, 'submission.json');
  if (path.resolve(output).startsWith(root + path.sep)) throw Error('Write the bundle outside the source folder');
  if (!(await lstat(spec)).isFile()) throw Error('Expected regular submission.json');
  const bundle = JSON.parse(await readFile(spec, 'utf8'));
  if (Object.hasOwn(bundle, 'files')) throw Error('Folder metadata must omit files');
  bundle.files = [];
  let payload = root;
  let total = 0;
  async function visit(name) {
    const full = path.join(payload, name);
    const info = await lstat(full);
    if (info.isDirectory()) {
      for (const child of (await readdir(full)).sort()) await visit(path.posix.join(name, child));
      return;
    }
    checkPath(name);
    total += info.size;
    if (!info.isFile() || info.size > 8 * MiB || total > 100 * MiB || bundle.files.length >= 5000) {
      throw Error('Unsupported file or package size: ' + name);
    }
    const bytes = await readFile(full);
    bundle.files.push({ path: name, base64: bytes.toString('base64'), sha256: sha256(bytes) });
  }
  const entries = await readdir(root);
  if (entries.includes('game')) {
    if (entries.some(name => !['game','submission.json','report.json'].includes(name))) {
      throw Error('Unexpected files beside game/');
    }
    const candidate = path.join(root, 'game');
    if (!(await lstat(candidate)).isDirectory()) throw Error('Expected regular game directory');
    payload = candidate;
  }
  for (const name of await readdir(payload)) {
    if (payload === root && name === 'submission.json') continue;
    if (!['source', 'build', 'install'].includes(name)) throw Error('Unexpected game entry: ' + name);
    await visit(name);
  }
  const report = evaluate(bundle, inventory(bundle));
  const encoded = JSON.stringify(bundle);
  if (Buffer.byteLength(encoded) > 160 * MiB) throw Error('Submission too large');
  await writeFile(output, encoded, { flag: 'wx' });
  return report;
}

async function assemble(input, output) {
  if ((await lstat(input)).size > 160 * MiB) throw Error('Submission too large');
  const bundle = JSON.parse(await readFile(input, 'utf8'));
  const files = inventory(bundle);
  const report = evaluate(bundle, files);
  const target = path.resolve(output);
  await mkdir(path.dirname(target), { recursive: true });
  await lstat(target).then(() => { throw Error('Choose a new output directory'); }, error => {
    if (error.code !== 'ENOENT') throw error;
  });
  const stage = await mkdtemp(target + '.tmp-');
  try {
    const { files: submittedFiles, ...spec } = bundle;
    await writeFile(path.join(stage, 'submission.json'), JSON.stringify(spec, null, 2));
    await mkdir(path.join(stage, 'game'));
    for (const [name, bytes] of files) {
      const file = path.join(stage, 'game', name);
      await mkdir(path.dirname(file), { recursive: true });
      await writeFile(file, bytes, { flag: 'wx' });
    }
    await writeFile(path.join(stage, 'report.json'), JSON.stringify(report, null, 2));
    await rename(stage, target);
  } finally {
    await rm(stage, { recursive: true, force: true });
  }
  return report;
}

if(process.argv[1]&&import.meta.url===pathToFileURL(path.resolve(process.argv[1])).href){
const [action, input, output] = process.argv.slice(2);
try {
  if (!input || !output || !['pack', 'assemble'].includes(action)) {
    throw Error('Use pack FOLDER BUNDLE.json or assemble BUNDLE.json NEW_DIRECTORY');
  }
  const report = await (action === 'pack' ? pack(input, output) : assemble(input, output));
  console.log(JSON.stringify({ status: report.status, gaps: report.gaps, files: report.inventory.length }));
  if (report.gaps.length) process.exitCode = 2;
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
}
