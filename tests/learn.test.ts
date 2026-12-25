// Made-up people, 30 pictures a second, with 12 other channels moving as well.
import { describe, expect, it } from 'vitest';
import { Gate, Picture, learn } from '../src/core/learn';
import { Line } from '../src/core/line';
import { Player, type Heard } from '../src/core/play';
import { RAGAS, height } from '../src/core/ragas';
import { understand, type Frame } from '../src/core/sense';
import { RULES } from './rules';

const seeded = (s: number) => () => (s = (s * 16807) % 2147483647) / 2147483647;
const bell = (r: () => number) => Math.sqrt(-2 * Math.log(r() + 1e-9)) * Math.cos(6.283 * r());
const FPS = 30;
interface Person { far: number; noise: number; rise?: number; tremor?: number; hz?: number; tire?: number; drift?: number }
const PEOPLE: Record<string, Person> = {
  'an easy movement': { far: 0.5, noise: 0.01 },
  'a tiny range, an eyebrow': { far: 0.06, noise: 0.004 },
  'a tremor, five a second': { far: 0.4, noise: 0.01, tremor: 0.12, hz: 5 },
  'slow, 1.2 s to lift': { far: 0.3, noise: 0.01, rise: 1.2 },
  'one who tires to a third': { far: 0.4, noise: 0.01, tire: 0.33 },
  'a head that sinks': { far: 0.2, noise: 0.01, drift: -0.2 },
  'one switch': { far: 1, noise: 0, rise: 0.001 },
};

function run(p: Person, ragaIndex: number, seed: number) {
  const r = seeded(seed), other = Array.from({ length: 12 }, () => r()), T = 120;
  const lifts: [number, number][] = [];
  const up = p.rise ?? 0.15;
  for (let t = 14; t < T - 6; ) {
    const held = r() < 0.3 ? 2.6 : 0.5 + 0.5 * r();
    lifts.push([t, t + held + up]);
    t += held + up + 0.9 + 1.6 * r();
  }
  const all: [number, number][] = [[4, 5.2], [6.4, 7.6], [8.8, 10], ...lifts];
  const value = (t: number) => {
    let v = 0;
    for (const [a, b] of all) if (t > a && t < b + 0.15) v = Math.min(1, (t - a) / up) * Math.min(1, Math.max(0, (b + 0.15 - t) / 0.15));
    const tired = p.tire ? 1 - (1 - p.tire) * Math.min(1, Math.max(0, (t - 14) / 90)) : 1;
    return 0.3 + p.far * v * tired + (p.drift ?? 0) * Math.max(0, t - 10) / T + (p.tremor ? p.tremor * Math.sin(6.283 * p.hz! * t) * (0.3 + 0.7 * v) : 0) + p.noise * bell(r);
  };
  const frame = (t: number): Frame => ({ face: [...other.map((o, i) => o + 0.012 * bell(r) + 0.01 * Math.sin(t / 3 + i)), value(t)] });
  const still: Frame[] = [], moved: Frame[] = [];
  let i = 0;
  for (; i / FPS < 3; i++) still.push(frame(i / FPS));
  for (; i / FPS < 10.5; i++) moved.push(frame(i / FPS));
  const sense = understand(still, moved)!;
  const heard: Heard[] = [], player = new Player(new Line(RAGAS[ragaIndex], seeded(seed + 9)), (e) => heard.push(e));
  for (; i / FPS < T; i++) {
    const t = i / FPS;
    player.feed(t, sense.gate.feed(t, sense.read(frame(t))!));
  }
  const begun = heard.filter((e) => e.kind === 'lift'), used = new Set<number>(), delays: number[] = [];
  let missed = 0;
  for (const [a, b] of lifts) {
    const hit = begun.findIndex((e, k) => !used.has(k) && e.t >= a - 0.05 && e.t <= b + 0.3);
    if (hit < 0) missed++;
    else { used.add(hit); delays.push(begun[hit].t - a); }
  }
  delays.sort((a, b) => a - b);
  return { channel: sense.learnt.channel, kind: sense.kind, lifts: lifts.length, missed, extra: begun.length - used.size, delay: delays[delays.length >> 1], notes: heard.filter((e) => e.kind !== 'end').map((e) => e.note), id: RAGAS[ragaIndex].id };
}

