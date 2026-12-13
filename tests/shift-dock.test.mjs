import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {validateNativeBuild} from '../scripts/game-entry.mjs';

const root = new URL('../games/shift-dock/', import.meta.url);
const metadata = JSON.parse(await readFile(new URL('source/harbor-game.json', root)));
const {scene,descriptor} = await validateNativeBuild(metadata, fileURLToPath(new URL('build/',root)));
const nodes = scene.packet.assembly.nodes;
const binding = node => scene.bindings[node.id];
test('two gold seals are essential even with a full freight load',()=>{
 assert.equal(scene.arcadeSession.format,'dock-freight/1');
 assert.equal(scene.settings.seconds,300);
 const pickups=nodes.filter(n=>binding(n)?.collectible);
 const isSeal=n=>scene.arcadeSession.seals.includes(n.id);
 const total=ns=>ns.reduce((s,n)=>s+binding(n).points,0);
 assert.equal(pickups.filter(isSeal).length,2);
 assert.equal(total(pickups.filter(isSeal)),scene.settings.goal);
 for(const seal of pickups.filter(isSeal))assert(total(pickups.filter(n=>n!==seal))<scene.settings.goal);
 const extra=pickups.filter(n=>!isSeal(n));
 assert.equal(total(extra),3);
 for(const [, ...ids] of scene.arcadeSession.lanes)for(const id of ids)assert(extra.some(n=>n.id===id));
 assert.equal(nodes.filter(n=>binding(n)?.movingPlatform).length,2);
 assert.equal(nodes.filter(n=>n.id.startsWith('breakwater-')&&binding(n)?.collider).length,6);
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
