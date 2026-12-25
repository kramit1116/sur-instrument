import { describe, expect, it } from 'vitest';
import { Line, agrees, steps } from '../src/core/line';
import { Player, type Heard } from '../src/core/play';
import { RAGAS, height } from '../src/core/ragas';
import { RULES } from './rules';

const seeded = (s: number) => () => (s = (s * 16807) % 2147483647) / 2147483647;

describe.each(RAGAS)('two players in $id', (r) => {
  it('mostly agree with what the other holds, and each keeps the rules', () => {
    const a = new Line(r, seeded(3)), b = new Line(r, seeded(4)), random = seeded(5);
    let held = a.step(), good = 0, last = b.step(), could = 0;
    for (let i = 0; i < 20_000; i++) {
      if (random() < 0.3) held = a.step(last);
      const before = last;
      // Whether any one step would have agreed: only then can it be asked for.
      const can = [before, ...(steps(r).get(before) ?? [])].some((n) => agrees(n, held));
      last = b.step(held);
      if (last !== before) {
        const way = height(last) > height(before) ? RULES[r.id].up : RULES[r.id].down;
        expect(way.split(' '), `${before}>${last}`).toContain(before[0] + last[0]);
      }
      if (can) { could++; if (agrees(last, held)) good++; }
    }
    expect(good / could).toBeGreaterThan(0.9);
  });
});

describe('the hold', () => {
  it('opens the next note on a lift, glides home when held, and ends once', () => {
    const heard: Heard[] = [], p = new Player(new Line(RAGAS[4], seeded(1)), (e) => heard.push(e));
    const feed = (t: number, open: boolean, was: boolean) => p.feed(t, { open, began: open && !was, ended: !open && was });
    let was = false;
    for (let i = 0; i < 700; i++) {
      const t = i / 100, open = (t > 0.5 && t < 0.8) || (t > 1 && t < 1.3) || (t > 1.5 && t < 6);
      feed(t, open, was);
      was = open;
    }
    expect(heard.filter((e) => e.kind === 'lift').map((e) => e.t)).toEqual([0.51, 1.01, 1.51]);
    expect(heard.filter((e) => e.kind === 'end').length).toBe(3);
    expect(heard.filter((e) => e.kind === 'glide').length).toBeGreaterThan(0);
    expect(RAGAS[4].rest).toContain(heard[heard.length - 1].note[0]);
  });
});
