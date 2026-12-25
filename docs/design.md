# Design: ताना-बाना · Tana-Bana

Warp and weft. In Hindi it is also what people say for the way lives are woven together. The repo stays `sur-instrument`.

## Who it is for

**A girl of nine with cerebral palsy**, in a chair, in a room where others make the music. Her hands do not go where she sends them. Her eyebrows do.
**A man after a stroke**, who sang at weddings and has not opened his mouth to sing since. **A grandmother** with one good finger. **Whoever sits beside them**, who sets the phone up and would like to play too, not only to help.

All of them have been given things that beep when touched, and been praised for it. They notice. This must be an instrument: what comes out has to be worth hearing by somebody in the next room who does not know who is playing.

## The moment

The drone is already sounding. The screen says: "कुछ ऐसा कीजिए जो आपके लिए आसान हो।" (Do something that is easy for you.) She lifts one eyebrow. A note opens over the drone, as wide as the eyebrow is high; it is in tune; a thread of madder red runs across the loom. She lets go, and it closes. She lifts again, and it is the *next* note.

Protect this: **no menu, no choice and no explanation stand before it.** One touch by anybody ("शुरू", which the browser needs before it may make sound), the camera question, ten seconds, a note.

## The three ideas

**1. One movement is enough for a whole raga.**

| You | The music |
|---|---|
| lift | the next note of the line opens |
| lift more, or less | it is louder and brighter, or softer (as long as you hold, moment by moment) |
| let go | it closes |
| **lift and hold** | after about a second the note glides on, by the raga's own way, to a note where one may rest, and stays |
| wait | nothing is lost. The drone goes on; the cloth waits |

Quick lifts travel, a long one comes home. That is a real choice made with one bit, and a person with one switch has the same music as anybody. The line itself knows the way up, the way down, the resting notes, and the shape of an *alap*: low first, then higher, then home.

There is a second way, **पहुँच** (reach), for those who can hold different heights: how far you move chooses *where* the line goes, still by legal steps. It is offered afterwards, never asked about at the start. If time is short, it is cut.

**2. It learns the person, not the person it.** "Be still" for three seconds, "do something easy" for seven. From everything that moved, it takes the one thing that stood out most clearly from that person's own stillness, with its own size. No list "head / eyebrow / mouth" to choose from: people often do not know what they can do.
Then: **open at once, close slowly.** The note opens as soon as the movement leaves the person's own trembling behind, and closes only when it has been down for 0.22 s. So a tremor does not chop it, and there is no filter that makes it late. When somebody tires and lifts less, the line it must cross comes down to them. When a head sinks, the rest position follows.

**3. What you play is woven.** The drone is the warp: it is there before you come. Your notes are the figures laid in by hand, as in *jamdani*. In the end there is a piece of cloth that shows what you played, and it is yours to keep.

## What the prototype showed

`prototype/` has the line, the learning, the sound and the loom, to try with any key or a finger (`python3 -m http.server` there). No person has played it and nobody has heard it: it was measured, and looked at in pictures.

![The loom, on a phone and a desk, after 26 seconds of made-up playing. The held notes are the tall figures, and where a held note glided on, the figure bends](pictures/the-loom.jpg)

Made-up people, 18 runs each, a camera's 30 pictures a second, 12 other channels moving as well (`prototype/measure.mjs`, `results/prototype-movement.json`):

| | Lifts | Missed / too many | Middle delay, movement to note | The usual way, one fixed line: missed / too many |
|---|---|---|---|---|
| easy | 741 | 0 / 0 | 64 ms | 0 / 0 |
| tiny (an eyebrow, 3.5% of the range) | 741 | 0 / 3 | 99 ms | 0 / 39 |
| tremor, five a second | 741 | 0 / 0 | 73 ms | 0 / 27 |
| slow, 1.2 s to lift | 564 | 0 / 0 | 399 ms | 0 / 117 |
| tires to a third | 741 | 0 / 0 | 73 ms | 291 / 531 |
| head sinks | 741 | 0 / 0 | 74 ms | 240 / 978 |
| one switch | 783 | 0 / 0 | 21 ms | 0 / 0 |

- The right one of 13 channels was found in every run. Every one of about 7,300 notes kept the raga's rules, checked by a table written apart from the program, and every long hold ended on a resting note. The checker did its work: it caught a step in Desh (high Re straight to Sa) that the sources I found do not give.
- Those delays hold the person's own rise and the wait for the next picture. The camera, the model and the loudspeaker come on top.
- **The eyebrow works with the face model.** `@mediapipe/tasks-vision` gave `browInnerUp` 0.09 to 0.15 at rest and 0.95 lifted, in 23 ms a picture on this machine's processor (`results/prototype-face.json`). **A drawn face is enough for that**, so tests need no photo of anybody.

  ![The drawn face](pictures/drawn-face.jpg)

