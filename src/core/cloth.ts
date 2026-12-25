// What was played, and where it lies on the cloth. The cloth moves only while there is sound: a pause costs nothing
// and leaves no hole.
import type { Note } from './ragas';

/** One thing that happened: a note opened, moved or closed. Times are in seconds from the start of the piece. */
export interface Event { t: number; who: number; kind: 'lift' | 'glide' | 'level' | 'end'; note: Note; level: number }
/** `name` is what somebody has called it, if they have. */
export interface Piece { v: 1; raga: string; sa: number; made: string; events: Event[]; name?: string }
export const NAME_LONG = 40;

/** A figure: what one opening of one player wove, in seconds of cloth. */
/** `at` and `until` are when it was heard, in the piece's own time, before the silences were folded away. */
export interface Figure { who: number; level: number; open: boolean; at: number; until: number; parts: { note: Note; from: number; to: number }[] }

/** A plain stretch between figures, and the least a figure can be. */
export const PLAIN = 0.3, LEAST = 0.3;

export function weave(events: Event[], now?: number): { figures: Figure[]; length: number } {
  const real: { who: number; level: number; open: boolean; parts: { note: Note; from: number; to: number }[] }[] = [];
  const held = new Map<number, (typeof real)[number]>();
  const close = (who: number, t: number) => {
    const f = held.get(who);
    if (!f) return;
    const last = f.parts[f.parts.length - 1];
    last.to = Math.max(t, last.from);
    last.to = Math.max(last.to, f.parts[0].from + LEAST);
    f.open = false;
    held.delete(who);
  };
  for (const e of events) {
    if (e.kind === 'level') { const f = held.get(e.who); if (f) f.level = Math.max(f.level, e.level); }
    else if (e.kind === 'end') close(e.who, e.t);
    else if (e.kind === 'lift') {
      close(e.who, e.t);
      const f = { who: e.who, level: e.level, open: true, parts: [{ note: e.note, from: e.t, to: e.t }] };
      real.push(f);
      held.set(e.who, f);
    } else {
      const f = held.get(e.who);
      if (!f) continue;
      f.parts[f.parts.length - 1].to = e.t;
      f.parts.push({ note: e.note, from: e.t, to: e.t });
    }
  }
  for (const f of held.values()) {
    const last = f.parts[f.parts.length - 1];
    last.to = Math.max(now ?? last.from, last.from);
  }
  // Fold the silences away: each stretch with no sound becomes at most a short plain band.
  const spans = real.map((f) => [f.parts[0].from, f.parts[f.parts.length - 1].to]).sort((a, b) => a[0] - b[0]);
  const folds: { from: number; to: number; at: number }[] = [];
  let at = PLAIN;
  for (const [from, to] of spans) {
    const last = folds[folds.length - 1];
    if (last && from <= last.to) last.to = Math.max(last.to, to);
    else {
      if (last) at = last.at + (last.to - last.from) + Math.min(PLAIN, from - last.to);
      folds.push({ from, to, at });
    }
  }
  const fold = (t: number) => {
    const s = folds.find((x) => t <= x.to) ?? folds[folds.length - 1];
    return s.at + Math.max(0, t - s.from);
  };
  const figures = real.map((f) => ({ ...f, at: f.parts[0].from, until: f.parts[f.parts.length - 1].to, parts: f.parts.map((p) => ({ note: p.note, from: fold(p.from), to: fold(p.to) })) }));
  return { figures, length: figures.reduce((n, f) => Math.max(n, f.parts[f.parts.length - 1].to), 0) };
}

/** Reads a kept piece; anything that is not one is refused. */
export function readPiece(x: unknown): Piece | null {
  const p = x as Piece;
  if (p?.v !== 1 || typeof p.raga !== 'string' || !Number.isFinite(p.sa) || !Array.isArray(p.events)) return null;
  const ok = p.events.every((e) => Number.isFinite(e.t) && (e.who === 0 || e.who === 1) && ['lift', 'glide', 'level', 'end'].includes(e.kind) && /^[SrRgGmMPdDnN][.']?$/.test(e.note) && Number.isFinite(e.level));
  if (!ok) return null;
  if (p.name !== undefined && (typeof p.name !== 'string' || p.name.length > NAME_LONG)) delete p.name;
  return p;
}

/** A piece without the silence before its first note. */
export function trimmed(p: Piece): Piece {
  const from = p.events.length ? p.events[0].t : 0;
  return { ...p, events: p.events.map((e) => ({ ...e, t: +(e.t - from + 0.5).toFixed(3) })) };
}

/** What was woven when a page was lost, and is this small, may be a stray touch: it is offered, not put among the kept. */
export const slight = (p: Piece) => p.events.filter((e) => e.kind === 'lift').length < 3;

/** The kept cloths with this one first, in place of an earlier state of the same weaving. None is ever dropped. */
export const among = (kept: Piece[], p: Piece) => [p, ...kept.filter((k) => k.made !== p.made)];

export const lasts = (p: Piece) => (p.events.length ? p.events[p.events.length - 1].t : 0);

/** The light on a cloth while it is heard: where, `u` in woven seconds and on which note, for each voice sounding. */
export function lit(figures: Figure[], t: number): { u: number; note: Note }[] {
  const at = (f: Figure, time: number) => {
    const u = f.parts[0].from + Math.max(0, Math.min(time, f.until) - f.at);
    return { u, note: (f.parts.find((p) => u < p.to) ?? f.parts[f.parts.length - 1]).note };
  };
  const sounding = figures.filter((f) => t >= f.at && t <= f.until);
  if (sounding.length) return sounding.map((f) => at(f, t));
  // Between notes the light waits on the last one, and before the first on the first.
  const past = figures.filter((f) => f.until < t).sort((a, b) => b.until - a.until)[0];
  const next = past ?? figures.slice().sort((a, b) => a.at - b.at)[0];
  return next ? [at(next, past ? past.until : next.at)] : [];
}
