import { execFileSync } from 'node:child_process';
import { args } from './inspect-game.mjs';

function git(repo, ...command) {
  return execFileSync('git', ['-C', repo, ...command], {encoding: 'utf8', maxBuffer: 16 * 1024 * 1024});
}

function inventory(repo, revision) {
  const paths = git(repo, 'ls-tree', '-rz', '--name-only', revision, 'games').split('\0');
  const ids = new Map();
  for (const file of paths) {
    const match = /^games\/([^/]+)\/install\/game\.json$/.exec(file);
    if (!match || match[1].startsWith('_')) continue;
    const {id, slug} = JSON.parse(git(repo, 'show', revision + ':' + file));
    if (!/^NXA-\d{6}$/.test(id) || slug !== match[1] || ids.has(id))
      throw Error('Invalid or duplicate game identity in ' + file);
    ids.set(id, slug);
  }
  return ids;
}

function report(repo, slug) {
  if (!repo) throw Error('Supply --repo <checkout>.');
  const base = git(repo, 'rev-parse', 'refs/remotes/origin/main').trim();
  const before = inventory(repo, base);
  const result = {base, games: before.size, target: 1000, remaining: Math.max(0, 1000 - before.size)};
  if (!slug) return result;
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) throw Error('Invalid game slug');
  const head = git(repo, 'rev-parse', 'HEAD').trim();
  if (git(repo, 'rev-parse', 'HEAD^').trim() !== base || git(repo, 'rev-list', '--parents', '-1', head).trim().split(' ').length !== 2)
    throw Error('Prepare one reviewed candidate commit directly on the fetched origin/main.');
  const after = inventory(repo, head);
  const id = [...after].find(([,name]) => name === slug)?.[0];
  if (!id) throw Error('Missing candidate identity.');
  for (const [oldId, oldSlug] of before)
    if (after.get(oldId) !== oldSlug) throw Error('Existing identity changed: ' + oldId);
  const files = git(repo, 'diff', '--no-renames', '--name-only', '-z', base, head).split('\0').filter(Boolean);
  if (!files.some(file => file.startsWith('games/' + slug + '/'))) throw Error('Candidate has no changes for ' + slug);
  return {...result, candidate: head, tree: git(repo, 'rev-parse', head + '^{tree}').trim(),
    slug, id, operation: before.has(id) ? 'update' : 'add', candidateGames: after.size, reviewEveryPath: files};
}

try {
  const options = args(process.argv.slice(2));
  console.log(JSON.stringify(report(options['--repo'], options['--game']), null, 2));
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
