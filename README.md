# ताना-बाना · Tana-Bana

**An instrument for anybody who can move anything.** Lift an eyebrow, open your mouth, raise one finger, press one key,
or blow gently, and a note opens over a tanpura drone, in tune, in the notes of a raga.

![The first sight, playing, and a finished cloth](docs/screenshot.png)

It is for a child with cerebral palsy, a man after a stroke, a grandmother with one good finger, and whoever sits beside
them. **Nobody has played it yet, and no musician has heard it.** It does not treat anything.

**Play it: <https://sur-instrument.vercel.app>**

## What it does

- **Learns your movement in about ten seconds.** Rest a moment, then do something easy, two or three times. It takes whatever
  stood out most from your own stillness: a part of the face, a hand or a foot in front of the camera, or your breath.
  A note opens as soon as you leave your own trembling behind, and closes only when you have truly stopped.
- **You cannot play a wrong note.** Each lift is the next note of a line made of the raga's own phrases, joined by its way
  up and down. Hold long, and the note goes to where it can rest.
- While it learns, one red thread goes up and down with you: that is how you know you are seen. A note that is open lights
  its own thread from the top of the screen to the cloth, so that it can be seen across a room.
- Eight ragas, one for each part of the day. Two people can play together, each with their own movement and voice. A hand
  that comes and stays while somebody else plays is asked whether it would like to join.
- What you play is woven, as jamdani figures on a loom. When you finish, the cloth comes off. Give it a name, keep it as a
  picture and the music as a sound file, and hear it again while a light goes from figure to figure.
- Two buttons stand under the loom, "More" and "Finished", so that a slip does little harm.
- With one switch, everything can be reached. While playing, hold it for five seconds and let go, and the buttons take
  turns by themselves; resting never does that unless it lasts a minute and a half.
- The cloth is written down as it grows: a phone call or a flat battery does not lose it. If the camera or microphone is
  taken away, the note closes, the page says so and asks for it again.
- The screen stays on while somebody plays, where the phone's browser allows it.
- One cloth is one raga at one height, so what is heard again is what was played.
- Hindi and English. No account, no advertising, nothing sent anywhere. The camera's picture is never shown, saved or
  sent. After one visit it works with no network, and a phone's "Add to Home Screen" installs it.

## Run it

```sh
npm ci
npm run build && npm run preview
```

Then open http://localhost:4173. Node 22 or newer. A camera or microphone works on `localhost` or over HTTPS only. To put
it on the web, serve the `dist/` folder from any static host.

## How it works

- `src/core/`: the ragas and their phrases (`ragas.json`, with sources), the line, learning a movement, the cloth. No
  page, sound or camera in it.
- `src/sound/`: the tanpura and two voices, made in code; the same live and into a file.
- `src/see/`: the camera and the microphone. A face is read by
  [MediaPipe's face model](https://ai.google.dev/edge/mediapipe/solutions/vision/face_landmarker), in the browser. The
  library that runs it tries to send Google a log of its use; the page's security policy refuses every outside address.
- A hand or a foot needs no model: the program learns what the picture looks like still and moved. Nobody sits quite
  still, so it also learns how to take a small sway of the head or body out of the picture first (`src/core/learn.ts`).

## Checks

```sh
npm run check            # lint, types, and the rules: 100,000 notes of every raga, made-up people who tremble and tire
npm run build
node tools/check.mjs     # in a browser: one switch, two by hand, large letters, accessibility, the saved files
node tools/camera.mjs    # a drawn face, a drawn hand and a hiss as camera and microphone
node tools/delay.mjs     # from a movement to its note, with the processor slowed
node tools/sway.mjs      # the plain picture while the drawn head sways
node tools/offline.mjs   # with the network gone
node tools/sound.mjs     # renders each raga and measures it (needs ffmpeg)
```

| Measured, in headless Chromium on a cloud machine | Value | From |
|---|---|---|
| A key to its note, inside the page (the sound card adds more) | about 1 ms | `results/page.json` |
| A face's movement to its note; processor as it is, 4 and 6 times slower | 37, 26, 43 ms | `results/delay.json` |
| A hand's movement to its note, the same | 24, 26, 37 ms | `results/delay.json` |
| Held notes off their pitch, at most | 3 cents | `results/sound.json` |
| First visit, compressed | 358 KB | `results/offline.json` |
| The camera adds, once, compressed | 7.3 MB (18 MB unpacked) | `results/offline.json` |

## Limits

- Tried only with drawn faces and hands. Not on a real phone, not by a person, not with a real loudspeaker.
- On a slow phone the face model is too slow (about a quarter of a second at 6 times slower, when it was still used there). The program then watches the
  plain picture instead, which the table above shows. A small movement, an eyebrow, may not show in the plain picture:
  the face is used then, the note comes late, and the page says so.
- The plain picture, with a drawn head 120 points wide in a picture 320 wide (`results/sway.json`): an eyebrow is
  heard at least 11 times of 12 while the head sways by up to 1.5 points; at 3 points and slowly, many lifts are lost.
  A small fingertip beside the head is heard up to a sway of 0.75, mostly, and often not at 1.5.
- No note from a watched movement lasts longer than 20 seconds. Keys and fingers hold as long as they are held.
- Two hands cannot be told apart by the camera: with two, one plays by camera and the other by key or touch, or both by
  face.
- A jerk nobody meant sounds a note. Every note belongs, so it is a surprise and not a mistake.
- Only Yaman's and Bhoopali's resting notes have a source. A raga is far more than its notes, and is learnt from a teacher.

Listen: one minute of each raga, played by a made-up person, is in [`results/listen/`](results/listen/).

Code under the MIT licence. What is borrowed is listed in [CREDITS.md](CREDITS.md).
