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
- Review findings (2026-12-25), 1-7 and 9-11 done, 8 covered by 1: a note closes when nothing stirs and rest moves
  there (`core/learn.ts`, made-up people in the tests); the cloth is written as it grows, offered at the next start, and
  "Back" from learning returns to the loom; one switch asks for the buttons by a long hold, "Finished" is last and can be
  taken back; breath is opened again after a new raga or height; a slow phone takes the plain picture or is told; what
  was learnt is said; the model has its own cache. Checked in `tools/check.mjs` and `tools/camera.mjs`.
  Once in several runs of `camera.mjs` a drawn face still gives one note more than it moved. Next: recheck.
- Recheck 1, A to E done (2026-12-25). A: a movement that falls back and stops is a letting go, and where it stops is rest.
  Found on the way, and very likely the "one note more" above: the tired rule came down to a flicker after a quiet spell
  (0.84 to 0.18), so the next flicker was a note; it now stops at 15% of what was first shown. B: breath opens again by
  what was learnt. C: no limit on kept cloths; a lost page with one or two notes is offered with "Keep it", not kept by
  itself. D: a deleted cloth is not offered, and hearing a cloth no longer writes it down again. E: "Back" restores both
  players and puts the face model away if unused. `tools/camera.mjs` ran three times in a row with no problem.
  Next: recheck.
- Recheck 2 (fix round 3), F and G done (2026-12-25). F: two causes. The canvas shrank the camera's picture by picking
  out points, so edges jumped at a hair of movement; and a sway while learning was learnt as part of the movement. Now
  every point is averaged and the sway is taken out (`core/learn.ts`); `tools/sway.mjs` holds the reviewer's table plus
  up-and-down sway, a fingertip and the head itself. Eyebrow and head pass up to 1.5 points of sway; a small fingertip
  is weak at 1.5 (noted in the README). G: no watched note lasts over 20 s. Next: recheck.
- Polish (2026-12-25): the Experience list 1-9 done, 10 put to a musician in `for-people.md` (not invented). H: a gate is
  not fed for half a second after the camera or microphone starts; the extra note of the drawn face was traced to the
  dark scene (2 runs of 8) and a face now opens nothing in a room gone dark (0 of 8). I: `tools/preview.mjs` says what
  the server said. Next: final.
- Final round 1 (fix), J, K, L done (2026-12-25). J: an open note closes when pictures stop for 0.8 s, come empty, or
  the camera or microphone is taken away; it is said and asked for again. K: screen wake lock while learning, playing
  and hearing. L: another raga or height begins a new cloth (both, so a cloth is heard as played). Tests in
  `tools/camera.mjs` and `tools/check.mjs`; `camera.mjs`, `check.mjs` end clean. Next: recheck.
