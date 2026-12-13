import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {validateNativeBuild} from '../scripts/game-entry.mjs';

const root = new URL('../games/mail-hook/', import.meta.url);
const metadata = JSON.parse(await readFile(new URL('source/dispatch-game.json', root)));
const {scene,descriptor} = await validateNativeBuild(metadata, fileURLToPath(new URL('build/',root)));
const nodes = scene.packet.assembly.nodes;
const binding = node => scene.bindings[node.id];
test('dispatch supports air, floor and express transfers',()=>{
 const at=name=>binding(nodes.find(n=>n.name===name));
 const parcels=nodes.filter(n=>binding(n)?.collectible);
 assert.equal(parcels.length,5);
 const [a,b,c]=[1,2,3].map(i=>at('Floor satchel '+i));
 const [p,q]=[1,2].map(i=>at('Canvas mail pouch '+i));
 const goal=scene.settings.goal;
 assert.equal(goal,6);
 assert.equal(p.points+q.points,goal);
 assert.equal(b.points+p.points,goal);
 assert.equal(a.points+b.points+c.points,7);
 assert(a.points+b.points<goal&&b.points+c.points<goal);
 assert(at('Brass dispatch stamp').finish);
 assert(scene.settings.jumping && scene.settings.rolling);
 for(const ob of [b,p,q,at('Station divider 1'),at('Station divider 2')]){
  assert(ob.movingPlatform&&ob.travelSeconds>0&&ob.travel[0]!==0);
 }
 for(const i of [1,2]){
  const n=nodes.find(n=>n.name==='Station divider '+i);
  const [x]=n.transform.translation,[w]=n.transform.scale;
  assert(binding(n).collider);
  for(const dx of [0,binding(n).travel[0]]){
   if(i===1)assert(x+dx-w/2>.9);
   else assert(x+dx+w/2<3.7);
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
