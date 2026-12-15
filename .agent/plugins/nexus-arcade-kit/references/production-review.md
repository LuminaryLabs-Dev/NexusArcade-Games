# Publishability review

Run [spatial evolution](spatial-evolution.md) for every game. Require all three stages for scoped acceptance. Full production also requires a verified spatial host and physical headset.

Read [Arcade production §13], [Consumer Integration] and [Craft Review]. Confirm current instructions and source pins. Guides do not authorize publication.

## One page per pass

Display verified/100 | title | loop. Use the pinned registry and the full project inventory including pending entries, prototypes and ideas. Keep one checkpoint per permanent ID. Visit unattempted pages before retrying. Track pending checks with a reason, evidence, last verified phase and next test. Never recycle another title's identity. Use node scripts/catalog-progress.mjs INDEX.json STATE.json ... with a pinned GitHub registry. This counts reviewed completed reports matching registered identities and versions. Independently verify evidence and freshness. Refresh the registry and recheck changed dependencies before claiming a release.

When a fresh worker trial is authorized, record the bounded assignment with Coordination Kit. Run node /path/to/kit/scripts/trial.mjs NEW_ABSOLUTE_DIR ASSIGNMENT.json from the project root. Supply scope (the exact new absolute folder), model gpt-6-luna, state prepared, authority, limits, criteria and prompt "Use [@Nexus Arcade Kit](plugin://nexus-arcade-kit@personal) to make a new game". Start a clean worker in that directory with only that prompt. The directory instructions locate the installed router even if plugin search omits it. The helper neither authorizes nor dispatches a worker. Record explicit user model overrides separately when incompatible with the coordinator schema. Compare the worker's independent game against the parent build on identical criteria. Test both from their bundles. Select one page for integration, retaining the other without counting it. Log discovery failures separately from gameplay defects.

## Candidate and release

1. Name the intended player experience, two meaningful strategies and the visual cues that teach them. Map mechanics to tested public Engine APIs, optional Kits, authored rules or host. Verify exports, lock, actual provider, save compatibility and rollback at the installed revisions.
2. Play the reconstructed package. Compare progression, decisions, failure, recovery, replay, responsiveness, visual hierarchy at device size, feedback, accessibility, sound and sustained performance. Record reproducible deficiencies, evidence, owner, disposition and retest. Distinguish simulation, automated input, human review and hardware.
3. Qualify a candidate using live-scenes.md before authorized registration. Isolated discovery can establish candidate results. After promotion verify normal public discovery, payload parity and every real cabinet. Only then advance game-polish. Never promote to unblock a report.
4. Record a review object on game-polish with game, gameId, cycle, version and candidateSha256 matching the report. Include bundle (relative to report), engine (Engine SHA), consumer (console SHA), websiteCommit, rooftopCommit and source (game SHA). Record lock, provider, rollback, intent, core, kit, rules, host, publicApi, saveCompatibility, visual, interaction, accessibility, performance, audio, reviewer and deviations as observations or evidence references. State discovery public, publishable, threeDimensional and original true with blockers empty only when justified.
5. Attach tests with evidence for start, choice, failure, recovery, win, replay, close, reopen, headset and isolation. Supply expectedCabinets from the live room, cabinets as records with id, play evidence, passed and payload. Use payload and websitePayload as SHA-256 of JSON.stringify of sorted build-relative [path, file SHA-256] pairs. Measure the installed bytes independently. These checks validate consistency, never the truth of a reviewer assertion.
6. Add bankFolderId and remote (assetId, url, sha256, parentId, playback evidence) on content-bank from actual provider readback. Preserve the original bundle, evidence and report paths for reconciliation. Previously completed cycles without this evidence remain historical. Restart only a stale attempt, retaining its history and checking for existing uploads.

### Rooftop evidence
Check the deployed build and its network mode before qualifying multiplayer. The default M04 rooftop at revision 42c40a8 starts in solo mode. Sixteen separate station launches in solo mode can verify selection, installation and local input. They cannot show two-player isolation. Use an authorized separate test room with two participants for that verdict and keep it distinct from headset verification. Report the missing environment if only solo mode is available.

## Natural session review

Use [00 — Arcade Game Standard] with the [gameplay evolution protocol](evolution.md). Define theme, actor, choice, consequence, difficulty, recovery, mastery and the reason to play again. Retain settings, pause, resume, exit, restart, readable goals and results. Require a genuine tradeoff across progression routes. Use a natural ending or player-directed checkpoint. Test a timer only when it serves the chosen game.

Provide session, evolution workspace, pacing, restart, progression, mastery, settings, results, identity and independent review. Run scripts/handoff.mjs against inventory and the public registry. Bind the bundle, payload, real installs, human observations and the game Spine to the same version. Technical improvements stay separate from final approval.
