import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, readFile, writeFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { createHash } from "node:crypto";
import { hashDirectory } from "../scripts/hash-game-files.mjs";
import { gameEntry, validateNativeBuild, validateNativePayload } from "../scripts/game-entry.mjs";
import { buildGameManifest } from "../scripts/build-game-manifest.mjs";

const meta = {id:"NXA-999991",slug:"offline-fixture",entry:"game.nexus",version:"0.1.0",
  status:"prototype",offlineReady:true,registryPending:true};
const source = {repository:"LuminaryLabs-Dev/NexusArcade-Games",ref:"b".repeat(40),basePath:"games/offline-fixture/build"};
const descriptor = {schemaVersion:1,id:meta.id,version:meta.version,startScene:"world.json",scenes:["world.json"],
  assets:["session.mjs","asset.bin"],requiredCapabilities:[],inputActions:["start"],saveNamespace:"nexus-arcade:offline-fixture:v1"};
async function fixture(t, changes={}, scene={session:"session.mjs"}) {
  const dir = await mkdtemp(path.join(tmpdir(),"arcade-session-"));
  t.after(()=>rm(dir,{recursive:true,force:true}));
  await writeFile(path.join(dir,"game.nexus"),JSON.stringify({...descriptor,...changes}));
  await writeFile(path.join(dir,"world.json"),JSON.stringify(scene));
  await writeFile(path.join(dir,"session.mjs"),"throw Error('validation must never execute game code')");
  await writeFile(path.join(dir,"asset.bin"),Buffer.from([255,0,23]));
  const files = await hashDirectory(dir);
  const rows = files.map(f=>[f.path,f.bytes,f.sha256]).sort();
  const offlineSessionDigest = createHash("sha256").update(JSON.stringify(rows)).digest("hex");
  return {metadata:{...meta,offlineSessionDigest},files,dir};
}

test("a pending session is validated without executing it and has a complete offline manifest",async t=>{
  const {metadata,files,dir}=await fixture(t);
  assert.equal((await validateNativeBuild(metadata,dir)).scene.session,"session.mjs");
  const m=buildGameManifest({metadata,source,files:[...files].reverse()});
  assert.equal(m.offlineReady,true);
  assert.equal(m.entry,"game.nexus");
  assert.deepEqual(m.files,files);
  await assert.rejects(validateNativePayload(metadata,name=>readFile(path.join(dir,name))),/invalid native/);
});

test("preview metadata cannot promote, redirect, or silently switch formats",async t=>{
  const {metadata,files}=await fixture(t);
  for (const patch of [{registryPending:false},{registryPending:undefined},{status:"playable"},
      {entry:"index.html"},{offlineReady:false},{runtimeDependencies:["https://example.org"]},
      {source},{offlineSessionDigest:""}]) {
    assert.throws(()=>gameEntry({...metadata,...patch}),/pending local prototype/);
  }
  assert.throws(()=>buildGameManifest({metadata,source:{...source,basePath:"games/other/build"},files}),/invalid session source/);
  assert.throws(()=>buildGameManifest({metadata:meta,source,files}),/online-only/);
});

test("session checks bind all installed file names, sizes and bytes",async t=>{
  const {metadata,files,dir}=await fixture(t);
  for (const patch of [{path:"../outside"},{bytes:100},{sha256:"a".repeat(64)}]) {
    assert.throws(()=>buildGameManifest({metadata,source,files:[{...files[0],...patch},...files.slice(1)]}));
  }
  await writeFile(path.join(dir,"asset.bin"),Buffer.from([255,0,24]));
  await assert.rejects(validateNativeBuild(metadata,dir),/inventory mismatch/);
});

test("a matching digest alone cannot authorize invalid references or capabilities",async t=>{
  for (const [change,scene] of [[{version:"0.2.0"}],[{requiredCapabilities:["configured-scene"]}],
      [{assets:["session.mjs"]}],[{scenes:["../world.json"],startScene:"../world.json"}],
      [{saveNamespace:"nexus-arcade:other:v1"}],[{},{session:"missing.mjs"}]]) {
    const {metadata,dir}=await fixture(t,change,scene);
    await assert.rejects(validateNativeBuild(metadata,dir),/invalid session|missing local/);
  }
});
