---
name: arcade-product-loop
description: Build, update and polish each game with a three-minute gameplay reel, verified Luminary Content Bank upload and Spine reconciliation every cycle.
---

# Nexus Arcade Product Loop

For a coordinator and workers, use the [timed pilot](../../references/timed-pilot.md) alongside the product checkpoint.

Follow the [kit rules](../nexus-arcade-kit/SKILL.md#shared-rules) throughout this mode. For a bundled game, use [submission intake](../arcade-submission/SKILL.md) once and carry the candidate and report through this mode.

Use this mode only for explicitly requested continuous or repeated product work. Keep the same game identity and the user's scope throughout. Start the next phase automatically while active. There is no default cycle limit. Honor explicit limits, cancellation and execution budgets. Do not start a background scheduler.

Keep a local checkpoint under work/nexus-arcade/<run-id>/ using scripts/product-loop.mjs from the installed kit. Run node scripts/product-loop.mjs start <checkpoint.json> <game-slug> for a new run or status <checkpoint.json> to resume. Record the intent, authority, baseline revision and evidence in the run folder. Check the saved revision and reconcile partial edits or pending writes before continuing. One writer per run.

Follow the [checkpoint contract](../../references/product-loop.md) in order. The parent agent performs these actions and verifies external evidence. The script validates reports and local video metadata only.

1. Read the game's persistent Spine. Compare desired and observed state across the package, registration, deployments, playtests and media. Resolve drift first or select it as the repair objective. For a new game establish its identity and baseline. Reconcile immediately after every Spine write, including corrections.
2. Use arcade-game-building to build or reassess the current candidate against the objective.
3. Use arcade-game-updating for a meaningful improvement or repair. Check regressions and recovery.
4. Use arcade-game-polish. Verify the same release in actual gameplay on the live website and every rooftop VR cabinet. Track browser, simulator and headset results separately.
5. Capture real gameplay from that build. Edit and review a fresh 180-second highlight reel. Show the hook at 0–15s, world at 15–45s, core play at 45–90s, layered decisions and progression at 90–135s, peak action at 135–165s and closing hero shot at 165–180s. Check motion, sound, legibility and build identity. No filler or mock footage.
6. Locate the authoritative Luminary Content Bank through project records. With upload authority, look up the upload key before writing, reuse a verified matching asset on retries, otherwise upload once with game ID, version, cycle and build hash. Read back the asset, verify original checksum or downloaded original, playback and metadata, and retain its ID and durable link. Never publish socially.
7. Write the full verified state, media receipt, remaining defects and next objective to the canonical Spine using its current revision. Preserve history. On interruption read back before retrying. Never replace newer edits blindly.
8. Immediately reread the Spine and independently inspect the project against it. Repair missing media, mismatched releases and install failures. Test unknowns. Route flat gameplay to conversion. Keep desired targets separate from observed facts. Recheck after each correction. Close only when the objective is verified and discrepancies are clear.

After each phase advance with its JSON report. Preserve failed evidence and resume at the unmet gate. If a build or accepted record changes, restart review for the same cycle and invalidate stale evidence. Never claim an upload or deployment from a local report alone. Report progress, blockers, next action and the complete active goal after every cycle. For a catalog mission keep separate checkpoints per permanent game ID, select the next unmet objective and stop at the user's completion criteria. Never infer write authority from a loop.

Follow the [production review](../../references/production-review.md) for the worker trial, current consumer checks, publishability evidence, remote receipts and catalog count.

Use [gameplay evolution](../../references/evolution.md) for the one-objective scope, natural sessions, evidence, corrections and review gates. Check [engine domains, scale and particles](../../references/engine-and-scale.md) against the exact consumer before authoring.

## Spatial gameplay

For game creation, conversion, updates and acceptance, follow [spatial evolution](../../references/spatial-evolution.md). Capture conversion, depth expansion and consolidation on one signed candidate. Keep essential feedback, menus and controls in the world and retain accessible alternatives. Record cabinet play separately from physical headset approval. Apply the same checks to a one-line game request.
