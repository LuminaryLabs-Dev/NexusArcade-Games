# Nexus Arcade Kit

Run [spatial evolution](references/spatial-evolution.md) for every game. Require all three stages for scoped acceptance. Full production also requires a verified spatial host and physical headset.

Use [gameplay evolution](references/evolution.md) for scoped review in v0.10 and [engine domains, scale and particles](references/engine-and-scale.md) for authoring. Start a new original title with scripts/new-game.mjs. Every scoped correction returns through scripts/product-loop.mjs evolve review. The independent production gate additionally requires observed human play.


Version 0.7.0. A Codex-style plugin and resumable CLI for one Engine-backed Arcade game at a time. It uses the existing game-definition workflow and adds a required quality-and-repair loop before authorized registration.

Canonical location: `.agent/plugins/nexus-arcade-kit/`. Repository discovery: `.agents/plugins/marketplace.json`. Portable identity: `plugin.json`; Codex compatibility identity: `.codex-plugin/plugin.json`. No new MCP server, automatic publishing hook or credentials are included.

## Start here

Read `references/cli.md`, then use `arcade-load-it` to install and verify the plugin in the actual sandbox. Installation, fresh-session model execution and game validation are separate claims. The native bootstrap verifies installed/enabled status and installed/source byte parity. Model access must already be available; the harness does not create credentials or bypass usage limits.

```sh
node .agent/plugins/nexus-arcade-kit/cli.mjs help
node .agent/plugins/nexus-arcade-kit/scripts/validate-plugin.mjs --repo .
node .agent/plugins/nexus-arcade-kit/scripts/inspect-game.mjs --repo . --game switchyard
node --test tests/arcade-plugin.test.mjs tests/arcade-builder.test.mjs
```

The two inspection helpers are read-only. The CLI writes local run state and invokes reviewed validation commands and an authorized worker. It is a workflow harness, not an independent security sandbox or a substitute for user permission.

## Single game submission

Use [submission intake](skills/arcade-submission/SKILL.md) to pack a game folder or assemble and evaluate one JSON handoff. See the [format and commands](references/submission.md).

## Agent modes

- [Nexus Arcade Maintenance](skills/arcade-maintenance/SKILL.md) — Maintain the arcade catalog, install metadata, registry, compatibility and shared tooling.
- [Nexus Arcade Game Building](skills/arcade-game-building/SKILL.md) — Build a new game or playable increment from a brief or supplied source.
- [Nexus Arcade Game Updating](skills/arcade-game-updating/SKILL.md) — Upgrade an existing game’s mechanics, content, balance, progression or functional behavior.
- [Nexus Arcade Game Polish](skills/arcade-game-polish/SKILL.md) — Polish an existing game’s visuals, sound, controls, readability, accessibility and feedback.
- [Nexus Arcade Product Loop](skills/arcade-product-loop/SKILL.md) — Build, update and polish each game with a three-minute gameplay reel, verified Luminary Content Bank upload and Spine reconciliation every cycle.

## Sub-skills

- `nexus-arcade-kit`: route the request and preserve the existing identity and writer choice.
- `arcade-load-it`: load and verify the package in the actual executor.
- `arcade-plan-it`: inspect real Engine/Core/Kit capabilities and plan the game.
- `arcade-build-it`: implement the approved game scope.
- `arcade-convert-it`: preserve and convert returned Gemini code.
- `arcade-reuse-audit-it`: classify reuse without premature extraction.
- `arcade-validate-it`: execute checks and preserve honest evidence.
- `arcade-quality-it`: review inferred human factors and route specific failures.
- `arcade-integrate-it`: integrate reviewed repository changes.
- `arcade-register-it`: verify authorized registry and Website delivery.

## Single candidate validation loop

Inspect Engine → plan → implement → execute checks → inferred human-factors quality review → authorized registration. Wrong assumptions return to inspection; design or implementation defects return to planning. Missing prerequisites block explicitly. Preserve the full intent through retries and stop at the configured execution budget. A passing review does not grant publication authority, prove actual human enjoyment, or establish physical-device compatibility.

Gameplay remains in `games/`; proven shared Arcade capabilities belong in `kits/` only after separately approved extraction. Run evidence remains in `.agent/runs/`. Existing project tickets and the game catalogue remain the canonical work records.

Game uploads run from the installed kit and a supplied folder. Never clone repositories or change deployment files, including YAML. Follow [connector integration](references/integration.md) for the checkout-free commands.

For new games and scene migrations, follow [the live-scene package contract](references/live-scenes.md) through packaging, inspection and per-title qualification.

Follow the [production review](references/production-review.md) for the worker trial, current consumer checks, publishability evidence, remote receipts and catalog count.
