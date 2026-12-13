# Shared player

1. Resolve the current Games registry and both deployed host locks. Preserve permanent IDs, saves and the previous playable release.
2. Prefer configured-scene projects for NexusEngine games. The reviewed offline session path has its own validation. For existing authored interface programs use the arcade-interface-v1 capability with game.nexus, main.scene.json, explicit assets, input actions and save namespace.
3. Validate declared paths, identity, sizes and SHA-256. Reject unlisted programs and HTML launchers. Preserve source provenance and excluded prototype files. Use scripts/project-package.mjs and the Games registry validator on the exact candidate.
4. Interface packages require a separate executable approval by the pinned NexusArcade player. A successful kit inspection never grants runtime permission. Check the approved inventory against the exact release and both host locks before promotion. An executable change currently requires a player refresh. Do not report an interface package as a full NexusEngine conversion.
5. Stage immutable payloads and manifests before changing registry/latest.json. Verify the public website and rooftop with clean installs. Test actions, pause, restart, exit, offline behavior, corrupted bytes and upgrades. Report physical headset and independent play evidence separately.
