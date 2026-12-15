# Product Loop reports

Run [spatial evolution](spatial-evolution.md) for every game. Require all three stages for scoped acceptance. Full production also requires a verified spatial host and physical headset.

Use [gameplay evolution](evolution.md) for scoped review in v0.10 and [engine domains, scale and particles](engine-and-scale.md) for authoring. Start a new original title with scripts/new-game.mjs. Every scoped correction returns through scripts/product-loop.mjs evolve review. The independent production gate additionally requires observed human play.


From the kit root use `node scripts/product-loop.mjs advance FILE REVISION REPORT.json` after each verified phase. Use status FILE to read the current revision. Use restart FILE REVISION "reason" to archive a stale attempt without closing its cycle. Keep a single writer. Legacy checkpoints resume from baseline with previous progress retained but no retroactive media credit.

Every JSON object needs game (slug), gameId (permanent), cycle (integer), phase, observations, evidence (durable proof reference) and nextAction. Use nonempty strings except where noted. Store separate reports and source evidence per attempt.

| Phase | Additional required fields |
|---|---|
| spine-baseline | spineRevision (use new if absent), comparison, objective |
| game-building | candidateSha256 (lowercase SHA-256 of package) |
| game-updating | candidateSha256, improvement |
| game-polish | candidateSha256, version, playtest, website, rooftop (proof references), passed (true) |
| highlight-reel | video (path relative to report), gameplayReview. ffprobe must find 180 seconds within one frame. Read reports["highlight-reel"].media.sha256 and uploadKey from the checkpoint. |
| content-bank | destination ("Luminary Content Bank"), uploadKey, originalSha256, assetId, url (durable HTTPS), readback (provider proof), verified (true) |
| spine-update | new spineRevision, stage, gameplay, complexity, scenes, assets, commits, defects (summaries or inventory references), assetId, url, playtest, website, rooftop. Save nextAction as the next objective. |
| spine-reconciliation | spineRevision, comparison, nextAction matching Spine, discrepancies (empty array), actual (object of independently observed values below) |

Include the polished version and candidateSha256 on every later report. Persist all Spine fields including gameId, cycle, version and candidateSha256. For actual, compare gameId, cycle, version, candidateSha256, assetId, url, stage, gameplay, complexity, scenes, assets, commits, defects, playtest, website and rooftop. Use stable references and inspect the underlying records. Do not copy the expectation into actual. Include separate evidence of readback and project checks. If a destination, permission or required device is unavailable, keep this cycle pending and continue independent authorized work.

Follow the [production review](production-review.md) for the worker trial, current consumer checks, publishability evidence, remote receipts and catalog count.

## Functional releases

Passes 1 through 7 may close a functional improvement independently of the final production verdict. In game-polish include pass and scopedPlay with evolution (review workspace), release (verify-release.mjs result), manifest (published registry manifest), website (public browser lifecycle record) and rooftop (live cabinet record). Evidence paths are relative to the workspace. Recheck the signed inventory, public registry revision, gameplay change, exit and offline reopening at reconciliation. Use the same media, Bank and Spine requirements. Keep a missing upload pending. A scoped record cannot count toward production. Pass 8 requires the full review, human response and physical device evidence.
