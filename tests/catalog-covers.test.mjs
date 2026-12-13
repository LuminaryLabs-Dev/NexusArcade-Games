import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
const json=async name=>JSON.parse(await readFile(new URL('../registry/'+name+'.json',import.meta.url)));
test('catalog previews stay in their own immutable game directory',async()=>{
  const {catalogCovers}=await json('source-lock');
  const {games}=await json('index');
  for(const [slug,ref] of Object.entries(catalogCovers)){
    assert.match(ref,/^[a-f0-9]{40}$/);
    const game=games.find(row=>row.slug===slug);
    assert.equal(game.thumbnail,'https://cdn.jsdelivr.net/gh/LuminaryLabs-Dev/NexusArcade-Games@'+ref+'/games/'+slug+'/build/cover.jpg');
    const data=await readFile(new URL('../games/'+slug+'/build/cover.jpg',import.meta.url));
    assert.equal(data.readUInt16BE(0),0xffd8);
  }
});