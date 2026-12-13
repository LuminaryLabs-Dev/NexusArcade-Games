import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {validateNativeBuild} from '../scripts/game-entry.mjs';

const root = new URL('../games/bag-check/', import.meta.url);
const metadata = JSON.parse(await readFile(new URL('source/night-shift-game.json', root)));
const {scene,descriptor} = await validateNativeBuild(metadata, fileURLToPath(new URL('build/',root)));
const nodes = scene.packet.assembly.nodes;
const binding = node => scene.bindings[node.id];
const bags = nodes.filter(n => binding(n)?.collectible).sort((a,b)=>a.worldMatrix[14]-b.worldMatrix[14]);

test('both freight routes finish but the top five belts alone cannot', () => {
  assert.equal(descriptor.id,'NXA-000026');
  assert.equal(descriptor.saveNamespace,'nexus-arcade-bag-check-v1');
  assert.equal(scene.settings.mode,'pointer');
  assert.equal(scene.settings.seconds,300);
  const points = bags.map(n=>binding(n).points);
  assert.deepEqual(points,[3,3,3,4,5,7,3,4]);
  const top = points.slice(0,5).reduce((a,b)=>a+b);
  const goal = scene.settings.goal;
  assert.equal(top+points[5],goal);
  assert.equal(top+points[6]+points[7],goal);
  assert(top + Math.max(points[6],points[7]) < goal);
  assert(binding(bags[7]).travelSeconds < binding(bags[5]).travelSeconds);
});

test('each crossing retains a reachable gap and moving shutter edges', () => {
  for (const bag of bags) {
    const b = binding(bag);
    assert(b.movingPlatform && b.collider && b.travelSeconds>0);
    assert.equal(bag.worldMatrix[12]+b.travel[0]/2,0);
    const lane = nodes.filter(n=>n.worldMatrix[14]===bag.worldMatrix[14]);
    const hoods = lane.filter(n=>n.name==='Opaque baggage scanner hood');
    assert.equal(hoods.length,2);
    for (const hood of hoods) {
      const h = binding(hood);
      const side = Math.sign(hood.worldMatrix[12]);
      assert(h.collider && h.movingPlatform && h.travel[0]*side<0);
      const inner = Math.abs(hood.worldMatrix[12]+h.travel[0])-hood.transform.scale[0]/2;
      assert(inner>.35);
      const edge = lane.find(n=>n.name==='Scanner edge at live opening' && Math.sign(n.worldMatrix[12])===side);
      for(const k of ['travel','pauseSeconds','travelSeconds'])assert.deepEqual(binding(edge)[k],h[k]);
    }
  }
});

test('evaluated assembly digest and draw groups are consistent', () => {
  const {hash,...packet} = scene.packet;
  const sort = v => !v || typeof v!=='object' ? v : Array.isArray(v) ? v.map(sort) :
    Object.fromEntries(Object.keys(v).sort().map(k=>[k,sort(v[k])]));
  assert.equal(hash,'sha256:'+createHash('sha256').update(JSON.stringify(sort(packet))).digest('hex'));
  for(const n of nodes.filter(n=>n.meshId)){
    const m=packet.meshes.find(m=>m.id===n.meshId);
    let end=0;
    for(const g of m.groups){
      assert.equal(g.start,end);
      assert(packet.materials.some(mat=>mat.id===n.materials[g.material]));
      end+=g.count;
    }
    assert.equal(end,m.indices.length);
    assert(m.indices.every(i=>Number.isInteger(i)&&i>=0&&i<m.positions.length/3));
  }
});
