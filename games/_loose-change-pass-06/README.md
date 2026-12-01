# Loose Change · Pass 06 candidate

Five physical roads share one seeded district. Use **Q/E** at marked junctions, **A/D** or the cursor to steer, **W/S** to drive/brake, **Space** to drift, **Shift** to spend earned boost, **J/K** to throw/catch, and **M** to mute. The solo run continues across successive districts. The test room runs an optional two-checkpoint sprint with a shared finish order.

This is an unregistered candidate. No catalog identity has been allocated or invented, no latest pointer is updated, and there is no Arcade website or matchmaking deployment. The local harness is not production hosting.

## Run locally

With Node 20+:

```sh
npm ci --ignore-scripts --prefix dependencies
# If no compatible local Chromium is already installed:
dependencies/node_modules/.bin/playwright-core install chromium
node server.mjs
```

Open `http://127.0.0.1:4860/index.html` for solo. Add `?room=1` on two browser windows for PeerJS rooms. If direct local ICE is unavailable, run a disposable loopback-only TURN service and set `LC_TURN_PORT` and `LC_TURN_SECRET` on the local process. The TURN username is `local-test`. Do not point this harness at a production relay or bind it on a public interface. For a smoke test without usable ICE, explicitly create a room at `?room=1&transport=ws-local`; that transport is not PeerJS evidence. Use `LC_CHROMIUM` for an existing Chromium binary. `PORT` selects the loopback port.

The room coordinator assigns a non-playing worker. The worker owns the finish, catches and reserve; clients predict local movement and reconcile from its snapshots. Each session uses independent membership credentials. A racer can recover the same seat after a dropped connection. Loss of authority ends the race without a result; no migration or public service is asserted.

## Validate

```sh
mkdir -p review
node roads-test.mjs
node sync-test.mjs
node impairment-test.mjs
```

The Blender file contains the road meshes for the first two sectors of the reference seed. Runtime generation uses the same cross-section and connector calculation for the rest of the world. Export units and axes are recorded by the authoring generators.

Engine pin: `491677d17082ef5567eb3368b629e4f5b2468bfd`. Nexus Engine owns fixed scheduling and presentation; the authored road graph, race rules and private room are game-specific. No Core or shared-kit patch. PeerJS client 1.5.5 uses separate control and state channels. An unordered channel is not assumed to expire packets. The worker and relay are separate from the racers.

The sky is a backdrop of distant roads in five layers. These ribbons are visual only; use the marked nearby junctions to transfer between playable roads. The matched baseline replay crossed the floating-origin boundary with identical simulation states and events.

GitHub Pages serves the static solo preview at `/NexusArcade-Games/play/loose-change/`. This preview does not host multiplayer, mutate the Arcade catalog, or depend on a live room backend.

## Arcade 1,000: Game 1, Pass 1 of 50
Use `?score=1` in the standalone local solo game. Each new 25 m of forward progress earns 100 points once, and the score locks at exactly five active minutes. The ride continues. A re-run starts a fresh score. This is a candidate-only integration: the existing Pages preview and multiplayer are unchanged. Run `mkdir -p review && node score-test.mjs` for the scoring boundary tests. Next: test a seeded, no-repeat challenge order.

## Arcade 1,000: Game 1, Pass 2 of 50
The local solo score-attack mode (`?score=1`) keeps the taught opening,
then draws seeded combinations of junction directions. Eight comparison
seeds each gave 47 distinct road/window decision signatures across the
maximum reachable five-minute range, versus two in the previous build.
The road stays fixed if you arrive at a different time, and Mainline
still works without boost. This is not a claim of infinitely unique
tracks; casual, room, and published Pages play do not change.
Run `node junction-test.mjs`, then `node roads-test.mjs --challenge`
to verify the junction deck and road regressions. Next: improve how
real exits are signaled in the scene.

## Arcade 1,000: Game 1, Pass 3 of 50
Scored runs now mark real outgoing turns with directional road stencils
before the input window, without affecting physics or room mode. Matched
browser transfers committed the same state with the stencils on and off.
The Pages solo entry defaults to score attack; add `?score=0` for the
earlier route mode. Neither mode needs a room or stops the ride at five minutes.
