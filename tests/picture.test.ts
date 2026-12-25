// A made-up head in the small picture, with soft edges so that it can be moved by parts of a point.
import { describe, expect, it } from 'vitest';
import { BLOCK, Gate, HIGH, LONGEST, Picture, WIDE, learn, shrink } from '../src/core/learn';

const soft = (d: number) => 1 / (1 + Math.exp(d * 2.5));
const seeded = (s: number) => () => (s = (s * 16807) % 2147483647) / 2147483647;

/** `brow` is how far the eyebrows are raised, 0 to 1; `dx` and `dy` how far the whole head has moved, in points. */
function head(brow: number, dx: number, dy: number, r: () => number) {
  const out = new Float32Array(WIDE * HIGH);
  for (let y = 0; y < HIGH; y++)
    for (let x = 0; x < WIDE; x++) {
      const u = x - 32 - dx, v = y - 24 - dy;
      let g = 150 + (90 - 150) * soft((Math.hypot(u / 12, v / 16) - 1) * 12);
      for (const side of [-1, 1]) g += (25 - g) * soft(Math.abs(u - side * 5) - 3) * soft(Math.abs(v + 6 + 0.8 * brow) - 0.8);
      for (const side of [-1, 1]) g += (220 - g) * soft(Math.hypot(u - side * 5, v + 2) - 1.5);
      out[y * WIDE + x] = g + (r() - 0.5) * 4;
    }
  return out;
}

function heard(steady: boolean, phase: number) {
  const r = seeded(7 + Math.round(phase * 100)), FPS = 15;
  const sway = (t: number) => [0.5 * Math.sin((6.283 * t) / 7 + phase), 0.3 * Math.sin((6.283 * t) / 9 + 2 * phase)] as const;
  const at = (t: number, brow: number) => head(brow, ...sway(t), r);
  const up = (t: number, from: number, n: number) => (t >= from && t < from + n * 1.4 && (t - from) % 1.4 < 0.7 ? 1 : 0);
  const still: Float32Array[] = [], moved: Float32Array[] = [];
  for (let t = 0; t < 2.5; t += 1 / FPS) still.push(at(t, 0));
  for (let t = 2.5; t < 9.5; t += 1 / FPS) moved.push(at(t, up(t, 3, 3)));
  const even = (_: unknown, i: number) => i % 2 === 0, odd = (_: unknown, i: number) => i % 2 === 1;
  const p = new Picture(still.filter(even), moved.filter(even), steady);
  const l = learn(still.filter(odd).map((f) => [p.value(f)]), moved.filter(odd).map((f) => [p.value(f)]), 0.05);
  if (!l) return 0;
  const gate = new Gate(l), hit = Array<number>(12).fill(0);
  for (let t = 10; t < 28; t += 1 / FPS) {
    if (gate.feed(t, [p.value(at(t, up(t, 10.7, 12)))]).began) {
      const i = Math.floor((t - 10.7) / 1.4);
      if (i >= 0 && i < 12) hit[i]++;
    }
  }
  return hit.filter((n) => n === 1).length;
}

describe('the plain picture, with a head that is never quite still', () => {
  it('hears an eyebrow, lift after lift, wherever the sway was when it was learnt', () => {
    for (let k = 0; k < 6; k++) expect(heard(true, k)).toBeGreaterThanOrEqual(11);
  });

  it('did not, with the sway left in', () => {
    const all = [0, 1, 2, 3, 4, 5].reduce((n, k) => n + heard(false, k), 0);
    expect(all).toBeLessThan(66);
  });

  it('counts every camera point when it makes the picture small', () => {
    const rgba = new Uint8ClampedArray(WIDE * HIGH * BLOCK * BLOCK * 4);
    // One white point in the last place of the first block.
    rgba.set([255, 255, 255, 255], 4 * ((BLOCK - 1) * WIDE * BLOCK + BLOCK - 1));
    const small = shrink(rgba);
    expect(small[0]).toBeCloseTo(255 / BLOCK ** 2, 1);
    expect(small[1]).toBe(0);
  });
});

describe('a last resort', () => {
  it('lets no note run on for ever, when rest has moved and the movement cannot pass where it went', () => {
    const gate = new Gate({ channel: 0, sign: 1, rest: 0, noise: 0.02, far: 1, clear: 50 });
    const lifts: number[] = [];
    let longest = 0, since = 0;
    for (let t = 0; t < 100; t += 1 / 30) {
      // Rest moves to 0.7 after 5 s; the person goes on trying to 1, every 4 s.
      const v = (t < 5 ? 0 : 0.7) + (t > 6 && t % 4 < 1 ? 0.3 : 0);
      const m = gate.feed(t, [v]);
      if (m.began) { lifts.push(t); since = t; }
      if (m.open) longest = Math.max(longest, t - since);
    }
    expect(longest).toBeLessThanOrEqual(LONGEST + 0.1);
    expect(lifts.filter((t) => t > 40).length).toBeGreaterThan(10);
  });
});
