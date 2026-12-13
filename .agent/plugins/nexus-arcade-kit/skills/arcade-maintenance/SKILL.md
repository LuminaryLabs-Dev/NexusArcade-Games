---
name: arcade-maintenance
description: Maintain the arcade catalog, install metadata, registry, compatibility and shared tooling.
---

# Nexus Arcade Maintenance

Follow the [kit rules](../nexus-arcade-kit/SKILL.md#shared-rules) throughout this mode.

Identify the affected system and trace the issue from the catalog or installer to the responsible metadata, payload or tool. Establish expected behavior and a reproducible baseline. For audits return findings only. For repairs change the smallest authorized surface, then check the affected path and a neighboring game for regressions. Use arcade-reuse-audit-it for ownership decisions. Route registration through arcade-register-it only with release authority. Keep game design changes separate.

For live release or availability work follow [live release verification](../../references/live-release.md). Run the read-only release verifier and report Website, VR cabinet and physical headset evidence separately.
