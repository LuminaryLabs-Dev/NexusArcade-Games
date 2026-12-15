# Gameplay evolution

Run [spatial evolution](spatial-evolution.md) for every game. Require all three stages for scoped acceptance. Full production also requires a verified spatial host and physical headset.

Start from the relevant game, current release and Spine. Keep one objective and multiple ways to advance it. Design the repeatable player action first. Improve one observed weakness at a time. Finish the library pass before returning for deeper work.

```mermaid
flowchart LR
 A{New game?} -->|Yes| B[Seed local Spine]
 A -->|No| C[Play current release]
 B --> D[Approve one scope]
 C --> D
 D --> E[Build and play]
 E --> F{Review passes?}
 F -->|No| G[Correct weakest decision]
 G --> E
 F -->|Yes| H[Verify authorized publication]
 H --> I[Record and reconcile]
 style A fill:#5745a1,color:#fff
 style E fill:#1565c0,color:#fff
 style F fill:#a66b00,color:#fff
 style G fill:#a33c42,color:#fff
 style I fill:#16794b,color:#fff
```

## One prompt

“Make a new game with @Nexus Arcade Kit” selects Building. Act on the whole request. Run `node scripts/new-game.mjs` once when a trial has no existing assignment. Work in the returned directory. The command seeds the provisional identity, working Spine, product checkpoint, scope draft, install metadata, submission and a mirrored effects module. A seed is incomplete. Read [engine and scale](engine-and-scale.md), check the catalog and recent trials, choose an original premise, fill the brief and define the core action. Create the 3D gameplay, controls, audio, scenes, interface, results, replay and saves. Test the installed candidate. Continue to assembly and independent review in the same task. If authoring and reviewing alone, label self-tests and keep independent approval pending.

Never copy a title to generate variety. Keep the provisional ID separate from permanent registration. A coordinator manages shared dependencies and publication. Use the game's existing host capability. Follow [shared player](shared-player.md) for release, including offline assets and signature checks.

## Scope and workers

On an update, record the current bundle digest and baseline play first. Start from the [Switchyard example](../examples/switchyard/scope.json). Set game, gameId, version, collection pass, scope, creative intent, player experience, weakness, plan, worker, role, one primaryObjective string and progressKey. Name each strategy's action, tradeoff and contribution. Each strategy needs a successful trace with distinct inputs and progress. List implement, preserve, exclude, exact allowedFiles, outcome states and numeric acceptance rules. A baseline-free scope is for a new game only. Freeze the scope before writing game files. Match prior saves and inputs.

Choose a specialist for an observed problem only. Gameplay, progression, systems, replayability, balance, environment, Blender, shader, feedback, audio, interface and performance are separate roles. A fresh authorized worker owns one assignment. The coordinator or an independent reviewer plays the exact returned bundle. Keep shared files and signatures under coordinator control. Never spawn nested workers by default.

1. **Align** — Use Nexus Arcade Kit. Play {game} and read its Spine. Which decision is fun, what limits replay and what one change matters most? Align first.
2. **Plan** — Scope that change. Keep one objective with multiple strategies. Define tradeoffs, exclusions and matched gameplay tests.
3. **Execute** — Implement the approved scope. Preserve saves, controls and identity. Play the complete candidate and return the package and evidence.
4. **Review** — Play cold, finish or fail, retry, change strategies, combine systems and try to break scoring. Compare builds. Give observations and PASS, ITERATE or BLOCKED.
5. **Reiterate** — Address the highest-impact failed criterion. Preserve proven improvements. Rebuild and replay the same scenarios.

## Scope commands

Run from the kit directory. File arguments after DIR are relative to the review workspace except OUTPUT, which is a new destination. Use immutable filenames per attempt.

```sh
node scripts/product-loop.mjs evolve init DIR scope.json
node scripts/product-loop.mjs evolve review DIR baseline-review.json
node scripts/product-loop.mjs evolve review DIR candidate-review.json
node scripts/product-loop.mjs evolve status DIR
node scripts/product-loop.mjs evolve verify DIR BUNDLE_SHA256
node scripts/product-loop.mjs evolve spine DIR prior.json release.json OUTPUT
```

A baseline review intentionally returns ITERATE. Exit 2 means address the verdict. Exit 1 indicates invalid input or evidence. Correct missing evidence without inventing observations. Rank the weakest moments. Archive rejected builds and preserve the last pass. After three unsuccessful iterations stop the experiment, reassess the design, and scope a new run. Reverify before publication. Snapshot the Spine with release version, candidate hash, revision, installed metadata, recording or missing evidence and next action. Store the previous revision and independently compare the installed payload. Only a verified product-loop checkpoint closes production.

## Natural pacing and evidence

Select rapid-retry, short-rounds, standard-arcade, survival, endless, campaign or sandbox. Record the natural ending or voluntary checkpoint, restart behavior and reason to continue. Five minutes estimates first-session interest. A timer must serve a named rule. Calibrate objective comprehension and first action around ten seconds, immediate feedback, decisions by thirty seconds, mastery by two minutes and restart around two seconds. Preserve short losses, spontaneous replays, pauses, saved progress and open sessions. Observe rewards, decision intervals, consecutive play, strategy and upgrade choices, failure distribution, discoveries, abandonment and sustained interest.

Use [the review fixture](../examples/switchyard/replay-review.json) and [the executable browser recorder](../examples/switchyard/play.cjs) as shape examples. Replace their game-specific selectors with the target's public controls. Run the recorder from a scratch directory with Playwright available, the exact assembled NAME/game, NAME.json and the pinned player module. Record digest-bound state changes and screenshots at gameplay speed. Never edit state to produce a win. Keep captures inside the review workspace. Match run IDs, input strategies and player digest against the previous build. Supply timing in seconds for simulated t and milliseconds for wall and restart fields. Optional observed timings use objectiveSeconds, feedbackMs, decisionSeconds and masterySeconds. Record concrete narrative observations for all ten challenges and identify a run for each. Test accessibility, saves, installation, stability, controls and targeted devices. Missing coverage blocks the corresponding claim.

Mechanical scoring uses the ten weights in quality-score.mjs. Support each rating with an observed run and reason. Leave unobserved ratings empty. Enjoyment and voluntary replay require consented human evidence, an anonymous participant label, a local record and an unprompted choice. Never infer desire from required retries. Full production also requires the existing 3D, public install, independent, physical cabinet, control, performance and human checks. A scoped gameplay pass can ship an authorized functional improvement without counting production approval.

## Collection and shaders

Run pilot.mjs with init FILE INDEX, start FILE SLUG and advance FILE SLUG REPORT. Scope records add evolution (workspace path) and objective. Review and publication revalidate the exact build. Use iterate FILE SLUG to return a failed review to build. Preserve the original worker scope. Use next-pass FILE only when every game is reconciled. Report [done/total], game, scope, iteration, before/current, failed gate and measured elapsed time. The eight passes cover playability, response, depth, replay, world and shaders, presentation, performance and accessibility, then independent verification.

Run `node scripts/product-loop.mjs evolve shaders pathA pathB` for one task per shader. Assign each its own fresh worker if authorized. Align with the Luminary framework and shader guides, use Lumina Kit then Borg Kit, plan and execute within the shader's bindings. Compare matched device, scene, camera, resolution, quality and sample count with pictures and GPU p95 milliseconds. Require lower measured cost and an independent fidelity pass. Keep the original when either regresses. No shader work is implied by an unrelated gameplay pass.
