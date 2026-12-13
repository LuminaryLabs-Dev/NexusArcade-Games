import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {validateNativeBuild} from '../scripts/game-entry.mjs';

const root = new URL('../games/scene-change/', import.meta.url);
const metadata = JSON.parse(await readFile(new URL('source/encore-game.json', root)));
const {scene,descriptor} = await validateNativeBuild(metadata, fileURLToPath(new URL('build/',root)));
const nodes = scene.packet.assembly.nodes;
const binding = node => scene.bindings[node.id];
test('each director call has enough cues for a complete act',()=>{
 assert.equal(scene.arcadeSession.format,'cue-relay/1');
 assert.equal(scene.settings.seconds,300);
 assert.equal(scene.settings.goal,4);
 const lanes=scene.arcadeSession.lanes;
 assert.equal(lanes.length,3);
 const seen=new Set();
 for(const [name,...ids] of lanes){
  assert(name);
  assert(ids.reduce((n,id)=>{
   assert(!seen.has(id));seen.add(id);
   assert(scene.bindings[id].collectible);
   if(name==='Spotlight')assert(scene.bindings[id].movingPlatform);
   return n+scene.bindings[id].points;
  },0)>=4);
 }
 const flats=nodes.filter(n=>n.name.startsWith('Lifting scenery flat'));
 assert.equal(flats.length,2);
 assert(binding(flats[0]).travel[1]*binding(flats[1]).travel[1]<0);
 const targets=nodes.filter(n=>n.name.startsWith('Stage cue '));
 assert.equal(targets.length,2);
 for(const t of targets)assert(Math.abs(t.worldMatrix[12])>.42+t.transform.scale[0]/2);
 assert.equal(nodes.filter(n=>binding(n)?.finish).length,1);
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
