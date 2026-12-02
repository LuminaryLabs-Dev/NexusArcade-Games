// Prepare a local game payload as Git objects, without editing the checkout or main.
import { execFileSync } from 'node:child_process';
import { lstat, mkdtemp, readFile, readdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { parseArgs } from 'node:util';

async function prepare(repo, input) {
  if (!repo || !input) throw Error('Use --repo <checkout> --input <game package folder>');
  const temp = await mkdtemp(path.join(tmpdir(), 'arcade-game-index-'));
  function git(args, data) {
    return execFileSync('git', ['-C', repo, ...args], {
      input: data, encoding: 'utf8', env: {...process.env, GIT_INDEX_FILE: path.join(temp, 'index')},
      maxBuffer: 32 * 1024 * 1024
    });
  }
  try {
    const base = git(['rev-parse','refs/remotes/origin/main']).trim();
    const files = [];
    const names = new Set();
    let bytes = 0;
    let metadata;
    async function collect(rel) {
      for (const entry of await readdir(path.join(input, rel), {withFileTypes:true})) {
        const name = entry.name;
        if (name.startsWith('.') || /[\\:\x00-\x1f]/.test(name) || name === 'node_modules')
          throw Error('Unexpected package entry: ' + name);
        const file = path.posix.join(rel, name);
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
        if (file === 'install/game.json') metadata = JSON.parse(data);
        files.push({path:file, mode:info.mode & 0o111 ? '100755' : '100644',
          sha:git(['hash-object','-w','--stdin'], data).trim()});
      }
    }
    const roots = (await readdir(input)).sort();
    if (roots.join(',') !== 'build,install,source') throw Error('Supply exactly source/, build/, install/ in the input folder.');
    for (const dir of roots) {
      if (!(await lstat(path.join(input,dir))).isDirectory()) throw Error('Expected directory: '+dir);
      await collect(dir);
    }
    if (!metadata || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(metadata.slug) ||
        !/^NXA-\d{6}$/.test(metadata.id) || metadata.id === 'NXA-000000' ||
        typeof metadata.title !== 'string' || !metadata.title.trim() || metadata.source ||
        metadata.registryPending !== true) throw Error('Supply local candidate metadata with title, slug, permanent ID and registryPending=true.');
    if (files.some(f => f.path.startsWith('install/') && f.path !== 'install/game.json') ||
        !files.some(f => f.path === 'build/index.html') || !files.some(f => f.path.startsWith('source/')))
      throw Error('Require editable source, build/index.html, and only install/game.json.');
    const prefix = 'games/' + metadata.slug;
    if (git(['ls-tree',base,'--',prefix]).trim()) throw Error('Slug already exists; use the update workflow.');
    const existing = git(['ls-tree','-rz','--name-only',base,'--','games']).split('\0');
    for (const f of existing.filter(f => /^games\/[^/]+\/install\/game\.json$/.test(f))) {
      if (JSON.parse(git(['show',base+':'+f])).id === metadata.id) throw Error('Permanent ID already exists.');
    }
    files.sort((a,b) => Buffer.compare(Buffer.from(a.path), Buffer.from(b.path)));
    git(['read-tree',base]);
    const entries = files.map(f => ({...f,path:prefix+'/'+f.path,type:'blob'}));
    git(['update-index','-z','--index-info'], entries.map(f=>f.mode+' '+f.sha+'\t'+f.path+'\0').join(''));
    return {base, tree:git(['write-tree']).trim(), id:metadata.id, slug:metadata.slug, bytes, entries};
  } finally { await rm(temp,{recursive:true,force:true}); }
}

try {
  const {values} = parseArgs({options:{repo:{type:'string'},input:{type:'string'}}});
  console.log(JSON.stringify(await prepare(values.repo,values.input),null,2));
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
