// Runs in the browser: a minute of made-up playing in one raga, rendered offline with the program's own sound.
import { Line } from '../src/core/line';
import { Player } from '../src/core/play';
import { raga, ratio } from '../src/core/ragas';
import { makeSound } from '../src/sound/sound';

const seeded = (s: number) => () => (s = (s * 16807) % 2147483647) / 2147483647;

export async function render(id: string, { seconds = 60, voices = true, drone = true, two = false, rate = 44100 } = {}) {
  const ctx = new OfflineAudioContext(2, seconds * rate, rate), r = raga(id);
  const sound = makeSound(ctx, { ma: !r.up.includes('P'), random: seeded(5), voices, drone });
  sound.drone(seconds);
  const random = seeded(11), lifts: [number, number, number][][] = [[], []];
  for (const who of two ? [0, 1] : [0]) {
    let t = 5 + who * 2.3;
    while (t < seconds - 4) {
      const held = random() < 0.3 ? 1.8 + 1.8 * random() : 0.35 + 0.6 * random();
      lifts[who].push([t, t + held, 0.4 + 0.6 * random()]);
      t += held + 0.35 + 0.9 * random();
    }
  }
  const events: { t: number; who: number; kind: string; note: string }[] = [];
  const players = [0, 1].map((who) => new Player(new Line(r, seeded(21 + who)), (e) => {
    const v = sound.voices[who];
    events.push({ t: e.t, who, kind: e.kind, note: e.note });
    if (e.kind === 'end') return v.level(0, e.t);
    v.note(ratio(e.note), e.kind, e.t, r.id === 'bhairav' && 'rd'.includes(e.note[0]));
    if (e.kind === 'lift') v.level(lifts[who].find(([a, b]) => e.t >= a && e.t < b)![2], e.t);
  }));
  const was = [false, false];
  for (let i = 0; i < seconds * 100; i++) {
    const t = i / 100;
    for (const who of two ? [0, 1] : [0]) {
      const open = lifts[who].some(([a, b]) => t >= a && t < b);
      players[who].feed(t, { open, began: open && !was[who], ended: !open && was[who] }, players[1 - who].note);
      was[who] = open;
    }
  }
  const buffer = await ctx.startRendering();
  return { left: buffer.getChannelData(0), right: buffer.getChannelData(1), events };
}
