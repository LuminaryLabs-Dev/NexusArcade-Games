---
name: nexus-arcade-kit
description: Assemble a single game submission or select Nexus Arcade Maintenance, Game Building, Game Updating, Game Polish or Product Loop from the requested outcome.
---

# Nexus Arcade Kit

For “make a new game”, load [single prompt production](../../references/new-game.md) first. Use its working Spine and candidate handoff.

For a single bundle, folder handoff, or request to collect game parts, first use [submission intake](../arcade-submission/SKILL.md). This is a shared input step for all modes.

Use the explicitly named mode first. Otherwise select by the requested outcome. State the mode briefly and read its skill before working. For existing-game cleanup default to Polish, for gameplay changes use Updating. A one-off request ends after its scope is verified. Only explicit repeated work selects Product Loop.

- [Nexus Arcade Maintenance](../arcade-maintenance/SKILL.md) — Maintain the arcade catalog, install metadata, registry, compatibility and shared tooling.
- [Nexus Arcade Game Building](../arcade-game-building/SKILL.md) — Build a new game or playable increment from a brief or supplied source.
- [Nexus Arcade Game Updating](../arcade-game-updating/SKILL.md) — Upgrade an existing game’s mechanics, content, balance, progression or functional behavior.
- [Nexus Arcade Game Polish](../arcade-game-polish/SKILL.md) — Polish an existing game’s visuals, sound, controls, readability, accessibility and feedback.
- [Nexus Arcade Product Loop](../arcade-product-loop/SKILL.md) — Build, update and polish each game with a three-minute gameplay reel, verified Luminary Content Bank upload and Spine reconciliation every cycle.

## Shared rules

Preserve the user's scope, writer choice and authorization. For selection, inspection or planning only, stop before edits. Read the target repository's AGENTS.md and .agent/development.md. Resolve game identity and prior evidence against a pinned revision. Use ../../references/workflow.md for stage boundaries. Verify the kit with arcade-load-it before building. Read ../../references/cli.md before using the worker. Distinguish source inspection, runnable verification and released results.

Never clone repositories or edit deployment files, YAML or CI workflows. Use GitHub for remote work per ../../references/integration.md. Sync source and build for game edits. Preserve existing IDs and registration state. For authorized integration use arcade-integrate-it with --operation update for existing titles or add for new ones. Review the scoped preview. Publication requires explicit authority.

## Shared player releases

Read [shared player](../../references/shared-player.md) for package creation, migration or publication. Run the package inspector with the actual release inventory. A launch, an interface session, configured NexusEngine gameplay, device testing and production review are distinct milestones.
