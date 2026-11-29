import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { cp, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { execFileSync } from 'node:child_process';
import { buildGameManifest } from '../scripts/build-game-manifest.mjs';
import { inspectGame } from '../.agent/plugins/nexus-arcade-builder-kit/scripts/inspect-game.mjs';

const engine = { repository: 'LuminaryLabs-Dev/NexusEngine', ref: '491677d17082ef5567eb3368b629e4f5b2468bfd' };
const sceneFormat = 'nexusengine.configured-scene/1';
const source = { repository: 'LuminaryLabs-Dev/NexusArcade-Games', ref: 'a'.repeat(40), basePath: 'games/fixture/build' };
const record = (name, bytes) => ({ path: name, bytes: Buffer.byteLength(bytes), sha256: createHash('sha256').update(bytes).digest('hex') });

test('native scene manifest keeps immutable inventory and forbids executable payloads', async () => {
  const legacyManifest = buildGameManifest({ metadata: { id: 'NXA-999900', slug: 'legacy-fixture', version: '0.1.0' }, source, files: [record('index.html', '<!doctype html>')] });
  assert.equal(legacyManifest.schemaVersion, 1);
  assert.equal(legacyManifest.entry, 'index.html');
  assert.equal(legacyManifest.packageType, undefined, 'legacy packages retain the old manifest shape');
  for (const fixture of ['fixture-aurora', 'fixture-rust']) {
    const bytes = await readFile(`tests/fixtures/native-scenes/${fixture}/scene.json`);
    const data = JSON.parse(bytes);
    assert.equal(data.sceneFormat, sceneFormat);
    assert.equal(data.engine.ref, engine.ref);
    assert(data.packet.assembly.nodes.length > 0);
    const manifest = buildGameManifest({
      metadata: { id: fixture === 'fixture-aurora' ? 'NXA-999901' : 'NXA-999902', slug: fixture, title: data.title, version: '0.1.0', packageType: 'native-scene', sceneFormat, engine },
      source,
      files: [record('scene.json', bytes)],
    });
    assert.equal(manifest.schemaVersion, 1);
    assert.equal(manifest.packageType, 'native-scene');
    assert.equal(manifest.entry, 'scene.json');
    assert.equal(manifest.files[0].sha256, record('scene.json', bytes).sha256);
    assert.throws(() => buildGameManifest({ metadata: { id: 'NXA-999903', slug: 'bad-fixture', version: '0.1.0', packageType: 'native-scene', sceneFormat, engine }, source, files: [record('scene.json', bytes), record('render.js', 'alert(1)')] }), /only scene.json data/);
    assert.throws(() => buildGameManifest({ metadata: { id: 'NXA-999903', slug: 'bad-fixture', version: '0.1.0', packageType: 'native-scene', sceneFormat, engine: { ...engine, ref: 'b'.repeat(40) } }, source, files: [record('scene.json', bytes)] }), /Engine ref is not supported/);
  }
});

test('Builder inspect accepts byte-identical scene.json packages and keeps legacy HTML', async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), 'arcade-native-contract-'));
  try {
    const gameRoot = path.join(root, 'games', 'fixture-aurora');
    const fixture = path.resolve('tests/fixtures/native-scenes/fixture-aurora/scene.json');
    for (const dir of ['source', 'build']) {
      const target = path.join(gameRoot, dir);
      await mkdir(target, { recursive: true });
      await cp(fixture, path.join(target, 'scene.json'));
    }
    await mkdir(path.join(gameRoot, 'install'), { recursive: true });
    await writeFile(path.join(gameRoot, 'install/game.json'), JSON.stringify({ id: 'NXA-999901', slug: 'fixture-aurora', status: 'fixture', registryPending: true, packageType: 'native-scene', sceneFormat, engine }));
    const report = await inspectGame(root, 'fixture-aurora');
    assert.equal(report.packageType, 'native-scene');
    assert.equal(report.sourceBuildIdentical, true);
    assert.equal(report.files[0].path, 'scene.json');
    await writeFile(path.join(gameRoot, 'build/player.js'), 'alert(1)');
    await assert.rejects(inspectGame(root, 'fixture-aurora'), /only scene.json data/);
  } finally { await rm(root, { recursive: true, force: true }); }
});

test('site build routes native scene packages to Arcade and rejects executable additions', async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), 'arcade-native-site-'));
  try {
    await mkdir(path.join(root, 'catalog'), { recursive: true });
    await writeFile(path.join(root, 'catalog/index.html'), '<!doctype html><title>Fixture catalog</title>');
    await writeFile(path.join(root, 'catalog/favicon.ico'), 'fixture');
    const gameRoot = path.join(root, 'games', 'fixture-aurora');
    await mkdir(path.join(gameRoot, 'build'), { recursive: true });
    await mkdir(path.join(gameRoot, 'install'), { recursive: true });
    await cp('tests/fixtures/native-scenes/fixture-aurora/scene.json', path.join(gameRoot, 'build/scene.json'));
    await writeFile(path.join(gameRoot, 'install/game.json'), JSON.stringify({ id: 'NXA-999901', slug: 'fixture-aurora', title: 'Native Fixture A — Aurora Run', version: '0.1.0', packageType: 'native-scene', sceneFormat, engine }));
    await mkdir(path.join(root, 'scripts'), { recursive: true });
    await cp('scripts/build-site.mjs', path.join(root, 'scripts/build-site.mjs'));
    execFileSync(process.execPath, ['scripts/build-site.mjs'], { cwd: root, stdio: 'pipe' });
    const game = JSON.parse(await readFile(path.join(root, '_site/catalog.json'), 'utf8')).games[0];
    assert.equal(game.packageType, 'native-scene');
    assert.equal(game.launchUrl, 'https://luminarylabs.dev/arcade/fixture-aurora/');
    assert.deepEqual(await readFile(path.join(root, '_site/games/fixture-aurora/scene.json')), await readFile(path.join(gameRoot, 'build/scene.json')));
    await writeFile(path.join(gameRoot, 'build/loader.js'), 'alert(1)');
    assert.throws(() => execFileSync(process.execPath, ['scripts/build-site.mjs'], { cwd: root, stdio: 'pipe' }), error => error.stderr.toString().includes('native scene packages currently contain only scene.json data'));
  } finally { await rm(root, { recursive: true, force: true }); }
});
