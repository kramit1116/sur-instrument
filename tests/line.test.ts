import { describe, expect, it } from 'vitest';
import { Line } from '../src/core/line';
import { RAGAS, height, inRange, ragaOfHour } from '../src/core/ragas';
import { RULES } from './rules';

export const seeded = (s: number) => () => (s = (s * 16807) % 2147483647) / 2147483647;

/** Pairs of letters that the hand-written table does not allow in that direction. A repeated note is allowed. */
function broken(id: string, notes: string[]) {
  const bad: string[] = [];
  notes.slice(1).forEach((b, i) => {
    const a = notes[i];
    if (a === b) return;
    const way = height(b) > height(a) ? RULES[id].up : RULES[id].down;
    if (!way.split(' ').includes(a[0] + b[0])) bad.push(`${a}>${b}`);
  });
  return bad;
}

/** 100,000 notes of lifts and long holds, as a player would give them. */
function play(id: string, seed: number, count = 100_000) {
  const r = RAGAS.find((x) => x.id === id)!, random = seeded(seed), line = new Line(r, seeded(seed + 1));
  const notes: string[] = [], phrases: string[][] = [], restless: string[] = [];
  while (notes.length < count) {
    notes.push(line.step());
    if (line.fresh || !phrases.length) phrases.push([]);
    phrases[phrases.length - 1].push(line.note);
    if (random() < 0.15) {
      let n: string | null, left = 12;
      while ((n = line.settle()) && left--) { notes.push(n); phrases[phrases.length - 1].push(n); }
      if (!r.rest.includes(line.note[0])) restless.push(line.note);
    }
  }
  return { r, notes, phrases, restless };
}

describe.each(RAGAS.map((r) => r.id))('the line of %s', (id) => {
  const { r, notes, phrases, restless } = play(id, 101);

  it('breaks no rule in 100,000 notes and stays in range', () => {
    expect([...new Set(broken(id, notes))]).toEqual([]);
    expect(notes.every(inRange)).toBe(true);
  });

  it('brings every long hold to a resting note', () => {
    expect(restless).toEqual([]);
  });

  it('seldom runs more than five steps one way', () => {
    const long = phrases.filter((p) => {
      let run = 0, way = 0;
      return p.slice(1).some((n, i) => {
        const d = Math.sign(height(n) - height(p[i]));
        run = d && d === way ? run + 1 : d ? 1 : 0;
        way = d;
        return run > 5;
      });
    });
    expect(long.length / phrases.length).toBeLessThan(0.1);
  });

  it.each([101, 7, 2024])('never says a phrase of four notes more than twice running (player %i)', (seed) => {
    const s = seed === 101 ? notes : play(id, seed).notes;
    for (let size = 4; size <= 8; size++) {
      let same = 0;
      for (let i = size; i < s.length; i++) {
        same = s[i] === s[i - size] ? same + 1 : 0;
        expect(same, `${s.slice(i - 3 * size + 1, i + 1).join(' ')}`).toBeLessThan(2 * size);
      }
    }
  });

  it("is heard in the raga's own phrase within the first twenty lifts, whatever the chance", () => {
    const own = r.phrases[0].split(' ').slice(1).join(' ');
    for (let seed = 1; seed < 40; seed++) {
      const line = new Line(r, seeded(seed));
      expect(Array.from({ length: 20 }, () => line.step()).join(' ')).toContain(own);
    }
  });

  it('uses every phrase, and reaches up and comes home', () => {
    const all = ` ${notes.join(' ')} `;
    for (const p of r.phrases) expect(all, p).toContain(` ${p.split(' ').slice(1).join(' ')} `);
    expect(Math.max(...notes.map(height))).toBeGreaterThanOrEqual(12);
  });
});

describe('the hour', () => {
  it('has one raga for every hour', () => {
    for (let h = 0; h < 24; h++) expect(ragaOfHour(h)).toBeDefined();
    expect(ragaOfHour(19).id).toBe('yaman');
    expect(ragaOfHour(0).id).toBe('desh');
    expect(ragaOfHour(3).id).toBe('malkauns');
  });
});
