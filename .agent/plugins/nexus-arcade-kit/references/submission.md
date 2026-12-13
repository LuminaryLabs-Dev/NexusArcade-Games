# One game, one JSON file

Run from the installed kit directory. To assemble a submission use:

    node scripts/submission.mjs assemble game.arcade.json work/pass-1

The output contains game/ (source, build and install), submission.json (brief and requirements), and report.json (inventory, SHA-256 hashes and gaps). Exit 0 means ready for playtest, 2 means staged with gaps, and 1 means invalid input or an I/O failure. Never reuse an output directory.

To pack an existing folder place submission.json beside source/, build/ and install/ or reuse an assembled pass. The metadata contains the same keys as the bundle except files. Keep binary assets in their normal paths. Include only game.json under install/. Write the bundle outside the folder:

    node scripts/submission.mjs pack work/pass-1 game-revised.arcade.json

The following incomplete example demonstrates the input syntax. A missing build or permanent metadata produces a gap report.

```json
{
  "schemaVersion": 1,
  "operation": "add",
  "brief": "Route trains by changing signals.",
  "requirements": {
    "requiredFiles": ["build/assets/bell.wav"],
    "minScenes": 2,
    "playtest": ["Complete three distinct challenges", "Measure time to finish"]
  },
  "files": [
    {"path":"source/rules.js","parts":["export function score() {"," return 1; }"]},
    {"path":"source/credits.txt","text":"Original artwork"},
    {"path":"source/data.bin","base64":"AAEC"}
  ]
}
```

Use add or update. Each path takes exactly one of text, parts (joined in order without separators) or standard padded base64. Optional sha256 covers decoded bytes. The packer supplies hashes. Maximum 5,000 files, 8 MiB each, 100 MiB decoded total and 160 MiB encoded. See [scene package format](live-scenes.md). The assembler checks requiredFiles and minScenes. The agent evaluates playtest criteria. Scene count alone cannot establish game length. Assembly does not execute submitted code, compile source or publish.

## Scope and parity

Optional requirements.complexity is an integer from 1 to 10 for the requested change. Use 1–3 for a focused fix, 4–6 for a mechanic interacting with existing systems, and 7–10 for multiple linked systems. At 5, implement one meaningful decision with clear feedback, progression and recovery. Compare the playable result to the target. State which decision changed and how tests demonstrated it. A target is not a measured rating. Expand only for specific unmet criteria within scope.

For mirrored web games set requirements.mirrorSource to true to compare every relative path and byte across source/ and build/. Omit it for compiled packages. Run the same checks after expansion or repair.
