# Engine, particles and scale

1. Inspect the game's game.nexus, start scene, requiredCapabilities, inputActions, saveNamespace and consumer pin. For an interface package, check vendor/provenance.json and the actual vendored exports. For a configured scene, use the exact enabled provider. A matching package version alone cannot establish compatibility.
2. With Nexus Engine Kit available, run kit_status then kit_discover in the intended workspace. Use `node scripts/engine-map.mjs /path/to/nexusengine/package.json` to list the package's public domain routes, or supply a game's vendor/provenance.json to see its smaller export set. No argument returns a guide. An empty entry means an import has not been established.
3. Begin with package.json exports and the public domains/catalog entry. Read the matching src/core-domains/<domain>/domain.manifest.js and kit examples at the verified revision. Import only exported APIs supported by the consumer. Keep authored rules in the game. Reuse a domain when it owns the capability. Track missing providers separately.

| Need | Owner | Use |
|---|---|---|
| Buttons, stick, touch, cabinet | interaction/input | Emit semantic actions |
| Tick and state | runtime | Advance one authoritative clock |
| Motion and collisions | simulation/motion, physics | Integrate once per step |
| Placement and view | spatial, world, camera | Project world coordinates once |
| Assets and shading | asset, material, lighting | Use declared resources |
| Effects | presentation, render/buffer/instance | Batch committed visual events |
| Budget | diagnostics | Compare matching devices |

Switchyard's consumer exports createEngine, defineRuntimeKit, defineEvent, defineResource and defineComponent. Its game rules emit actions, simulate at 1/60 s and observe committed train state. Use this ownership pattern even when the available API differs. Never import an unbundled domain inside an installed game.

## Establish scale first

Record metres per world unit, player extent, movement per second, camera framing and a reference prop. Start a new 3D scene with one unit per metre unless the consumer specifies otherwise. A 1.8 m avatar at 6 m/s advances 0.1 m per 60 Hz step. Check collider size, clearance, near clipping and reachable gaps in those units. Import models once at a known scale. Fit a logical viewport to CSS pixels, account for letterboxing and apply pixel ratio only to the drawing buffer. Switchyard uses logical 1200 by 720 board coordinates. Do not assign real metres to that legacy board without calibration.

## One local emitter

Include src/arcade-effects.mjs in both package trees and the asset inventory. Keep one pool per view. Emit once on a committed reward, step in seconds while playing and clear at restart and disposal. Bind reduce() to settings. Preserve a static indicator and sound for players avoiding motion. World coordinates and radius share the same units. The draw callback can submit instances or draw projected circles.

```js
import {particles, space} from './arcade-effects.mjs'
const view = space({width:1200,height:720,unitsPerMetre:60})
const fx = particles({capacity:96,seed:7,reducedMotion:settings.reducedMotion})
const fit = view.fit(canvas.clientWidth,canvas.clientHeight)
const hit = fit.point(pointerX,pointerY)
if (hit) fx.burst({...hit,speed:view.metres(1.5),radius:view.metres(.06)})
fx.step(dtSeconds)
fx.draw((x,y,z,r,color,alpha) => drawInstance(x,y,z,r,color,alpha))
```

The 60-unit scale above is illustrative. Use your measured reference. The pool overwrites oldest slots at capacity, owns a separate random stream and never controls collisions or scores. Benchmark at normal and reduced detail with the same camera and scene.