describe.each(Object.entries(PEOPLE))('%s', (_, person) => {
  const runs = RAGAS.map((_r, i) => run(person, i, 7919 * (i + 1)));
  const sum = (f: (x: (typeof runs)[number]) => number) => runs.reduce((n, x) => n + f(x), 0);
  it('is learnt: the right channel every time', () => expect(runs.map((x) => `${x.kind}:${x.channel}`)).toEqual(runs.map(() => 'face:12')));
  it('has no lift missed and hardly one note nobody meant', () => {
    expect(sum((x) => x.missed)).toBe(0);
    expect(sum((x) => x.extra) / sum((x) => x.lifts)).toBeLessThan(0.01);
  });
  it('hears the note soon after the movement begins', () => {
    const middle = runs.map((x) => x.delay).sort((a, b) => a - b)[runs.length >> 1];
    expect(middle).toBeLessThan(person.rise && person.rise > 1 ? 0.45 : 0.12);
  });
  it('gives a line inside the rules', () => {
    for (const x of runs) x.notes.slice(1).forEach((b, i) => {
      const a = x.notes[i];
      if (a !== b) expect((height(b) > height(a) ? RULES[x.id].up : RULES[x.id].down).split(' ')).toContain(a[0] + b[0]);
    });
  });
});

describe('nothing to see', () => {
  it('is said honestly: stillness and noise are not a movement', () => {
    const r = seeded(3);
    const frames = (n: number): Frame[] => Array.from({ length: n }, () => ({ face: Array.from({ length: 12 }, () => 0.2 + 0.01 * bell(r)), picture: Array.from({ length: 64 * 48 }, () => 100 + 4 * bell(r)) }));
    for (let k = 0; k < 5; k++) expect(understand(frames(90), frames(210))).toBeNull();
  });
});

// Without a model: a small thing moves 2 pixels in a noisy 64 x 48 picture while the light changes.
describe('the picture without a model', () => {
  const r = seeded(77), W = 64, H = 48, room = Array.from({ length: W * H }, (_, i) => 90 + 50 * Math.sin(i / 7) * Math.cos(i / W / 5) + 20 * r());
  const pic = (v: number, light = 1) => Float32Array.from(room, (b, i) => {
    const x = i % W, y = (i / W) | 0;
    return (Math.hypot((x - 34) / 3, (y - 30 + 2 * v) / 6) < 1 ? 200 : b) * light + 4 * bell(r);
  });
  const many = (n: number, v: (i: number) => number) => Array.from({ length: n }, (_, i) => pic(v(i)));
  const p = new Picture(many(60, () => 0), many(150, (i) => Math.max(0, Math.sin(i / 12))));
  const see = (v: number, light = 1) => Array.from({ length: 40 }, () => p.value(pic(v, light))).reduce((a, b) => a + b) / 40;

  it('knows still from moved, and how far, in darker light too', () => {
    expect(Math.abs(see(0))).toBeLessThan(0.1);
    expect(see(0.5)).toBeGreaterThan(0.35);
    expect(see(1)).toBeGreaterThan(0.85);
    expect(Math.abs(see(0, 0.7))).toBeLessThan(0.15);
    expect(see(1, 0.7)).toBeGreaterThan(0.85);
  });
  it('is chosen when there is no face', () => {
    const still: Frame[] = many(90, () => 0).map((picture) => ({ picture, face: null }));
    const moved: Frame[] = many(210, (i) => (i % 70 < 35 ? 1 : 0)).map((picture) => ({ picture, face: null }));
    expect(understand(still, moved)?.kind).toBe('picture');
  });
  it('learns nothing from one channel of noise', () => {
    expect(learn([[1], [1.01]], [[1], [1.02]], 0.05)!.clear).toBeLessThan(1);
  });
});

