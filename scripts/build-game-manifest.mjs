import { checkSessionInventory, reviewedRef } from "./offline-session.mjs";
import { gameEntry } from "./game-entry.mjs";

const ID_RE = /^NXA-[0-9]{6}$/;
const SHA_RE = /^[a-f0-9]{40}$/;
const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const VERSION_RE = /^\d+\.\d+\.\d+$/;

export function buildGameManifest({ metadata, source, files }) {
  if (!ID_RE.test(metadata.id || "")) throw new Error(`${metadata.slug}: invalid permanent ID`);
  if (!SLUG_RE.test(metadata.slug || "")) throw new Error(`${metadata.id}: invalid slug`);
  if (!VERSION_RE.test(metadata.version || "")) throw new Error(`${metadata.id}: invalid version`);
  if (!/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(source.repository || "")) throw new Error(`${metadata.id}: invalid source repository`);
  if (!SHA_RE.test(source.ref || "")) throw new Error(`${metadata.id}: source ref must be a full commit SHA`);
  if (!source.basePath || source.basePath.startsWith("/") || source.basePath.split("/").includes("..")) throw new Error(`${metadata.id}: unsafe source base path`);
  const entry = gameEntry(metadata);
  if (!files.length || !files.some((file) => file.path === entry)) throw new Error(`${metadata.id}: install files must include ${entry}`);
  const uniquePaths = new Set(files.map((file) => file.path));
  if (uniquePaths.size !== files.length) throw new Error(`${metadata.id}: duplicate install path`);
  const preview = metadata.offlineSessionDigest !== undefined;
  if (preview) {
    if (source.repository !== "LuminaryLabs-Dev/NexusArcade-Games" ||
        source.basePath !== "games/" + metadata.slug + "/build") {
      throw Error(metadata.id + ": invalid session source");
    }
    checkSessionInventory(metadata, files);
    if (metadata.registryPending !== true && reviewedRef(metadata) !== source.ref) {
      throw Error(metadata.id + ": source differs from host review");
    }
  }
  const manifest = {
    schemaVersion: 1,
    id: metadata.id,
    slug: metadata.slug,
    version: metadata.version,
    entry,
    offlineReady: entry === "game.nexus" && !files.some(f=>f.path==="main.scene.json") ? preview : metadata.offlineReady !== false,
    source,
    files: [...files].sort((a, b) => a.path.localeCompare(b.path)),
  };
  if (metadata.runtimeDependencies !== undefined) {
    if (!Array.isArray(metadata.runtimeDependencies) || metadata.runtimeDependencies.some((url) => typeof url !== "string" || !url.startsWith("https://"))) throw new Error(`${metadata.id}: runtimeDependencies must contain HTTPS URLs`);
    manifest.runtimeDependencies = [...metadata.runtimeDependencies];
  }
  if (!manifest.offlineReady && !manifest.runtimeDependencies?.length) throw new Error(`${metadata.id}: online-only games must document runtime dependencies`);
  return manifest;
}