- **A foot, a finger, a shoulder need no model at all.** Learn what the picture looks like still and what it looks like moved, and measure how far today's picture has gone from the one to the other. A made-up thing moving 2 pixels in a noisy 64 × 48 picture gave 0.00 still, 0.67 half way, 1.11 moved, and the same with 30% less light.
- The voice was within 9 cents of its note in all 19 that stood long enough to measure; the loudest peak was 0.35 of full.

**What it did not show, and what is weak:**
- **The line is still a ladder.** "S R G M P D N S' N D P M G R S" breaks no rule and is an exercise, not music. This is the most important thing to make better: see Milestone 1.
- Whether the voice is beautiful. A spectrum cannot say. It goes first in `for-people.md`.
- Jerks nobody meant. They will sound a note. Because every note belongs, that is a surprise and not a mistake; do not try to be clever about it.
- Held figures are blocks with a small roof. They should swell and taper like a *buti*.

## The ragas

Eight, one for each part of the day. **The app opens with the raga of this hour**, and says so in one line. Others can be chosen, with no scolding about the time.

| Raga | When | Up | Down | Main note, its partner |
|---|---|---|---|---|
| [Bhairav](https://en.wikipedia.org/wiki/Bhairav_(raga)) | early morning | S r G m P d N S' | S' N d P m G r S | [d, r, both swaying slowly](https://shankarmahadevanacademy.com/raga/bhairav/) |
| [Jaunpuri](https://en.wikipedia.org/wiki/Jaunpuri_(raga)) | late morning | S R m P d n S' | S' n d P m g R S | d, g |
| [Brindabani Sarang](https://ragajunglism.org/ragas/sarang/) | midday | S R m P N S' | S' n P m R (N) S | R, P |
| [Bhimpalasi](https://en.wikipedia.org/wiki/Bhimpalasi) | afternoon | n. S g m P n S' | S' n D P m g R S | m, S |
| [Yaman](https://ragajunglism.org/ragas/yaman/) | evening | S R G M P D N S' ([NIOS](https://www.nios.ac.in/media/documents/Hindustani_Music_242/hindustanimusictheorybook1/HMB1Ch2.pdf)) | S' N D P M G R S | G, N; Pa is a resting note |
| [Bhoopali](https://en.wikipedia.org/wiki/Bhoopali) | early night | S R G P D S' | S' D P G R S | G, D |
| [Desh](https://ragajunglism.org/ragas/desh/) | night, the rains | S R m P N S' | S' n D P, m G R, G S | R, P (some say P, R) |
| [Malkauns](https://en.wikipedia.org/wiki/Malkauns) | deep night | S g m d n S' | S' n d m g S | m, S. No Pa: **the drone's Pa string must be tuned to Ma** |

Small letters are komal; m is the plain Ma, M the sharp one.

- These come from search results; the pages could not be opened here. **Resting notes were found only for Yaman.** For the rest, use the main note, its partner and Sa, and Pa where the table shows it, and mark them "to be checked" in `for-people.md`. Sources disagree on Desh's main note, on the hour of some, and on characteristic phrases: say so in the app's page about ragas, in one honest line.
- One file, `ragas.json`: ladders, resting notes, phrases, hour, sources. A second table written from the sources by hand, in the tests, checks what the first one plays.
- Respect: the app never says "you are singing Yaman". It says "यमन के सुरों में" (in the notes of Yaman), and that a raga is far more than its notes and is learnt from a teacher.
- Tuning is pure, to the drone (5/4, 3/2, 5/3 …), not the piano's. Performers do not keep to one table; do not claim that this is the true one.

## Sound

All of it is made in code (`prototype/sound.js` is a start, and may be thrown away).

- **Tanpura**: four strings, low Pa (or Ma), Sa, Sa, low Sa, made once at the start and played again and again. Its shimmer (*jivari*) is the overtones blooming one after another; there is a [real string model](https://pureadmin.qub.ac.uk/ws/files/94023894/25_DAFx_16_paper_08_PN.pdf) if ours is not good enough. Tiny differences each time, so that the round never sounds like a loop.
- **One voice**, between a reed and somebody humming. It never starts and stops, it opens and closes: 60 ms or more to open, so no attack can startle. Notes that follow closely are joined by a slide. After 0.7 s a slight sway; in Bhairav a slow one on r and d.
- The second player has a voice of their own, lower and woodier. Both share the drone and the raga. **They never collide:** when one opens a note while the other holds, the line takes a note that agrees with the held one (the same, Sa, a third, fourth, fifth or sixth of this raga) if a legal step leads there, else goes on as it would.
- Sa can be moved to a comfortable place (three buttons: low, middle, high). Default about 207 Hz, for small loudspeakers.
- Nothing louder than −6 dBFS, and nothing that rises by more than 12 dB in a tenth of a second.
- The microphone hears the drone from the loudspeaker. So "be still" is learnt **with the drone sounding**, and breath is taken from the band above 2 kHz against it. If it still opens by itself, say "headphones help here".

## Look

**A loom in a dark room, and the light falls on the cloth.** Nothing glows or bursts.

| Role | Colour |
|---|---|
| Room, unwoven warp | jaggery black `#241a16`, threads `#cdbb9b` at 20% |
| Cloth, words on the dark | unbleached cotton `#e9dcc3`, `#f1e6d2` |
| The notes | dyes: madder `#8e2f25` (Sa), turmeric, pomegranate, indigo `#22416b` (Pa), iron and jaggery black, and mixtures |
| Focus | a doubled cotton thread, 4 px |

- Left to right is low to high, a figure's height is how long you held, its width how far you lifted. So nothing is told by colour alone. On a wide screen the figures keep to the middle half and the cloth has a woven border.
- The four strings of the tanpura are four threads of the warp, and swing when they sound. That is all that moves when nobody plays.
- The cloth moves only while there is sound: a pause costs nothing and leaves no hole.
- Two players: two families of dye, madder and indigo, on one cloth. Neither is the big one.
- Words: Hind or Mukta (`@fontsource`, OFL), 22 px and more. Buttons on a strip of cloth at the bottom, few and large; they fade while somebody plays and come back at a touch.
- **No picture** ("सिर्फ़ आवाज़"): the screen goes dark, with one word. Reduced motion: the strings do not swing, and the cloth moves by whole figures.
- **The camera's picture is not shown** while playing. People who dislike seeing themselves should not have to. While learning, a small outline shows only whether a face is in view, and a word says when it is too dark. A dot of madder is there as long as the camera is on.

## What is on the page

1. **First sight**: the loom, "ताना-बाना", one line ("कुछ भी हिलाइए, और सुर लगेगा", move anything, and a note will come), one large button "शुरू कीजिए", and small below it "without the camera" (a key, a switch, a finger, breath).
2. **Learning**: the drone begins. "ज़रा थम जाइए" (rest a moment), then "कुछ ऐसा कीजिए जो आसान हो, दो-तीन बार". The threads move with what it sees, so one knows that one is seen. If nothing stood out it blames nobody: "मुझे ठीक से दिखा नहीं। फिर से देखूँ?" (I did not see it well. Shall I look again?), and offers a key.
3. **Playing.** A key, a touch or a switch always plays as well, whatever was learnt. Below: "साथ में" (together), "राग", "नया सीखो" (learn again), "पूरा हुआ" (finished).
4. **Together**: the second person does their own ten seconds, while the first goes on holding the drone. Two faces are told apart by left and right, or one has the camera and the other a key.
5. **Finished**: the cloth is taken from the loom and lies whole on the screen. Keep it (picture as PNG, sound as WAV), hear it again, weave another. It is kept on this device until they delete it. What is kept is the *list of notes and levels*, small and exact, and both files are made from it. **Never a picture from the camera.**
6. **For the one who helps**: half a page. Where to put the phone, light from the front, let them find it, wait longer than feels comfortable, do not say "well done" after every note.

Every screen works with one switch: scanning is on when the first key pressed is a space or Enter and nothing else follows, two seconds a button, adjustable.

## How it is built

- TypeScript and Vite, no framework, a canvas and the Web Audio API. Installable, works offline after the first visit. An APK is optional and last.
- `src/core/` has no page in it: `learn` and `gate`, `picture`, `line`, `ragas.json`, `cloth` (notes to figures), `record`. `src/sound/` renders the same way live and offline. `src/see/`: the camera and the model.
- **The model**: `@mediapipe/tasks-vision` (Apache 2.0) and its [face model](https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task) (3.8 MB, may be committed, with its licence in CREDITS). The program part is 13.8 MB: **over the 10 MB limit for a commit**, so the build copies it from `node_modules`. It is served from our own address, kept for offline use, and fetched only when the camera is chosen, with a word about the size ("18 MB, once"). While it loads, the way without a model already works.
- Both ways of seeing run while learning, and the clearer one wins. The face model sees brows, mouth, cheeks, eyes and how the head is turned. Blinks are left out: they come by themselves.
- The model runs in a worker, if it can there; the newest picture only, no queue. `requestVideoFrameCallback` for the time a picture was taken. Ask for 320 × 240 at 60 a second and be content with 30.
- `AudioContext({ latencyHint: 'interactive' })`. No `await` between a key and its note.
- The page asks nothing from anywhere else. A test proves it, and that no picture reaches storage.

## Choices not taken

- **Height of the hand chooses the pitch, freely** (as with a theremin): it asks for exactly what these players do not have, and most of it is out of tune.
- **Every lift the same note, or a note by chance.** The first is a doorbell; with the second one soon hears that it does not matter what one does.
- **Rewards, levels, stars, "Good job!"** It is an instrument.
- **Sound samples and ready-made accompaniment**: then it is the record that sounds good.
- **A list of movements to choose from**: it asks people to name what they cannot do.
- **A smoothing filter** (such as the [1€ filter](https://cristal.univ-lille.fr/~casiez/1euro)) in front of the gate: it trades trembling for lateness. Use it for *how loud*, not for *when*.
- Tabla and rhythm: they would make every player late.

[AUMI](https://apps.apple.com/gb/app/aumi/id647002265) has let people play by moving before a camera for years, and [grew out of work with students with severe cerebral palsy](https://docstore.library.uvic.ca/Serials/Titles/Music-and-medicine/2011%203-3/367-599-1-SM.pdf). We copy nothing from it, and should name it with thanks in the README. From [a study of another camera instrument](https://proceedings.cmbes.ca/index.php/proceedings/article/download/76/72/156), read only through a search result: children move out of the camera's view. So the note must not hang when a face is lost: it closes softly, and the threads say "I cannot see you".

## Risks

| Risk | What we do |
|---|---|
| It sounds like scales | Milestone 1, before anything else is built on it |
| A phone of middle price is too slow for the face model | at under 12 pictures a second, say so in the learning step and offer the way without a model. Measure with the processor slowed 4 and 6 times |
| The whole is late: camera 30 to 60 ms, model 20 to 60, loudspeaker 30 to 150 on Android | measure each part apart and write it in `results/`. Aim: under 150 ms with the camera, under 50 with a key, *without* the loudspeaker, which only a person can measure |
| The light changes, someone walks behind | the way without a model is asked again quietly when "still" no longer looks like still for 10 s |
| A raga is shown wrongly | sources beside each, a second table in the tests, and a musician's ear asked for in `for-people.md` |
| Someone moves until it hurts | after ten minutes the drone grows quieter and the page says "थोड़ा आराम?" (a little rest?) once. No claims about therapy, anywhere |

## Milestones

1. **The line is music.** Ragas as phrases, not ladders: three to six short phrases for each raga, taken from the sources' own (*pakad*), joined by legal steps; a phrase waits on a note, turns, repeats with one note more. Holding and settling as in the prototype. All eight ragas, both tables.
   *Check:* 100,000 notes in each raga with no broken rule; long holds always rest; no run of more than five steps one way in more than a tenth of the phrases; no phrase of four notes said more than twice running; each raga's own phrase heard within the first 20 lifts; an audio file of a minute of each for the owner.
2. **The sound.** Tanpura, voice, slides, levels, two voices, the no-collision rule.
   *Check:* rendered and measured: every held note within 10 cents, the limits for loudness and rise, no click (largest jump between samples), the drone's round never twice the same.
3. **The key plays, the loom weaves.** First screen, playing, finished, kept, no picture, two languages.
   *Check:* the moment by key alone; pictures at 390, 820, 1440 and 360 × 640 at 200% text; one switch goes through every screen; the time from key to note.
4. **It learns you.** Camera, face model, the way without a model, breath.
   *Check:* the made-up people of the table above, now through the real program with a drawn face and drawn hands as the camera (`canvas.captureStream`, `prototype/face/`), with no worse numbers than above; a wrong light, a lost face, nobody in view, permission refused; breath with the drone playing.
5. **Together.** Two people, two dyes, two voices. *Check:* two drawn faces, and a face with a key: neither ever plays the other's note.
6. **Finishing.** Offline, installing, about the ragas, for the one who helps, the rest, then "Done means" in RULES.md. Remove `prototype/`.

If time is short, cut in this order: the APK, "reach", breath, hearing it again, the eighth raga and the seventh. Never the ten seconds, the open-at-once rule, the hold that comes home, the second player, or the cloth to keep.
