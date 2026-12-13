import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {validateNativeBuild} from '../scripts/game-entry.mjs';

const root = new URL('../games/counterweight/', import.meta.url);
const metadata = JSON.parse(await readFile(new URL('source/tide-mill-game.json', root)));
const {descriptor,scene} = await validateNativeBuild(metadata, fileURLToPath(new URL('build/', root)));
const node = name => scene.packet.assembly.nodes.find(n => n.name === name);
const binding = name => scene.bindings[node(name).id];

test('Counterweight retains its identity, timer, lifts and recovery path', () => {
  assert.equal(descriptor.id, 'NXA-000023');
  assert.equal(descriptor.saveNamespace, 'nxa-000023-counterweight');
  assert.equal(scene.settings.seconds, 300);
  assert.equal(scene.settings.goal, 2);
  assert.equal(binding('Center gallery tie-down').checkpoint, true);
  assert.equal(binding('Operator roof socket').finish, true);
  const cameraX = node('Diagonal shaft camera').worldMatrix[12];
  assert.equal(cameraX, node('Maintenance puck').worldMatrix[12]);
  for (const i of [1, 2]) {
    const lift = binding('Stage ' + i + ' brass lift');
    assert(lift.collider && lift.movingPlatform && lift.travel[1] > 0);
  }
});

test('stamp tracks remain on their tier throughout each shuttle', () => {
  for (const [i, surface] of [[1, 'Maintenance gallery'], [2, 'Upper dispatch']]) {
    const name = 'Inspection stamp ' + i;
    const stamp = binding(name);
    assert(stamp.collectible && stamp.movingPlatform && !stamp.collider);
    const {translation, scale} = node(surface).transform;
    const {translation: origin, scale: size} = node(name).transform;
    assert.deepEqual(stamp.travel.slice(1), [0, 0]);
    assert(stamp.travel[0] && stamp.travelSeconds > 0 && stamp.pauseSeconds > 0);
    for (const axis of [0, 2]) {
      for (const offset of [0, stamp.travel[axis]]) {
        assert(Math.abs(origin[axis] + offset - translation[axis]) + size[axis]/2 <= scale[axis]/2);
      }
    }
  }
});

test('the evaluated packet covers the complete scenery and material groups', () => {
  const {hash, ...packet} = scene.packet;
  const sort = v => !v || typeof v !== 'object' ? v : Array.isArray(v) ? v.map(sort) :
    Object.fromEntries(Object.keys(v).sort().map(k => [k, sort(v[k])]));
  assert.equal(hash, 'sha256:' + createHash('sha256').update(JSON.stringify(sort(packet))).digest('hex'));
  const shaft = node('Black flooded shaft');
  assert(!scene.bindings[shaft.id]?.collider);
  const mesh = packet.meshes.find(m => m.id === shaft.meshId);
  const count = mesh.positions.length / 3;
  assert(mesh.indices.every(n => Number.isInteger(n) && n >= 0 && n < count));
  assert.equal(mesh.normals.length, count * 3);
  assert(mesh.positions.every((v,i) => v >= mesh.bounds.min[i%3] && v <= mesh.bounds.max[i%3]));
  let end = 0;
  for (const group of mesh.groups) {
    assert.equal(group.start, end);
    assert(packet.materials.some(m => m.id === shaft.materials[group.material]));
    end += group.count;
  }
  assert.equal(end, mesh.indices.length);
});
