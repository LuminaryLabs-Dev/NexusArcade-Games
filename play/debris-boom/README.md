# Debris Boom

Game 17, Pass 1. IDEA-002545. Tilt a floating boom to turn six incoming pieces. Route timber left and floats right; a flat boom sends them down the spillway.

Run `node model-test.mjs`. Full runs won using Chromium keyboard and emulated touch through the actual frame callback with a virtual clock. Flat contact, wrong bank, and clean restart exercised. Single deterministic run and simplified 2D flow; no Nexus Engine integration or full Arcade Standard claim.
