// The melody. Each lift is the next note of a line made of the raga's own phrases, joined by the steps of its way up
// and down. The line goes low first, then higher, then home, as an alap does.
import { HIGH, LOW, height, inRange, ratio, resting, type Note, type Raga } from './ragas';

const MARK = ['.', '', "'"];
const at = (letter: string, o: number): Note => letter + MARK[o + 1];

/** The steps of the ladders in every octave: what joins one phrase to the next, and what a held note glides along. */
export function steps(r: Raga): Map<Note, Note[]> {
  const out = new Map<Note, Note[]>();
  const add = (a: Note, b: Note) => {
    if (!inRange(a) || !inRange(b)) return;
    const to = out.get(a) ?? [];
    if (!to.includes(b)) out.set(a, [...to, b]);
  };
  const up = r.up.split(' '), down = r.down.split(' ');
  for (const o of [-1, 0, 1]) {
    up.slice(1).forEach((b, i) => add(at(up[i], o), at(b, o)));
    if (o < 1) add(at(up[up.length - 1], o), at('S', o + 1));
    // The way down is written from the upper Sa: its first step crosses into the octave below.
    if (o < 1) add(at(down[0], o + 1), at(down[1], o));
    down.slice(2).forEach((b, i) => add(at(down[i + 1], o), at(b, o)));
    add(at(down[down.length - 1], o), at('S', o));
  }
  return out;
}

/** The shortest way from one note to any note that will do, without the note it starts on. Null if there is none. */
export function path(graph: Map<Note, Note[]>, from: Note, goal: (n: Note) => boolean): Note[] | null {
  if (goal(from)) return [];
  const seen = new Set([from]);
  let edge: Note[][] = [[from]];
  while (edge.length) {
    const next: Note[][] = [];
    for (const way of edge) for (const n of graph.get(way[way.length - 1]) ?? []) {
      if (seen.has(n)) continue;
      if (goal(n)) return [...way.slice(1), n];
      seen.add(n);
      next.push([...way, n]);
    }
    edge = next;
  }
  return null;
}

/** How high each of twelve phrases may reach, as a ratio to Sa. */
const ARC = [1.3, 1.4, 1.55, 1.55, 1.7, 2.1, 2.4, 2.4, 1.9, 1.7, 1.45, 1.3];
const top = (p: Note[]) => Math.max(...p.map(ratio));

/** Do two notes sit well together: the same, a third, fourth, fifth or sixth apart, or one of them Sa? */
export const agrees = (a: Note, b: Note) => a[0] === 'S' || b[0] === 'S' || [0, 3, 4, 5, 7, 8, 9].includes(Math.abs(height(a) - height(b)) % 12);

export class Line {
  note: Note = 'S';
  /** True when the last step began a phrase. */
  fresh = false;
  private queue: { note: Note; fresh: boolean }[] = [];
  private readonly graph: Map<Note, Note[]>;
  private readonly phrases: Note[][];
  private said = 0;
  private recent: number[] = [];
  private started = false;
  /** The last notes, lifts and glides alike. */
  private heard: Note[] = [];

  constructor(readonly raga: Raga, private random: () => number = Math.random) {
    this.graph = steps(raga);
    this.phrases = raga.phrases.map((p) => p.split(' '));
    if (this.phrases.some((p) => p.some((n) => height(n) < LOW || height(n) > HIGH))) throw new Error(`a phrase of ${raga.id} leaves the range`);
  }

  get resting() { return resting(this.raga, this.note); }

  /** One lift. While somebody else holds `other`, the line goes to a note that agrees with it, if one step can. */
  step(other: Note | null = null): Note {
    if (!this.started) {
      this.started = true;
      this.fresh = true;
      // Sa first, and then the raga's own phrase.
      this.say(this.phrases[0]);
      return this.sound(this.note);
    }
    if (!this.queue.length) this.plan();
    let next = this.queue.shift()!;
    // Whatever was planned, nothing is said a third time running: the line turns aside by one step instead.
    if (this.tiresome([next.note, ...this.queue.map((q) => q.note)])) {
      const aside = (this.graph.get(this.note) ?? []).filter((n) => n !== next.note && !this.tiresome([n]));
      if (aside.length) {
        next = { note: aside[Math.floor(this.random() * aside.length)], fresh: true };
        this.queue = [];
      }
    }
    if (other && !agrees(next.note, other)) {
      const good = (this.graph.get(this.note) ?? []).filter((n) => agrees(n, other) && !this.tiresome([n]));
      // Staying where we are is a step too, if that already agrees.
      if (agrees(this.note, other) && !this.tiresome([this.note])) good.push(this.note);
      if (good.length) {
        next = { note: good[Math.floor(this.random() * good.length)], fresh: true };
        this.queue = [];
      }
    }
    this.fresh = next.fresh;
    return this.sound(next.note);
  }

