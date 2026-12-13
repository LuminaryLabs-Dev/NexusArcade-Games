// Validate local and host-reviewed sessions. Content integrity never grants permission to execute
// a module in a host. Pending sessions remain excluded from registry generation.
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { assertPublishablePath, hashDirectory } from "./hash-game-files.mjs";

// Both deployed hosts already grant this immutable package. The registry
// cannot grant execution by changing its own metadata or payload digest.
const hostReview = Object.freeze({
  id: 'NXA-000012', slug: 'arboria-planet-of-roots', version: '0.2.2',
  ref: '0ee1261913cbf703cca810a067500c1d2cf8b782',
  digest: 'fbebfce954d540e51bb12f26bed36b2661bffa8bda1388b6d4011144649f4699'
});
export function reviewedRef(metadata) {
  const p = hostReview;
  return metadata.registryPending === false && metadata.id === p.id &&
    metadata.slug === p.slug && metadata.version === p.version &&
    metadata.offlineSessionDigest === p.digest ? p.ref : null;
}

export function checkSessionMetadata(metadata) {
  if (metadata.entry !== "game.nexus" || (metadata.registryPending !== true && !reviewedRef(metadata)) ||
      metadata.status !== "prototype" || metadata.source || metadata.offlineReady !== true ||
      (metadata.runtimeDependencies !== undefined &&
       (!Array.isArray(metadata.runtimeDependencies) || metadata.runtimeDependencies.length)) ||
      typeof metadata.offlineSessionDigest !== "string" ||
      !/^[a-f0-9]{64}$/.test(metadata.offlineSessionDigest)) {
    throw Error(metadata.id + ": offline sessions require a pending local prototype and a payload digest");
  }
}

export function checkSessionInventory(metadata, files) {
  checkSessionMetadata(metadata);
  const paths = new Set();
  const rows = files.map(file => {
    const name = file.path;
    if (typeof name !== "string" || !/^[\w.-]+(?:\/[\w.-]+)*$/.test(name) ||
        assertPublishablePath(name) !== name || paths.has(name) ||
        !Number.isSafeInteger(file.bytes) || file.bytes < 0 ||
        typeof file.sha256 !== "string" || !/^[a-f0-9]{64}$/.test(file.sha256)) {
      throw Error(metadata.id + ": invalid session file");
    }
    paths.add(name);
    return [name, file.bytes, file.sha256];
  });
  const digest = createHash("sha256").update(JSON.stringify(rows.sort())).digest("hex");
  if (digest !== metadata.offlineSessionDigest) throw Error(metadata.id + ": session inventory mismatch");
  return paths;
}

export async function validateOfflineSession(metadata, directory) {
  const files = await hashDirectory(directory);
  const paths = checkSessionInventory(metadata, files);
  async function read(name) {
    if (!paths.has(name)) throw Error(metadata.id + ": missing session file");
    return JSON.parse(await readFile(path.join(directory, name), "utf8"));
  }
  const descriptor = await read("game.nexus");
  const d = descriptor;
  if (d.schemaVersion !== 1 || d.id !== metadata.id || d.version !== metadata.version ||
      !Array.isArray(d.requiredCapabilities) || d.requiredCapabilities.length ||
      !Array.isArray(d.scenes) || !d.scenes.includes(d.startScene) ||
      !Array.isArray(d.assets) || !Array.isArray(d.inputActions) ||
      !d.inputActions.length || !d.inputActions.every(action => typeof action === "string" && action.trim()) ||
      new Set(d.inputActions).size !== d.inputActions.length ||
      typeof d.saveNamespace !== "string" || !d.saveNamespace.startsWith("nexus-arcade:" + metadata.slug + ":")) {
    throw Error(metadata.id + ": invalid session descriptor");
  }
  const listed = ["game.nexus", ...d.scenes, ...d.assets];
  if (new Set(listed).size !== listed.length || !listed.every(name => paths.has(name)) ||
      files.some(file => !listed.includes(file.path) && file.path !== "README.md")) {
    throw Error(metadata.id + ": invalid session inventory");
  }
  let scene;
  for (const name of d.scenes) {
    if (!name.endsWith(".json")) throw Error(metadata.id + ": expected a JSON scene");
    const data = await read(name);
    if (!d.assets.includes(data.session) || !data.session.endsWith(".mjs") ||
        (data.entry !== undefined && !d.assets.includes(data.entry))) {
      throw Error(metadata.id + ": missing local session module");
    }
    if (name === d.startScene) scene = data;
  }
  return { descriptor, scene };
}
