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
- Next: milestone 5, two together.
- Known: the face model runs on the page's own thread, not in a worker; not measured on a slow phone.
- Known: nobody has heard or played it. Resting notes and phrases of seven ragas need a source or a musician.
