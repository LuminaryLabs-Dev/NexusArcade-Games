import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {validateNativeBuild} from '../scripts/game-entry.mjs';

const root = new URL('../games/skip-current/', import.meta.url);
const metadata = JSON.parse(await readFile(new URL('source/tempest-game.json', root)));
const {scene,descriptor} = await validateNativeBuild(metadata, fileURLToPath(new URL('build/',root)));
const nodes = scene.packet.assembly.nodes;
const binding = node => scene.bindings[node.id];
test('nine phrases use distinct, reachable pairings across two gaps',()=>{
 const {format,phrases,lanes,target,memoryEvery}=scene.arcadeSession;
 assert.equal(format,'storm-song/1');
 assert.equal(scene.settings.seconds,300);
 assert.equal(scene.settings.goal,2);
 assert(scene.settings.jumping && scene.settings.jumpSpeed>0 && target>0 && memoryEvery>=2);
 assert.equal(phrases.length,9);
 assert.equal(new Set(phrases.map(p=>p.join(','))).size,9);
 assert.equal(new Set(lanes.flatMap(l=>l.slice(1))).size,6);
 for(const pair of phrases){
  assert.equal(pair.length,2);
  for(const [gap,lane] of pair.entries()){
   const id=lanes[lane][gap+1];
   const n=nodes.find(v=>v.id===id);
   assert(binding(n).collectible && binding(n).points===1);
   assert.equal(n.transform.translation[0],(lane-1)*2.52);
   assert.equal(n.transform.translation[2],gap===0?2.46:-1.87);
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
