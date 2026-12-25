# Progress

- Done: design (`docs/design.md`) and a prototype of the line, the learning, the sound and the loom (`prototype/`).
- Milestone 1 done (2026-12-25): `src/core/line.ts` plays phrases from `ragas.json`, checked against `tests/rules.ts` over
  100,000 notes each. `results/lines.txt` is for a musician. The minute of audio for each raga comes with milestone 2.
- Milestone 2 done: `src/sound/`; `node tools/sound.mjs` measures it (`results/sound.json`) and writes a minute of each raga
  to `results/listen/`.
- Milestone 3 done: first sight, playing by key or touch, the loom, kept cloths as PNG and WAV, one switch, two languages;
  `node tools/check.mjs` (`results/page.json`).
- Milestone 4 done: the face model, the picture without a model, breath; `node tools/camera.mjs` gives the built program a
  drawn face, a drawn hand and a hiss (`results/camera.json`). The page's security policy stops the face library's usage log.
- Milestone 5 done: two together (two keys or halves, camera and key, two faces).
- Milestone 6 done: installable, works offline (`tools/offline.mjs`), pages about the ragas and for the helper, README,
  measurements, `prototype/` removed. Next: review.
- Known: the face model runs on the page's thread and is slow on a slow phone (`results/delay.json`); once in
  `tools/camera.mjs` a face gave one note more than it was moved (10 for 9), after the dark and light scene.
  Not tried on a device; nobody has heard or played it.
