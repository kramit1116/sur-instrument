// What somebody is shown of their own movement while they are still being learnt.
import { describe, expect, it } from 'vitest';
import { WIDE, HIGH } from '../src/core/learn';
import { glimpse, type Frame } from '../src/core/sense';

let s = 7;
const r = () => (s = (s * 16807) % 2147483647) / 2147483647 - 0.5;
const picture = (hand: number) =>
  Float32Array.from({ length: WIDE * HIGH }, (_, i) => {
    const x = i % WIDE, y = (i / WIDE) | 0;
    return (x > 30 && x < 40 && y > 36 - 8 * hand && y < 46 - 8 * hand ? 200 : 90 + 20 * Math.sin(x / 5)) + 3 * r();
  });

describe('a glimpse', () => {
  const senses: Record<string, (v: number) => Frame> = {
    face: (v) => ({ face: [0.1 + 0.01 * r(), 0.2 + 0.4 * v + 0.01 * r()] }),
    picture: (v) => ({ picture: picture(v) }),
    breath: (v) => ({ breath: 0.2 + 0.4 * v + 0.01 * r() }),
  };
  for (const [name, at] of Object.entries(senses))
    it(`of a ${name} rests when the person rests and rises when they move`, () => {
      const seen = glimpse(Array.from({ length: 60 }, () => at(0)));
      for (let i = 0; i < 30; i++) expect(seen(at(0))).toBeLessThan(0.1);
      expect(seen(at(1))).toBeGreaterThan(0.6);
    });
  it('of nobody is nothing', () => expect(glimpse([])({ face: null })).toBe(0));
});
