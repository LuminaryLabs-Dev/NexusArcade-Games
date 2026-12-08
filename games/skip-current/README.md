# Skip Current
A two-jump precision arcade game. Cross the flooded relay shop, collect both airborne relays, land on the dry dock, and reach Dispatch. An early jump or a fall can return you to the last recovery pad. Keyboard: arrows/WASD and Space. Touch: direction buttons and Jump. R or the console Restart resets the run.
 
The installed entry is `build/game.nexus` and its exact native configured scene is `build/scene.json`. The shared Nexus Arcade console installs and plays these; this directory is not a second launcher. The editable original dispatch frame and the exact glTF export are in `models`.
 
To regenerate the scene, provide the pinned Nexus Engine checkout as `engine/` (revision 491677d17082ef5567eb3368b629e4f5b2468bfd), then run `FINISH_ART=1 node author.mjs` from this directory. `node --test proof.test.mjs` is the Engine diagnostic, not a browser playtest.
