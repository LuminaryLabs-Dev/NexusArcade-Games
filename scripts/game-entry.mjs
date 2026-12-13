import {validateInterface} from './interface.mjs';
import { checkSessionMetadata, validateOfflineSession } from "./offline-session.mjs";
import { readFile } from "node:fs/promises";
import path from "node:path";

export const CONSOLE_ENGINE_REF = "491677d17082ef5567eb3368b629e4f5b2468bfd";

export function gameEntry(metadata) {
  if (metadata.offlineSessionDigest !== undefined) checkSessionMetadata(metadata);
  const entry = metadata.entry ?? "index.html";
  if (entry !== "index.html" && entry !== "game.nexus") throw new Error(`${metadata.id}: unsupported game entry`);
  if (entry === "game.nexus" && metadata.source) throw new Error(`${metadata.id}: native entries must use a local build`);
  return entry;
}
export async function validateNativeBuild(metadata, directory) {
  if (metadata.offlineSessionDigest !== undefined) return validateOfflineSession(metadata, directory);
  return validateNativePayload(metadata, async relative => readFile(path.join(directory, relative), "utf8"));
}
export async function validateNativePayload(metadata, readBytes) {
  const read = async relative => JSON.parse(await readBytes(relative));
  const d = await read("game.nexus");
  if(d.requiredCapabilities?.[0]==='arcade-interface-v1'){
    const scene=await read('main.scene.json');
    const files=validateInterface(metadata,d,scene);
    return {descriptor:d,scene,files};
  }
  if (d.schemaVersion !== 1 || d.id !== metadata.id || d.version !== metadata.version ||
      !Array.isArray(d.requiredCapabilities) || d.requiredCapabilities.length !== 1 ||
      d.requiredCapabilities[0] !== "configured-scene" || !Array.isArray(d.scenes)) throw new Error(`${metadata.id}: invalid native game descriptor`);
  if (typeof d.startScene !== "string" || !d.startScene.endsWith(".json") ||
      !/^[a-zA-Z0-9_-]+(?:\/[a-zA-Z0-9_-]+)*\.json$/.test(d.startScene) ||
      !d.scenes.includes(d.startScene)) throw new Error(`${metadata.id}: unsafe or absent start scene`);
  const s = await read(d.startScene);
  if (s.sceneFormat !== "nexusengine.configured-scene/1" || s.engine?.repository !== "LuminaryLabs-Dev/NexusEngine" ||
      s.engine.ref !== CONSOLE_ENGINE_REF || !s.packet || !s.settings) throw new Error(`${metadata.id}: invalid configured scene`);
  return { descriptor:d, scene:s };
}
