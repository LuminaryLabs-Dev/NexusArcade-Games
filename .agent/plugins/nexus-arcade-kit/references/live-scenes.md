# One Arcade host, independently installed games

Target the shared library/player and the existing cabinet surface. Each game owns scenes, authored rules, input actions, assets and save format. Host adapters own the library selection, verified install, active session, controls and teardown. Adding a title requires only its own package and catalog record. Never bundle other games, rebuild a host or create a cabinet to add content. Continue using the pinned jsDelivr registry, hashes and existing distribution route. Never clone or modify deployment configuration.

## Configured scenes

The Games decoder at c00c2dce1e74f1055b9ece5824abaeb05095ab67 requires local install metadata with entry game.nexus. Package build/game.nexus and the evaluated JSON start scene. Each scene must carry sceneFormat nexusengine.configured-scene/1, engine.repository LuminaryLabs-Dev/NexusEngine, engine.ref 491677d17082ef5567eb3368b629e4f5b2468bfd, packet, bindings and settings. Compare the current console and Games decoder before changing the pin. Use the official separate offline-session validator for pending offline sessions. Existing HTML games retain their own entry until conversion.

    {
      "schemaVersion": 1, "id": "NXA-000042", "version": "1.0.0",
      "startScene": "scenes/play.json", "scenes": ["scenes/play.json"],
      "assets": ["assets/tiles.png"], "inputActions": ["move", "interact", "back"],
      "saveNamespace": "existing-title-save-key", "requiredCapabilities": ["configured-scene"]
    }

List every referenced scene and asset. For generated worlds, ship the built world, or include generation with a packaged recipe path, immutable generatorRevision and seed. Declare required capabilities as requests. The host checks grants and storage scope. The install manifest owns file hashes. The HTML fallback is optional for a scene package and remains supported for existing HTML titles. Editable sources may compile into different build files; verification binds the project metadata, source inventory and delivered bytes.

## Build and qualify one game

Pin the current Website, installer, Games registry, Engine and VR revisions. Inventory the actual titles at those pins. Record each game's actions, success, failure, retry, save keys, external dependencies and close behavior. Select the smallest complete port on evidence; flag external ownership for separate agreement. Preserve dimensionality, multiplayer and save semantics. Reuse existing JS where appropriate. Only for an explicitly scoped Camel pilot, demonstrate one actual scene behavior in the packaged Camel WASM worker using a narrow grant; keep per-frame rendering and physics in the appropriate runtime.

Stage and validate before mount. On web, install → play → finish → retry → close → reopen. Verify selection and saves persist, denied capabilities and corrupt installs recover to the library, and a cancelled load cannot mount after exit. Repeat launches and check for retained inputs, timers, workers, render resources and audio. On physical Quest, enter VR, select a cabinet, play, retry, press Back and walk again. Verify cabinet input isolation for two players. Use the same payload digest across surfaces; report actual input routing and distinguish a desktop iframe test from headset input.

Keep the old published version pinned while a title is unqualified. Record separate web and physicalQuest verdicts, evidence paths and reviewed artifactDigest in the quality report's surfaces object. Both passes are required before advancing a scene project to registration. Record missing hardware as unverified and retain the candidate. Release promotion and rollback are separate authorized steps. The kit does not implement the Website host, Quest adapter or shared runtime.
