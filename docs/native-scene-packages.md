# Native scene packages

The existing `schemaVersion: 1` transport manifest supports both legacy HTML games and the opt-in `packageType: "native-scene"` extension. Legacy packages retain their `index.html` entry and iframe install/launch behavior.

Native packages use `sceneFormat: "nexusengine.configured-scene/1"`, `entry: "scene.json"`, and `engine: { repository: "LuminaryLabs-Dev/NexusEngine", ref: "491677d17082ef5567eb3368b629e4f5b2468bfd" }`. The payload is data exported from the pinned `SceneProject.gameData()` API with the same `sceneFormat` and Engine provenance fields. Current native packages contain exactly one file, `scene.json`; HTML, scripts, WASM, symlinks, and auxiliary package assets are not accepted.

The standard file inventory continues to include each file's byte length and SHA-256. The browser installer verifies those immutable source bytes before the Arcade player parses the scene. The player rechecks the scene format and Engine pin before mounting the pinned configured-scene `mountGame` adapter. Do not register native packages until the native fixture and player tests pass on the intended review candidate.

`npm run build:native-runtime -- ../Website/nexus-arcade/native` builds the shared browser adapter bundle from the immutable Engine revision and pinned Three.js `0.186.1`. To use a local Engine checkout, set `NEXUS_ENGINE_SOURCE_ROOT` to a Git checkout whose `HEAD` is exactly the Engine ref above. The build writes a per-source SHA-256 inventory, final bundle digest, and dependency licenses beside the bundle.

Test-only example payloads are under `tests/fixtures/native-scenes/`. They are not registered games and do not consume NXA IDs.