// Rest is not where it was. Nobody is moving, so no note may stay; and the next movement must still be heard.
describe('when rest moves', () => {
  const SHIFTS: Record<string, { by: number; over: number; noise: number }> = {
    'a head that sinks quickly': { by: 0.4, over: 0.5, noise: 0.02 },
    'a head that sinks over half a minute': { by: 0.4, over: 30, noise: 0.02 },
    'a phone that is nudged': { by: 0.2, over: 0.2, noise: 0.02 },
    'a lamp switched on': { by: 1.6, over: 0.1, noise: 0.02 },
    'a shift the other way': { by: -0.5, over: 0.5, noise: 0.02 },
    'a small range shifted': { by: 0.05, over: 0.5, noise: 0.004 },
  };
  const play = (noise: number, far: number, value: (t: number) => number, seconds: number) => {
    const r = seeded(11), gate = new Gate({ channel: 0, sign: 1, rest: 0, noise, far, clear: far / noise });
    const notes: [number, number][] = [];
    for (let i = 0; i < seconds * FPS; i++) {
      const t = i / FPS, m = gate.feed(t, [value(t) + noise * 0.5 * bell(r)]);
      if (m.began) notes.push([t, seconds]);
      if (m.ended) notes[notes.length - 1]![1] = t;
    }
    return notes;
  };
  const lift = (t: number, at: number, long = 1) => (t > at && t < at + long ? 1 : 0);

  it.each(Object.entries(SHIFTS))('%s', (_, s) => {
    const far = s.noise < 0.01 ? 0.06 : 1;
    const shift = (t: number) => s.by * Math.min(1, Math.max(0, (t - 5) / s.over));
    const notes = play(s.noise, far, (t) => shift(t) + far * (lift(t, 60) + lift(t, 66)), 120);
    for (const [a, b] of notes) expect(b - a).toBeLessThan(15);
    for (const at of [60, 66]) expect(notes.some(([a, b]) => a >= at - 0.05 && a < at + 0.5 && b < at + 2)).toBe(true);
  });

  // And if the person does what anybody does, and goes on trying.
  it.each([0.2, 0.4, 0.6].flatMap((by) => [2, 3].map((every) => [by, every] as const)))('rest moves by %f while somebody lifts every %f s', (by, every) => {
    const lifts = Array.from({ length: 20 }, (_, i) => 3 + i * every);
    const notes = play(0.02, 1, (t) => (t > 5 ? by : 0) + lifts.reduce((n, at) => n + lift(t, at, 0.8), 0), 5 + 20 * every);
    for (const [a, b] of notes) expect(b - a).toBeLessThan(5);
    for (const at of lifts.filter((l) => l > 5 + 3 * every)) expect(notes.filter(([a]) => a >= at - 0.05 && a < at + 0.5)).toHaveLength(1);
    expect(notes.length).toBeLessThanOrEqual(lifts.length + 1);
  });

  it('a lift that overshoots, or a hold that trembles slowly, is not chopped', () => {
    const over = play(0.02, 1, (t) => lift(t, 5, 4) * (t < 5.5 ? 1.3 : 1), 20);
    const trembling = play(0.02, 1, (t) => lift(t, 5, 6) * (1 + 0.3 * Math.sin(6.283 * 3 * t)), 20);
    for (const [notes, long] of [[over, 4], [trembling, 6]] as const) {
      expect(notes).toHaveLength(1);
      expect(notes[0]![1] - notes[0]![0]).toBeGreaterThan(long - 0.1);
    }
  });

  it('a flicker in a long quiet does not become a note, however often it comes', () => {
    const notes = play(0.012, 0.84, (t) => (t % 7 > 5 && t % 7 < 5.6 ? 0.08 : 0), 60);
    expect(notes).toHaveLength(0);
  });

  it('a note held six seconds on purpose is held', () => {
    const notes = play(0.02, 1, (t) => lift(t, 5, 6), 20);
    expect(notes).toHaveLength(1);
    expect(notes[0]![1] - notes[0]![0]).toBeGreaterThan(5.9);
  });
});

describe('a phone where the face model is slow', () => {
  // A face that moves, and the same movement in the plain picture: 64 numbers, a few of which brighten.
  const r = seeded(21);
  const frame = (v: number): Frame => ({
    face: [0.2 + 0.005 * bell(r), 0.1 + 0.5 * v + 0.005 * bell(r)],
    picture: Array.from({ length: 64 }, (_, i) => 100 + 30 * Math.sin(i) + (i < 8 ? 60 * v : 0) + bell(r)),
  });
  const still = Array.from({ length: 90 }, () => frame(0)), moved = Array.from({ length: 200 }, (_, i) => frame(i % 60 < 30 ? 1 : 0));
  it('takes the plain picture, which is quicker, and otherwise the face', () => {
    expect(understand(still, moved)?.kind).toBe('face');
    expect(understand(still, moved, true)?.kind).toBe('picture');
  });
});
