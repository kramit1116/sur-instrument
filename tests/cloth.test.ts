import { describe, expect, it } from 'vitest';
import { LEAST, PLAIN, among, lit, readPiece, slight, trimmed, weave, type Event, type Piece } from '../src/core/cloth';

const e = (t: number, kind: Event['kind'], note = 'S', who = 0): Event => ({ t, who, kind, note, level: 0.7 });

describe('the cloth', () => {
  it('leaves no hole for a pause', () => {
    const quick = weave([e(0, 'lift'), e(1, 'end'), e(1.5, 'lift'), e(2, 'end')]);
    const slow = weave([e(0, 'lift'), e(1, 'end'), e(600, 'lift'), e(600.5, 'end')]);
    expect(slow.length).toBeCloseTo(quick.length, 5);
    expect(slow.figures[1].parts[0].from - slow.figures[0].parts[0].to).toBeCloseTo(PLAIN, 5);
  });
  it('gives even the shortest lift a figure', () => {
    const [f] = weave([e(0, 'lift'), e(0.01, 'end')]).figures;
    expect(f.parts[0].to - f.parts[0].from).toBeCloseTo(LEAST, 5);
  });
  it('keeps a glide in the same figure and grows while held', () => {
    const { figures } = weave([e(0, 'lift', 'R'), e(1.1, 'glide', 'S')], 3);
    expect(figures.length).toBe(1);
    expect(figures[0].open).toBe(true);
    expect(figures[0].parts.map((p) => p.note)).toEqual(['R', 'S']);
    expect(figures[0].parts[1].to - figures[0].parts[0].from).toBeCloseTo(3, 5);
  });
  it('lays two players side by side in the same time', () => {
    const { figures } = weave([e(0, 'lift', 'S', 0), e(0.5, 'lift', 'P', 1), e(2, 'end', 'S', 0), e(2.5, 'end', 'P', 1)]);
    expect(figures[1].parts[0].from - figures[0].parts[0].from).toBeCloseTo(0.5, 5);
  });
  it('never drops one to make room, and does not keep a stray note by itself', () => {
    const made = (n: number, lifts = 3): Piece => ({ v: 1, raga: 'yaman', sa: 207.65, made: `cloth ${n}`, events: Array.from({ length: lifts }, (_, i) => e(i, 'lift')) });
    let kept: Piece[] = [];
    for (let n = 0; n < 60; n++) kept = among(kept, made(n));
    expect(kept).toHaveLength(60);
    expect(kept[59].made).toBe('cloth 0');
    expect(among(kept, made(7, 4))).toHaveLength(60);
    expect(slight(made(0, 2))).toBe(true);
    expect(slight(made(0, 3))).toBe(false);
  });
  it('is read back only if it is a piece', () => {
    const p: Piece = { v: 1, raga: 'yaman', sa: 207.65, made: '2026-12-25T10:00:00Z', events: [e(3, 'lift'), e(4, 'end')] };
    expect(readPiece(JSON.parse(JSON.stringify(p)))).toBeTruthy();
    expect(readPiece({ ...p, events: [{ ...p.events[0], note: '<b>' }] })).toBeNull();
    expect(readPiece({})).toBeNull();
    expect(trimmed(p).events.map((x) => x.t)).toEqual([0.5, 1.5]);
  });
});

describe('the light on a cloth being heard', () => {
  const { figures } = weave([e(0.5, 'lift', 'S'), e(1.5, 'end', 'S'), e(10, 'lift', 'G'), e(11.1, 'glide', 'P'), e(12, 'end', 'P')]);
  it('lies on the figure that sounds, and climbs it', () => {
    const [a] = lit(figures, 0.6), [b] = lit(figures, 1.4);
    expect(a.note).toBe('S');
    expect(b.u - a.u).toBeCloseTo(0.8, 5);
    expect(lit(figures, 11.5)[0].note).toBe('P');
  });
  it('waits on the last figure through a silence that the cloth has folded away', () => {
    expect(lit(figures, 0)[0]).toEqual(lit(figures, 0.5)[0]);
    expect(lit(figures, 6)[0]).toEqual(lit(figures, 1.5)[0]);
  });
  it('is on both players when both sound', () => {
    expect(lit(weave([e(0, 'lift', 'S', 0), e(0.5, 'lift', 'P', 1), e(2, 'end', 'S', 0), e(2, 'end', 'P', 1)]).figures, 1).length).toBe(2);
  });
});

describe('a name', () => {
  const p: Piece = { v: 1, raga: 'yaman', sa: 207.65, made: 'x', events: [e(0, 'lift')] };
  it('stays with a kept cloth', () => expect(readPiece(JSON.parse(JSON.stringify({ ...p, name: 'मीना' })))?.name).toBe('मीना'));
  it('that is not one costs the name, not the cloth', () => {
    const read = readPiece({ ...p, name: 7 });
    expect(read).not.toBeNull();
    expect(read?.name).toBeUndefined();
  });
});
