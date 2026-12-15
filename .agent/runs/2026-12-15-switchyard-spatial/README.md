# Switchyard 0.3.0

[Website](https://luminarylabs.dev/nexus-arcade/?game=switchyard#library) · [Rooftop](https://luminarylabs-dev.github.io/NexusArcade-VR/) · [Spine](Spine.json) · [Scope](scope.json) · [Evidence](verified.json) · [Run record](run.json)

**Scoped gameplay passed. Physical VR and human production acceptance remain open.** This is a revisit to one of three games with functional improvements in the 100-game collection.

## Review history

1. The GPT-6.3 Astra Low worker handled the South viaduct, train heights, occupancy, scoring and simulation checks. The coordinator implemented the world, controls, Kit and release, then replayed the package independently of the worker. Gameplay traces are automated. They cannot measure a person’s desire to replay.
2. **Conversion** failed on 0.2.3. The same F input and Dawn switch timings yielded 950 points with no height change. The new high line rises 76 yard units, passes above A and still conflicts at B. The old ground route remains viable. The renderer uses depth-tested geometry. Two camera poses reproject the signs and hit targets.
3. **Depth** passed with four successful approaches. Direct routing earned 950 points. The high line earned 1,100 for the same six correct arrivals. Signal timing and Express also reached six deliveries. The viaduct avoids a merge at the cost of a later B arrival. Holding and releasing the signal, losing and retrying, and repeated whistle inputs were exercised. The prior release combines the [previous eight runs](../2026-12-15-switchyard-evolution/replay-trace.json) with a new matching bridge action on the exact prior bundle.
4. **Consolidation** caught a cabinet startup exception in the first 3D candidate. Defining the sign writer before its first use fixed startup. The corrected build passed 20 scope assertions, nine natural attempts and 18 layout checks. The timetable, station symbols, elevated route, physical lever desk and menus stay in the scene. [Stage history](iterations.json) records the rejected builds. [Spatial proof](release-space.json) links capture hashes to sampled transforms.
5. **Publication** verified the release signature, complete 17-file [manifest](public/manifest.json) and [upgrade recovery](upgrade.json). A deliberately incomplete entry was rejected. Retrying installed 0.3.0 with the test high score intact. The [public site](public/web.json) and [rooftop](public/roof.json) each reopened offline. The [live replay](live-replay.json) lost on Dawn, retried Noon and completed six deliveries including one elevated train. The browser cabinet delivered over the viaduct using the host control mapping. The [adapter check](public/adapter.json) is separate.
6. **Campaign** used a separate accelerated Chrome run with the signed package and actual shared player. It completed ten waves, retained all lives, unlocked endless mode and restored the score and unlock after reload. The ten-wave run is automated fixed-tick evidence. The website test is real-time browser evidence.

## Resume

Use the [Kit’s spatial checklist](../../plugins/nexus-arcade-kit/references/spatial-evolution.md) and the [prior Spine](../2026-12-15-switchyard-evolution/Spine.json). The game uses existing NexusEngine scheduling, input and simulation. Route reservations remain Arcade reuse candidates. The island, train movement, viaduct payoff and signal desk belong to Switchyard.

The [pinned rooftop host](https://github.com/LuminaryLabs-Dev/NexusArcade-VR/blob/193520d2774b4db11bfb9df802b29f03cf5d35f9/switchyard-controls.mjs) paints additional flat bars and modal text with paintYard. A separate host change should respect games that supply their own world-space interface while retaining input and exit paths. Check seated and standing reach, both eyes, obstruction, legibility, comfort, controller recovery and the device frame budget on the deployed revision. Observe human replay before production approval.

The [release](public/released.json) records package integrity. The browser and device evidence have their own verdicts. The local 180-second recording and raw capture archive are identified by digest. The product loop is held at content-bank because this run has GitHub-only publication authority. The Spine records actual verified release state with pending work preserved.
