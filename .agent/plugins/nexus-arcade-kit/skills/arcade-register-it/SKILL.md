---
name: arcade-register-it
description: Register a quality-cleared game and verify the authorized installation and player path.
---

# arcade-register-it

Require a passing review bound to unchanged payload bytes and explicit registration authority. Preserve all other releases. Register immutable per-file hashes and sizes in NexusArcade-Games, advance the verified Games release pointer after immutable registry validation, and verify actual install, launch and close. Use approved main branch commits and check remote state. A repository commit alone is not proof of Website deployment or playable installation. Missing evidence remains blocked. Read ../../references/cli.md.

Never clone repositories or modify deployment files, including YAML and CI workflows. Use the GitHub connector for remote game additions and updates. See ../../references/integration.md.

For live release or availability work follow [live release verification](../../references/live-release.md). Run the read-only release verifier and report Website, VR cabinet and physical headset evidence separately.
