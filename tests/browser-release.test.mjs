import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {buildGameManifest} from '../scripts/build-game-manifest.mjs';
const read=async name=>JSON.parse(await readFile(new URL('../'+name,import.meta.url)));
test('reviewed offline install binds identity, source and bytes',async()=>{
  const m=await read('games/arboria-planet-of-roots/install/game.json');
  const manifest=await read('registry/games/NXA-000012.json');
  const {source,files}=manifest;
  const build=(metadata=m,override={})=>buildGameManifest({metadata,source,files,...override});
  assert.deepEqual(build(),manifest);
  for(const patch of [{id:'NXA-000100'},{version:'9.9.9'},{offlineSessionDigest:'1'.repeat(64)}]){
    assert.throws(()=>build({...m,...patch}));
  }
  assert.throws(()=>build(m,{source:{...source,ref:'1'.repeat(40)}}));
  assert.throws(()=>build(m,{files:files.slice(1)}));
});
test('browser installs describe the entire independent payload',async()=>{
  const index=await read('registry/index.json');
  for (const row of index.games){
    const m=await read(row.manifestPath);
    if(m.entry!=='index.html'||!m.files.some(f=>f.path==='bridge.mjs'))continue;
    const dir='games/'+row.slug+'/build/';
    const game=await read(dir+'game.nexus'), scene=await read(dir+game.startScene);
    assert.equal(game.id,row.id);
    assert.equal(scene.id,row.id);
    assert.equal(game.version,row.version);
    assert.equal(scene.version,row.version);
    assert.equal(scene.format,'arcade-browser/1');
    assert.ok(['game.mjs','play.mjs','boot.mjs'].includes(scene.module));
    assert.ok(game.assets.includes(scene.module));
    assert.deepEqual(['game.nexus',...game.assets,...game.scenes].sort(),m.files.map(f=>f.path).sort());
  }
});
