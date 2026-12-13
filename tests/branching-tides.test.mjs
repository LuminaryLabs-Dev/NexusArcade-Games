import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {validateOfflineSession} from '../scripts/offline-session.mjs';

test('Rift Runner has a complete local solo package and mirrored source',async()=>{
 const path=new URL('../games/rift-runner/branching-tides/',import.meta.url);
 const meta=JSON.parse(await readFile(new URL('install/game.json',path)));
 const dir=fileURLToPath(new URL('build/',path));
 const {descriptor:d,scene}=await validateOfflineSession(meta,dir);
 assert.equal(d.id,'NXA-000007');
 assert.equal(d.version,'0.2.0');
 assert.equal(scene.entry,'tide.html');
 assert.equal(scene.session,'session.mjs');
 for(const name of ['game.nexus',...d.assets,...d.scenes]){
  assert.deepEqual(await readFile(new URL('source/'+name,path)),await readFile(new URL('build/'+name,path)));
 }
 await assert.rejects(validateOfflineSession({...meta,offlineSessionDigest:'0'.repeat(64)},dir),/inventory mismatch/);
});
