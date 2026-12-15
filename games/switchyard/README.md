# Switchyard

NXA-000017 · 0.3.0 · [Play Switchyard](https://luminarylabs.dev/nexus-arcade/?game=switchyard#library) · [Playtest and Spine](../../.agent/runs/2026-12-15-switchyard-spatial/README.md)

Route miniature trains to the matching station symbols. The timetable gives the next arrivals. Protect the streak by waiting for the last carriage to clear a turnout. Dispatch ten waves to unlock endless service.

## Dispatching

- Use A, B and C to set the points. Use 1 and 2 to hold or release the entrances, E to brake and W for the whistle. Space or Escape pauses.
- F or the bridge lever reserves the high line for the next South train. It passes above A and rejoins at B. The grade costs time, so leave room at B. A safe delivery pays a 150-point premium.
- Q rotates the view. Tap a physical switch, signal or the desk. The timetable, train markers, controls and menus are world objects with screen reader equivalents.
- In the rooftop cabinet, use the left, up and right stick positions to switch A, B and C. Down sounds the whistle. A and B control the North and South signals. Tap B twice for the viaduct and Y twice to pause. The host adds its own status bars and menu. Headset readability and physical controls await verification.

## Run and test

The registry installs the signed `game.nexus` and its declared files. The retained legacy HTML is outside the installation manifest. Use the shared player to exercise the shipped version.

```sh
node --test tests/switchyard*.test.mjs
node tests/switchyard-lifecycle.mjs
```

Run these from the repository root with Chrome or Chromium available. The lifecycle check uses the Kit’s package player, a disposable profile and fixed simulation steps. It exercises loss, retry, all ten waves, victory, unlock, reload and subsequent endless play. The [review](../../.agent/runs/2026-12-15-switchyard-spatial/README.md) separates those results from real-time browser play, physical device checks and human acceptance.

## Engine ownership and pin

The local bundle is generated from NexusEngine public exports at commit `4906076837d4020ff2e22fe98723e0922ea6af62` (package0.0.4), using esbuild0.25.12. `source/vendor/provenance.json` records its SHA-256 and public exports. The MIT notice is retained in the payload.

| Responsibility | Owner and decision | Evidence |
| --- | --- | --- |
| Fixed tick, phase ordering, commits | REUSE Nexus `createEngine`, Runtime Lifecycle and Realtime Kits | `src/runtime.mjs`; command ordering and committed tick tests |
| Semantic switch/signal/brake/turbo input | ADAPT host actions into Engine `defineEvent` queue | bounded64-entry queue, one dispatch per fixed tick, nested actions apply in the same tick |
| Train membership and read-only observation | REUSE Engine entities, `defineComponent`, `defineResource` | TrainView/YardState; restart/disposal membership tests |
| Rail curves, route commitment, occupancy, score and waves | KEEP GAME-SPECIFIC | `src/simulation.mjs`; all four destination tests and full ten-wave legal dispatch |
| World geometry and station signs | Game-specific WebGL scenery | `src/geometry.mjs` and `src/renderer.mjs` with station, perspective and lever tests |
| DOM, visibility, frame scheduling and audio | ADAPT disposable browser host | AbortController listeners, one RAF loop, explicit pause/resume, audio fallback |
| Browser storage | KEEP GAME-SPECIFIC adapter | validated defaults, legacy key retained, denied/corrupt storage tests |
| Sequence Kit | Engine default composition only | installed by `createEngine`; no claim that railway routing uses sequence graphs |

This is not a new Core domain and makes no NexusEngine repository changes. The simulation remains an authored class advanced by the Engine game Kit. TrainView and YardState are committed observations, not a second simulation. This candidate does not claim portable full-state snapshot/rollback, native mobile execution, or a generic railway Kit.

The vendored bundle can be reproduced from a clean checkout of the exact Engine pin:

```sh
cd games/switchyard/tooling
npm ci
npm run vendor -- /absolute/path/to/pinned/NexusEngine
```

The upstream pin produces an existing duplicate `publicEntries` key warning in `src/core-domains/world/domain.manifest.js`; this consumer does not modify it.

## Original and changes

The user supplied `Pasted text(20261031-222714).txt` on2026-10-31. The unmodified input is preserved in `reference/original.html`, SHA-256 `799c441d582a96df3d1176f15b9130e0b4c7ec271c4c4262b58c3dab20444611`. It contains generated HTML/CSS/JavaScript, procedural Canvas artwork and Web Audio synthesis, with no external asset imports. Origin is user-supplied generated code; this is provenance, not an independent copyright audit. The original is not part of `build/`.

The conversion splits configuration, simulation, rendering, audio, storage, UI and host/runtime ownership. Corrections include:

- Green signals no longer stop every train at the approach stop line.
- Held queues update actual traveled distance and do not append unbounded stationary trail samples.
- Junction reservations remain until the rear carriage clears; crashes release reservations only when removed.
- Segment transitions render against the current segment, not the previous curve.
- Repeated arrival/collision/completion calls do not duplicate scores or life penalties.
- Tutorial deliveries advance steps, recovery uses simulation time, and hiding/pausing cannot reset a later run.
- Tutorial merge practice uses a consistent destination and requires the player to hold/release the signal.
- Restarting a wave restores its score/lives/streak checkpoint rather than farming completed deliveries.
- Close-call bonuses require actual rear clearance, not merely a dangerous approach.
- All effects have bounded pools, settings reject malformed records, and disposal removes listeners and the frame loop.
- In-page checks run real isolated logic and no longer fabricate PASS for browser, input or visibility coverage or overwrite the player's records.

No shared Engine refactor or unrelated game edit is included.

## Current review

See the [0.3.0 evidence](../../.agent/runs/2026-12-15-switchyard-spatial/README.md). The earlier review files in this game directory document the original conversion. The IDEA relationship remains unassigned.
