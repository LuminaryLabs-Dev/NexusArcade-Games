// Use an immutable GitHub registry index, never a checkout or an install count.
import {readFile} from 'node:fs/promises';
import {dirname,resolve} from 'node:path';
import assert from 'node:assert/strict';
import {review} from './production-review.mjs';
const read=async p=>JSON.parse(await readFile(p));
const [index,...states]=process.argv.slice(2);
assert(index,'Use catalog-progress.mjs registry/index.json [state.json ...]');
const {games}=await read(index),byId=new Map(),slugs=new Set(),seen=new Set(),done=[];
for(const g of games){
 assert.match(g.id,/^NXA-(?!000000)\d{6}$/);
 assert.match(g.slug,/^[a-z0-9]+(-[a-z0-9]+)*$/);
 assert(!byId.has(g.id)&&!slugs.has(g.slug),'Duplicate registry identity');
 byId.set(g.id,g);slugs.add(g.slug);
}
for(const file of states){
 const state=await read(file),id=state.gameId;
 if(!id)continue;
 assert(!seen.has(id),'Duplicate checkpoint');seen.add(id);
 const game=byId.get(id);
 if(!game)continue;
 assert.equal(game.slug,state.game);
 const r=state.history.filter(h=>h.completed).at(-1)?.reports;
 const p=r?.['game-polish'],actual=r?.['spine-reconciliation']?.actual;
 if(p?.acceptance==='scoped'||!p?.review||p.version!==game.version||p.gameId!==id||p.game!==game.slug||!actual)continue;
 await review(p,dirname(resolve(p.source.evidence)));
 const bank=r['content-bank'],reel=r['highlight-reel'];
 assert(bank.verified&&bank.remote?.sha256===reel.media.sha256&&bank.assetId===actual.assetId);
 assert.equal(actual.candidateSha256,p.candidateSha256);
 assert.equal(actual.version,p.version);
 assert.equal(actual.gameId,id);
 assert.deepEqual(r['spine-reconciliation'].discrepancies,[]);
 done.push(id);
}
console.log(JSON.stringify({progress:done.length+'/100',catalog:games.length,target:100,remaining:Math.max(0,100-done.length),verified:done,pending:games.filter(g=>!done.includes(g.id)).map(g=>g.id)}));
