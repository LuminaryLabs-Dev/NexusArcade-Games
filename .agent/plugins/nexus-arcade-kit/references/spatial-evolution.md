# Three stages for every game

Use the game’s Spine, pinned package and current control bindings. Begin with the smallest complete course, round or encounter. Describe one progression objective and a choice that changes a later decision. Establish the previous result first. Keep the same signed package throughout the review. Start with the earliest failed stage and replay all affected checks after every change.

```mermaid
flowchart LR
 A{Flat gameplay?} -->|Yes| B[Convert playable space]
 A -->|No| C[Verify spatial action]
 B --> C
 C --> D[Compare strategies]
 D --> E[Consolidate controls and feedback]
 E --> F{Scoped checks pass?}
 F -->|No| G[Fix earliest failure]
 G --> C
 F -->|Yes| H[Verify authorized release]
 H --> I{Host and headset clear?}
 I -->|No| J[Keep VR pending]
 I -->|Yes| K[Review production evidence]
 classDef gate fill:#5845a1,color:#fff
 classDef action fill:#1565c0,color:#fff
 classDef issue fill:#a33c42,color:#fff
 classDef done fill:#16794b,color:#fff
 class A,F,I gate
 class B,C,D,E,H action
 class G,J issue
 class K done
```

## 1. Conversion

- Inventory the source as 2d, 3d or new. For a flat game, rebuild the playfield, actors and collisions in world coordinates. Preserve the game’s identity, saves, readable silhouette and familiar input. For a new or already spatial game, prove that distance, height, alignment or obstruction changes an outcome.
- Choose a real scale reference and one physical axis. Define the minimum travel, input and resulting state in the scope. Capture the action at its extremum. Use a depth buffer and test geometry from two camera positions. Check that stationary landmarks and controls stay fixed in the world and reproject with the camera. A tilted sprite, moving backdrop or camera-only zoom fails.
- Use [engine and scale](engine-and-scale.md) to locate engine domains and establish scene units. Anchor sound, light and reduced-motion particles at the relevant object. Keep the core cue visible with effects disabled.

## 2. Depth expansion

- Compare a control run against an alternative on the same opening. Both strategies must advance the one objective and succeed. Exercise the new action only on the alternative. Measure the advantage in the appropriate direction, such as points gained or distance saved. Define its cost, risk and counterplay. Test the disadvantage as well.
- Measure every declared strategy and retry after a natural loss. For a conversion, replay the same input on the prior version and record the change. Keep the old route viable. Do not count a palette swap, a passive multiplier or extra buttons as depth.

## 3. Consolidation

- Remove duplicate indicators, control paths, decorative clutter and conflicting rules. Put all visible game information inside the 3D viewport. Use an object such as a lever or station sign, or a spatial panel fixed to a world pose. Give each a physical size, safe sightline and hit target. Include the start, options, tutorial, play, results, recovery and replay states. Keep cues clear behind moving actors and at the limits of the supported viewpoint. Never attach a flat HUD to the screen or the player’s head.
- Share one authoritative action map across keys, touch, cabinet controls and controller rays where supported. Project hit tests from actual world transforms. Keep screen reader semantics and equivalent inputs. Use recognizable shapes, contrast, optional sound and reduced motion. No required gesture should force a player to turn around, lean or leave their safe reach.
- Test the smallest supported view, full-size display and cabinet. Check the objective, status, action, pause, restart and re-entry from the player’s view. Read saved comfort and audio options back. Review screenshots and the running game for clipping, unreadable signs, canvas overlays and blocked targets. Reject regressions and archive observations with the previous good build.

## Evidence contract

Fill the spatial fields in the [example scope](../examples/switchyard/scope.json) or the new-game draft. The two run IDs are from the gameplay trace. The state key in the run counts the completed interaction. The layout stateKey is true when the physical control is engaged. Set the benefit, direction, gain, axis and units for the actual game. Declare stable anchor IDs for objective, status, control and recovery.

Use the [gameplay harness](../examples/switchyard/play.cjs) and [camera harness](../examples/switchyard/camera.cjs) as examples for the installed game. Adapt the input sequence and instrumentation to its real world coordinates, session states, scale and host. For Switchyard, supply the pinned rooftop switchyard-controls.mjs as yard-vr.mjs in the working directory. Use Playwright and Chrome. Run each script with the assembled bundle stem and unmodified shared package-player.mjs. Match the exact package and player hashes across reports. Preserve the previous working package, original trace and the inputs for any newly tested scenarios.

Set the review’s spatial field to a local proof JSON path. It contains the bundle and player digests, reviewer, hostControls SHA-256, errors, state names, lifecycle, camera labels, cabinet sequence, saved options, layouts and PNG capture hashes. In layouts record a unique label, viewport, camera pose, mode, geometry statistics, GL error, device, visible overlays, targets and anchor maps. For each anchor record world x, y, z plus normalized projected center u, v and width w, height h. Capture both camera poses, touch, settings and the cabinet action. Verify the projected controls against real input and keep raw evidence in the review directory.

Use the [evolution commands](evolution.md). Review evaluates the three stages in order. Status exposes the stage verdicts, measured gains and separate VR status. Verify rereads evidence before delivery. Reconcile records measurements, rejections, remaining gaps and the next test in the Spine. A scoped pass can ship with pending headset evidence when authorized. Never count that pass as production approval.

## Physical VR acceptance

Test the complete host composition. Inspect both eyes at normal cabinet distance. Host bars, head-locked messages and duplicate menus block final VR acceptance even when the embedded game passes. Record the external owner and keep the host gate pending until the deployed host is clear. A browser cabinet test establishes adapter behavior only.

Set hostOverlay to false only after inspecting the complete view. Keep hardware null until a real device trial. Record kind physical, candidate bundle digest, model, controller, runtime, reviewer, pinned hostCommit, distinct capture and sha256. For each of seated, standing, reach, contrast, occlusion, comfort, input, recovery and performance record passed and a concrete observation. Include targetHz and measured p95FrameMs within the device frame budget. Verify input focus, error recovery, pause, exit and replay. Recheck at the shipped host revision. Human gameplay and the other production gates remain mandatory.

## Worker prompts

1. Align. Play the release and read the Spine. What spatial decision is missing?
2. Plan. Define one axis, one consequence, competing strategies and the smallest decisive comparison.
3. Execute. Build the approved 3D interaction and in-world controls. Return the complete package and evidence.
4. Review. Play both routes, inspect the fixtures and test a cabinet. Separate device observations from emulation.
5. Reiterate. Fix the first failed stage. Retain working routes and repeat the comparison.
