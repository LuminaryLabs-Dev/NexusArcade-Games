import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {validateInterface} from '../scripts/interface.mjs';
const read=p=>readFile(new URL('../'+p,import.meta.url));
const json=async p=>JSON.parse(await read(p));
test('every catalog install has a project entry and every interface inventory is complete',async()=>{
 const {games}=await json('registry/index.json');
 assert.ok(games.length>=100);
 for(const g of games){
  const m=await json(g.manifestPath);
  assert.equal(g.entry,'game.nexus');assert.equal(m.entry,g.entry);
  assert.equal(m.id,g.id);assert.equal(m.version,g.version);
  const paths=m.files.map(f=>f.path);assert.ok(paths.includes(m.entry));
  if(!paths.includes('main.scene.json'))continue;
  const dir='games/'+g.slug+'/build/';
  const d=await json(dir+m.entry),s=await json(dir+d.startScene);
  assert.deepEqual(validateInterface(g,d,s).sort(),paths.sort());
  assert.throws(()=>validateInterface(g,d,{...s,version:'invalid'}));
  assert.throws(()=>validateInterface(g,{...d,assets:[...d.assets,'index.html']},s));
  for(const f of m.files){
   const b=await read(dir+f.path);
   assert.equal(b.length,f.bytes);
   assert.equal(createHash('sha256').update(b).digest('hex'),f.sha256);
  }
 }
});