  /** Held long: glide one step toward the nearest note where one may rest. Null when already there. */
  settle(): Note | null {
    const way = path(this.graph, this.note, (n) => resting(this.raga, n));
    if (!way?.length) return null;
    this.queue = [];
    this.fresh = false;
    if (!this.tiresome([way[0]])) return this.sound(way[0]);
    // The same notes a third time: rest somewhere else, if a resting note is a step or two the other way.
    const other = (this.graph.get(this.note) ?? []).find((n) => n !== way[0] && !this.tiresome([n]) && (path(this.graph, n, (m) => resting(this.raga, m))?.length ?? 9) < 2);
    return this.sound(other ?? way[0]);
  }

  private sound(n: Note) {
    this.heard = [...this.heard, n].slice(-40);
    return (this.note = n);
  }

  /** The notes that saying `phrase` from `from` would sound: the joining steps, then the phrase. */
  private notes(from: Note, phrase: Note[], again: boolean): Note[] {
    const way = path(this.graph, from, (n) => n === phrase[0]) ?? [];
    // The joining steps end on the phrase's first note. If the line is already there, the phrase begins with the next
    // one, unless it is being said again.
    return way.length ? [...way, ...phrase.slice(1)] : phrase.slice(again ? 0 : 1);
  }

  private say(phrase: Note[], again = false) {
    const from = this.queue.length ? this.queue[this.queue.length - 1].note : this.note;
    this.queue.push(...this.notes(from, phrase, again).map((note, i) => ({ note, fresh: i === 0 })));
  }

  /** Would these notes make any stretch of four or more be heard a third time running? */
  private tiresome(next: Note[]) {
    const all = [...this.heard, ...next];
    for (let size = 4; size <= 12; size++) {
      let same = 0;
      for (let i = Math.max(size, this.heard.length - 2 * size); i < all.length; i++) {
        same = all[i] === all[i - size] ? same + 1 : 0;
        if (same >= 2 * size && i >= this.heard.length) return true;
      }
    }
    return false;
  }

  private plan() {
    const k = this.said++ % ARC.length, roof = ARC[k], home = k === ARC.length - 1;
    // Every phrase the line can walk to, weighted by how well it sits under this part of the arc and how near it is.
    const all = this.phrases.map((p, i) => {
      const way = path(this.graph, this.note, (n) => n === p[0]);
      if (!way || this.tiresome(this.notes(this.note, p, false))) return { i, weight: 0, home: false };
      const under = roof - top(p);
      return { i, weight: Math.exp(under >= 0 ? -3 * under : 14 * under) / (1 + way.length * way.length), home: p[p.length - 1] === 'S' };
    });
    const fresh = all.filter((c) => c.weight && !this.recent.includes(c.i)), homing = fresh.filter((c) => c.home);
    const choose = home && homing.length ? homing : fresh.length ? fresh : all.filter((c) => c.weight);
    if (!choose.length) {
      // Everything would be a third saying of the same: walk the ladder to Sa, or away from it.
      const way = path(this.graph, this.note, (n) => n === 'S') ?? [];
      const next = way.length ? way : [this.graph.get(this.note)![0]];
      this.queue.push(...next.map((note, j) => ({ note, fresh: j === 0 })));
      return;
    }
    let left = this.random() * choose.reduce((n, c) => n + c.weight, 0), c = 0;
    while (c < choose.length - 1 && (left -= choose[c].weight) > 0) c++;
    const i = choose[c].i;
    const p = this.phrases[i];
    this.recent = [i, ...this.recent].slice(0, 2);
    // Sometimes a phrase is said short, and then again with one note more.
    const short = p.slice(0, -1), first = p.length >= 4 ? this.notes(this.note, short, true) : null;
    if (first && this.random() < 0.25 && !this.tiresome([...first, ...this.notes(first[first.length - 1], p, true)])) {
      this.say(short, true);
      this.say(p, true);
    } else this.say(p);
  }
}
