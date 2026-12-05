import assert from "node:assert/strict";
import test from "node:test";
import { mkdtemp, writeFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { buildGameManifest } from "../scripts/build-game-manifest.mjs";
import { CONSOLE_ENGINE_REF, gameEntry, validateNativeBuild } from "../scripts/game-entry.mjs";
const legacy={id:"NXA-999998",slug:"fixture",version:"0.1.0"};
const native={...legacy,entry:"game.nexus",runtimeDependencies:["https://cdn.jsdelivr.net/npm/three@0.186.1/build/three.module.js"]};
const source={repository:"LuminaryLabs-Dev/NexusArcade-Games",ref:"b".repeat(40),basePath:"games/fixture/build"};
const file=path=>({path,bytes:100,sha256:"e".repeat(64)});
test("unchanged legacy default and explicit native entry appear in the integrity manifest",()=>{
  assert.equal(buildGameManifest({metadata:legacy,source,files:[file("index.html")]}).entry,"index.html");
  const m=buildGameManifest({metadata:native,source,files:[file("game.nexus"),file("scene.json")]});
  assert.equal(m.entry,"game.nexus");assert.equal(m.offlineReady,false);
  assert.throws(()=>buildGameManifest({metadata:native,source,files:[file("index.html")]}),/include game.nexus/);
  assert.throws(()=>gameEntry({...native,entry:"../game.nexus"}),/unsupported/);
  assert.throws(()=>gameEntry({...native,source}),/local build/);
});
test("local native package requires the named scene, matching entry identity, and no path escape",async()=>{
  const root=await mkdtemp(path.join(tmpdir(),"arcade-native-fixture-"));
  try{
    const d={schemaVersion:1,id:native.id,version:native.version,scenes:["scene.json"],startScene:"scene.json",requiredCapabilities:["configured-scene"]};
    const s={sceneFormat:"nexusengine.configured-scene/1",engine:{repository:"LuminaryLabs-Dev/NexusEngine",ref:CONSOLE_ENGINE_REF},packet:{},settings:{}};
    await writeFile(path.join(root,"scene.json"),JSON.stringify(s));
    await writeFile(path.join(root,"game.nexus"),JSON.stringify(d));
    assert.equal((await validateNativeBuild(native,root)).descriptor.startScene,"scene.json");
    await writeFile(path.join(root,"game.nexus"),JSON.stringify({...d,startScene:"../scene.json"}));
    await assert.rejects(validateNativeBuild(native,root),/unsafe/);
  }finally{await rm(root,{recursive:true,force:true});}
});
test("immutable manifest reader rejects a missing scene or different engine pin",async()=>{
 const d={schemaVersion:1,id:native.id,version:native.version,scenes:["scene.json"],startScene:"scene.json",requiredCapabilities:["configured-scene"]};
 const {validateNativePayload}=await import("../scripts/game-entry.mjs");
 const good={sceneFormat:"nexusengine.configured-scene/1",engine:{repository:"LuminaryLabs-Dev/NexusEngine",ref:CONSOLE_ENGINE_REF},packet:{},settings:{}};
 const load=scene=>async path=>{
   if(path==="game.nexus")return JSON.stringify(d);
   if(scene==null)throw Error("scene not covered by pinned source");
   return JSON.stringify(scene);
 };
 assert.equal((await validateNativePayload(native,load(good))).descriptor.startScene,"scene.json");
 await assert.rejects(validateNativePayload(native,load(null)),/not covered/);
 await assert.rejects(validateNativePayload(native,load({...good,engine:{...good.engine,ref:"a".repeat(40)}})),/invalid configured scene/);
});
