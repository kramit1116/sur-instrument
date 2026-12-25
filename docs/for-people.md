# What only a person can judge

Nothing here has been heard or tried by a person yet.

## First: is it beautiful? (5 minutes)

Play two or three of the files in `results/listen/` on a phone speaker and with headphones. Is the voice one you would
want to make? Does the tanpura sound like a tanpura, or like a machine? Would somebody in the next room stop to listen?

## For a musician (15 minutes)

Read `results/lines.txt`: eighty notes of each raga as the program plays them.

- Does each sound like its raga, or only like its notes? Which phrase is wrong or missing?
- **Resting notes, to be checked.** Only Yaman and Bhoopali have a source for them. The others rest on the main note, its
  partner, Sa and sometimes Pa: Bhairav S d r P, Jaunpuri S d g P, Brindabani Sarang S R P, Bhimpalasi S m P, Desh S R P,
  Malkauns S m d.
- Sources disagree on the phrases of Jaunpuri, Bhimpalasi, Desh and Malkauns, on Desh's main note and on some hours.

The phrases are in `src/core/ragas.json`, each raga with the pages they come from. The pages were found by search and
could not be opened from the build machine.

- **How does each raga feel to play?** The list of ragas gives only the hour. One short line each, in your own words,
  would help somebody choose (it was not written here: that needs a musician).

## With the person it is for (15 minutes)

`npm ci && npm run build && npm run preview`, or the public address once there is one. Stand the phone in front of them,
press "शुरू कीजिए", and say as little as you can.

- Did the first movement they tried get seen? How long until they made a note on purpose?
- Did they smile, frown, look for where the sound came from?
- On an older phone (the face is then watched as a plain picture): does an eyebrow play every time while they sit as
  they usually sit? In a room with a fan, a window or people behind them, too?
- Did notes come that they did not mean? Did a note ever stay when they had let go?
- While it learns, do they see that the red thread is them? Do they play with it?
- When the person who helps rests a finger on the cloth and "साथ में?" comes up: is that welcome, or in the way?
- With one switch: can they hold it for five seconds to ask for the buttons, or must somebody else touch them?
- Did the delay between moving and hearing feel like their own doing?
- After ten minutes: are they tired? Do they want to stop, or not to?

## Hindi to check

Read `src/strings.ts` aloud. Least sure of: "साँस से" (with breath), "नया सीखो" (learn again, addressed to the program),
"सिर्फ़ आवाज़" (sound only), "करघा" for the screen one plays on, and the newer lines: "आपकी भौंह से सुर लगेगा", "अब छोड़िए, बटन आएँगे", "बटन चाहिए तो देर
तक दबाए रखिए, फिर छोड़िए", "पिछला कपड़ा", and the one about a slow phone. New:
"कैमरा रुक गया", the line over the list of ragas about a new cloth, "और" (more), "अब आप।" (now you), "साथ में?" (play together?), "नाम", "जैसे: मीना, पहली बार".

## On a real phone

Loudness over a small speaker; the delay through it; breath with the drone coming from the same phone (headphones may be
needed); does the screen stay on for ten minutes of play without a touch; after a phone call in the middle, does the
camera come back by itself; Android's "Add to Home Screen"; a screen reader on the buttons.
