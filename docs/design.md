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

All of it is made in code.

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
   *Check:* the made-up people of the table above, now through the real program with a drawn face and drawn hands as the camera (`canvas.captureStream`, `tools/drawn-face.js`), with no worse numbers than above; a wrong light, a lost face, nobody in view, permission refused; breath with the drone playing.
5. **Together.** Two people, two dyes, two voices. *Check:* two drawn faces, and a face with a key: neither ever plays the other's note.
6. **Finishing.** Offline, installing, about the ragas, for the one who helps, the rest, then "Done means" in RULES.md.

If time is short, cut in this order: the APK, "reach", breath, hearing it again, the eighth raga and the seventh. Never the ten seconds, the open-at-once rule, the hold that comes home, the second player, or the cloth to keep.

## As built (2026-12-25)

- After review: the strip has two buttons, "More" and "Finished"; "Together", the raga, "Sound only" and "Learn again"
  are on the sheet behind "More". While learning, one madder thread follows the person. The second player is also
  invited by their first hand that stays for a second. The light on a cloth being heard goes the way the music does,
  from the foot of the cloth upward, because that is how it was woven.
- If the room turns much darker than it was when somebody was learnt, their face can close a note but not open one: a
  face model reading a face it can hardly see gave notes nobody asked for.
- Reach (the height of a movement choosing the pitch) and the APK are cut.
- The face model runs on the page's own thread, not in a worker. With the processor slowed 6 times its note came in
  233 ms, past the 150 aimed for. So under 15 pictures a second while learning, the plain picture is taken if it saw the
  movement too (35 ms, `results/delay.json`), and the model is stopped. If it did not, the face is used and the page says
  that the note comes late.
- The plain picture is made small by averaging every camera point, and a small shift of the person (sideways, up, and
  the light) is seen around the moving part and taken out. Without this a sway of a hundredth of the face's width lost
  up to half the notes of an eyebrow. When the movement is the whole head this reading loses it, and the picture is
  then read as it is. `tools/sway.mjs` checks both; more than about 2% of the face's width of sway still loses notes.
- No note opened by a watched movement lasts longer than 20 s, whatever stirs; the lowest place of its last seconds
  becomes rest.
- A movement that has come down more than an opening movement, and by at least 35% of its height, and stays there for
  0.3 s, closes the note, and that place is rest. So a sagging hold of that size ends its note.
- A movement grown tired is followed down to 15% of what was first shown, not further.
- An open note whose movement has not stirred for 9 s is closed, and where it stands becomes rest. This stands in for
  "asked again quietly" below, which is not built. A hold longer than that is cut.
- With one switch the buttons are asked for by a hold of 5 s, or come after 90 s of rest; not after 8 s as first built.
- The camera path does not show an outline of the face, only the words "I can see a face" while learning.
- While learning, the threads move with what is seen. "Be still" is measured with the drone sounding.
- The made-up people are in `tests/learn.test.ts`; the drawn face, hand and hiss go through the built program in
  `tools/camera.mjs`.
- A cloth has one raga and one height, because it is heard again in them. Another of either begins a new cloth; the one
  before is kept if it has three notes or more.
- With no picture for 0.8 s, an empty picture, or a camera or microphone taken away, an open note closes. A lost camera
  or microphone is said, and asked for again every 5 s and when the page is shown again.
- The screen is asked to stay on while learning, playing and hearing a cloth.
- The face library sends a usage log to its maker. A content security policy in the built page refuses it.

