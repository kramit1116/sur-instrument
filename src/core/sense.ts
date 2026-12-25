// What is watched, once learnt: one channel of the face, or the picture itself, or the breath.
import { CLEAR, Gate, Picture, flat, learn, quantile, type Learnt } from './learn';

/** One moment as the senses give it. `face` is null when no face is in view, and absent without the face model. */
export interface Frame { face?: ArrayLike<number> | null; picture?: ArrayLike<number>; breath?: number }
export interface Sense { kind: 'face' | 'picture' | 'breath'; learnt: Learnt; gate: Gate; read(f: Frame): ArrayLike<number> | null }

const make = (kind: Sense['kind'], learnt: Learnt, read: Sense['read']): Sense => ({ kind, learnt, gate: new Gate(learnt), read });

/** From a stretch of stillness and a stretch of moving, the clearest thing to watch; null if nothing stood out. */
export function understand(still: Frame[], moved: Frame[], slow = false): Sense | null {
  const found: Sense[] = [];
  const breathing = (fs: Frame[]) => fs.flatMap((f) => (f.breath === undefined ? [] : [[f.breath]]));
  const b = learn(breathing(still), breathing(moved), 0.02);
  if (b && b.sign > 0 && b.clear >= CLEAR) found.push(make('breath', b, (f) => (f.breath === undefined ? null : [f.breath])));

  const faces = (fs: Frame[]) => fs.flatMap((f) => (f.face ? [f.face] : []));
  const sf = faces(still), mf = faces(moved);
  // A face model is trusted only if it saw the face most of the time.
  if (sf.length > still.length / 2 && mf.length > moved.length / 2) {
    const l = learn(sf, mf, 0.012);
    // And a movement must be more than a flicker of its numbers.
    if (l && l.clear >= CLEAR && l.far >= 0.05) found.push(make('face', l, (f) => f.face ?? null));
  }

  const pictures = (fs: Frame[]) => fs.flatMap((f) => (f.picture ? [f.picture] : []));
  const sp = pictures(still), mp = pictures(moved);
  if (sp.length > 8 && mp.length > 8) {
    // Learn the picture from every other frame and judge it on the rest, so that noise cannot pass for movement.
    const even = <T>(a: T[]) => a.filter((_, i) => i % 2 === 0), odd = <T>(a: T[]) => a.filter((_, i) => i % 2 === 1);
    const seen = (steady: boolean) => {
      const p = new Picture(even(sp), even(mp), steady);
      const l = learn(odd(sp).map((f) => [p.value(f)]), odd(mp).map((f) => [p.value(f)]), 0.05);
      return l && l.sign > 0 && l.clear >= CLEAR && l.far >= 0.45 ? { p, l } : null;
    };
    // With the sway taken out, if the movement is still there: when the movement is the whole head, it is not.
    const raw = seen(false), steady = seen(true), best = steady && (!raw || steady.l.clear > raw.l.clear / 2) ? steady : raw;
    if (best) found.push(make('picture', best.l, (f) => (f.picture ? [best.p.value(f.picture)] : null)));
  }
  // On a phone where the face model is slow, the plain picture is quicker by far: if it saw the movement too, use it.
  if (slow) {
    const picture = found.find((s) => s.kind === 'picture');
    if (picture) return picture;
  }
  // The face, when it is clear enough, is not fooled by the light or by somebody walking behind.
  return found.find((s) => s.kind === 'face') ?? found.sort((x, y) => y.learnt.clear - x.learnt.clear)[0] ?? null;
}

/**
 * While somebody is still being learnt, nothing is known of their movement, but it can already be shown to them: how
 * far this moment is from their stillness, 0 to 1, by whichever of the senses has gone furthest.
 */
export function glimpse(still: Frame[]): (f: Frame) => number {
  const sized = (rows: ArrayLike<number>[]) => {
    const n = rows[0]?.length ?? 0;
    return Array.from({ length: n }, (_, c) => {
      const all = rows.map((r) => r[c]);
      return { rest: quantile(all, 0.5), noise: (quantile(all, 0.95) - quantile(all, 0.05)) / 2 };
    });
  };
  const face = sized(still.flatMap((f) => (f.face ? [f.face] : [])));
  const breath = sized(still.flatMap((f) => (f.breath === undefined ? [] : [[f.breath]])))[0];
  const pictures = still.flatMap((f) => (f.picture ? [flat(f.picture)] : []));
  const mean = pictures[0]?.map((_, i) => pictures.reduce((n, p) => n + p[i], 0) / pictures.length);
  // How much the places that change most differ from the still picture: a small part moving must show.
  const change = (p: ArrayLike<number>) => quantile(mean.map((v, i) => Math.abs(p[i] - v)), 0.99);
  const stirs = mean ? quantile(pictures.map(change), 0.95) : 0;
  const within = (v: number) => Math.max(0, Math.min(1, v));
  return (f) => {
    let most = 0;
    const now = f.face;
    if (now) face.forEach((c, i) => (most = Math.max(most, within((Math.abs(now[i] - c.rest) - 2 * Math.max(0.012, c.noise)) / 0.3))));
    if (f.picture && mean) most = Math.max(most, within((change(flat(f.picture)) - 1.5 * stirs) / 1.2));
    if (f.breath !== undefined && breath) most = Math.max(most, within((f.breath - breath.rest - 2 * Math.max(0.02, breath.noise)) / 0.3));
    return most;
  };
}
