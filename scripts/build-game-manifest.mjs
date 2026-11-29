const ID_RE = /^NXA-[0-9]{6}$/;
const SHA_RE = /^[a-f0-9]{40}$/;
const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const VERSION_RE = /^\d+\.\d+\.\d+$/;
const SUPPORTED_NATIVE_ENGINE = "491677d17082ef5567eb3368b629e4f5b2468bfd";

export function buildGameManifest({ metadata, source, files }) {
  if (!ID_RE.test(metadata.id || "")) throw new Error(`${metadata.slug}: invalid permanent ID`);
  if (!SLUG_RE.test(metadata.slug || "")) throw new Error(`${metadata.id}: invalid slug`);
  if (!VERSION_RE.test(metadata.version || "")) throw new Error(`${metadata.id}: invalid version`);
  if (!/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(source.repository || "")) throw new Error(`${metadata.id}: invalid source repository`);
  if (!SHA_RE.test(source.ref || "")) throw new Error(`${metadata.id}: source ref must be a full commit SHA`);
  if (!source.basePath || source.basePath.startsWith("/") || source.basePath.split("/").includes("..")) throw new Error(`${metadata.id}: unsafe source base path`);
  const packageType = metadata.packageType === "native-scene" ? "native-scene" : "legacy-html";
  const entry = packageType === "native-scene" ? "scene.json" : "index.html";
  if (!files.length || !files.some((file) => file.path === entry)) throw new Error(`${metadata.id}: install files must include ${entry}`);
  if (packageType === "native-scene") {
    if (metadata.sceneFormat !== "nexusengine.configured-scene/1") throw new Error(`${metadata.id}: unsupported native scene format`);
    if (metadata.engine?.ref !== SUPPORTED_NATIVE_ENGINE) throw new Error(`${metadata.id}: native scene Engine ref is not supported by this player build`);
    if (metadata.engine.repository !== "LuminaryLabs-Dev/NexusEngine") throw new Error(`${metadata.id}: unsupported Engine repository`);
    if (files.length !== 1 || files[0].path !== "scene.json") throw new Error(`${metadata.id}: native scene packages currently contain only scene.json data`);
  }
  const uniquePaths = new Set(files.map((file) => file.path));
  if (uniquePaths.size !== files.length) throw new Error(`${metadata.id}: duplicate install path`);
  const manifest = {
    schemaVersion: 1,
    id: metadata.id,
    slug: metadata.slug,
    version: metadata.version,
    entry,
    offlineReady: metadata.offlineReady !== false,
    source,
    files: [...files].sort((a, b) => a.path.localeCompare(b.path)),
  };
  if (packageType === "native-scene") {
    manifest.packageType = packageType;
    manifest.sceneFormat = metadata.sceneFormat;
    manifest.engine = { repository: metadata.engine.repository, ref: metadata.engine.ref };
  }
  if (metadata.runtimeDependencies !== undefined) {
    if (!Array.isArray(metadata.runtimeDependencies) || metadata.runtimeDependencies.some((url) => typeof url !== "string" || !url.startsWith("https://"))) throw new Error(`${metadata.id}: runtimeDependencies must contain HTTPS URLs`);
    manifest.runtimeDependencies = [...metadata.runtimeDependencies];
  }
  if (!manifest.offlineReady && !manifest.runtimeDependencies?.length) throw new Error(`${metadata.id}: online-only games must document runtime dependencies`);
  return manifest;
}
