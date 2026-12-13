# Arboria · Planet of Roots 0.2.0

Serve this folder over HTTP and open index.html. The bootstrap loads game.nexus and scenes/planet.json. NexusEngine owns simulation ticks. The 642 cells and forest geometry are generated locally. WebGL2 renders the globe. Devices without WebGL2 retain the prior 2D fallback.

Drag or use arrows to rotate. Click a tile to act, or press F to find soil and Space to act. Gold starts open. Mint costs 15 energy to claim. Blue coast cells boost adjacent yield once claimed. Plant three trees to earn the first reward. Use 1–4 or B to change species. X waters the selected area and spreads through neighboring trees of different species. Cyan highlights show trees that received water. A tree needs time to absorb water before it can earn another bonus. Y brings rain. Reach six milestones in five minutes. Escape pauses and R restarts. Records keep the v1 save key.

Prototype pending live scene compatibility and device validation. See vendor for engine provenance and both licenses.

## Tidegrove pilot

One bounded Camel worker evaluates the scene tariff before play. Adding a new species reduces rain cost by four energy. A tree bordering claimed ocean reduces it by six more. Repeated storms cannot stack. In-game pricing reflects the actual grove. The original five-minute session and legacy records are preserved.

The locally packaged Camel browser runtime comes from LuminaryLabs-Dev/NexusEngine at ab9870ee5497183e70c8605f3baaa22d9db5b3c9 under src/core-domains/camel/runtime. Its WASM, upstream Apache license, Engine MIT license, dependency notices and browser provenance are under vendor/camel. This is a separate component from the pinned simulation engine.
