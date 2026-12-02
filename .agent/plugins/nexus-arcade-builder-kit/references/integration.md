# Candidate integration and release

The Games repository owns content; NexusArcade owns the player/installer. Each game uses source/, build/ and install/game.json. Metadata owns the permanent NXA ID. Do not fabricate an IDEA relationship or allocate an ID concurrently with another integrator.

Global sync:builds deletes/recreates local build directories. build:site may retrieve immutable external sources. Inspect commands before use and preserve unrelated artifacts. Packaging dependencies are not automatically runtime network dependencies.

Before an authorized push, inspect the complete diff and re-read remote head. Use non-forced, expected-head-protected integration. Verify resulting commit/file content. Stop and reconcile a stale head rather than overwriting another worker.

Registry source payload, registry commit and current HEAD may intentionally differ. Candidate source can be committed with registryPending without promoting source-lock, ref-lock or latest. Public release requires reviewed immutable payload bytes, correct manifests/hashes, exact promotion authority and actual installer/player verification. Follow current repository distribution documentation; do not restore stale Pages or CI publication paths.

## Add or update a game on main through the GitHub connector

1. Fetch origin/main for LuminaryLabs-Dev/NexusArcade-Games. Run the installed plugin's scripts/catalog-progress.mjs with Node and --repo <checkout>. Count unique game identities on that commit toward 1,000. Registry-pending and external-source games count once; templates and working folders are excluded.
2. Follow the builder loop for one agreed game or update. For the Gemini route, use the NexusArcade source builder and Gemini Kit. Carry its confirmed direction, original source, playable baseline and scorecard into conversion. For an update, recover the existing slug and NXA ID. For a new game, reconcile its permanent identity against current main. Keep the accepted candidate and its evidence together.
3. Prepare one scoped local commit directly on the fetched main. Run catalog-progress.mjs --repo <checkout> --game <slug>. Inspect every listed path, including tests or shared files. Confirm the intended game, count delta, final tree and test results. The preview describes committed bytes only.
4. When authorized to push, use the GitHub connector on the named repository. Upload changed blobs (base64 for binary), checking each returned Git blob SHA against the local candidate. Create the tree against the fetched base tree, preserving modes and explicitly recording deletions. Require its SHA to equal the reviewed candidate tree. Create the commit with the fetched main as parent. Advance main with update_ref, expected_sha set to that parent and force=false.
5. On a stale head, fetch and reconcile IDs and paths, then rebuild the preview and rerun affected checks. On an uncertain response, read main before retrying. Verify the published tree in the commit and recount from the fetched remote. Report add/update, game ID, commit, repository count and remaining games. A source commit and an installer release are separate operations.

### Deterministic file intake

For a new local game, take a reviewed input folder containing exactly source/, build/ and install/game.json. Use the game's supplied permanent ID, slug and title, set registryPending to true, and include build/index.html. Place validation evidence outside this payload. Run Node on scripts/prepare-game.mjs with --repo <checkout> --input <folder>. The helper reads fetched origin/main, rejects existing slugs/IDs and unsafe entries, hashes exact file bytes, preserves executable bits and prepares the full candidate tree with a temporary Git index. It leaves the checkout and real index untouched. The same base, input paths, bytes and modes yield the same tree.

To validate that exact tree locally, create a candidate commit with git commit-tree using the reported tree and base parent. Check it out in a separate detached worktree and run the game checks there. Use the approved entries for connector upload; read bytes from git cat-file blob <sha> so later edits to the input cannot alter the transfer. Publish only after the tree matches and the connector verifies the expected main head. Existing games use the update workflow above.
