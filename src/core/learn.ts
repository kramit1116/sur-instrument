// Learning one person's movement: "be still", then "do something easy". Any number of channels come in; the one that
// stands out most from that person's own stillness is chosen, with the size it has for them. After that: open at
// once, close slowly, so that a tremor does not chop the note.
export const quantile = (a: ArrayLike<number>, p: number) => {
  const s = Array.from(a).sort((x, y) => x - y);
  return s[Math.min(s.length - 1, Math.floor(p * s.length))];
};

export interface Learnt { channel: number; sign: number; rest: number; noise: number; far: number; clear: number }

/** A movement this many times larger than the trembling around rest is one we can trust. */
export const CLEAR = 4;

/** Two lists of frames, each frame a list of channels. `floor` is the least noise a channel is believed to have. */
export function learn(still: ArrayLike<number>[], moved: ArrayLike<number>[], floor: ArrayLike<number> | number = 1e-4): Learnt | null {
  let best: Learnt | null = null;
  if (!still.length || !moved.length) return best;
  for (let c = 0; c < still[0].length; c++) {
    const a = still.map((f) => f[c]), b = moved.map((f) => f[c]), rest = quantile(a, 0.5);
    const noise = Math.max(typeof floor === 'number' ? floor : floor[c], (quantile(a, 0.95) - quantile(a, 0.05)) / 2);
    for (const sign of [1, -1]) {
      const far = quantile(b.map((v) => (v - rest) * sign), 0.9), clear = far / noise;
      if (!best || clear > best.clear) best = { channel: c, sign, rest, noise, far, clear };
    }
  }
  return best;
}

/** An open note whose movement has not stirred for this long is not being held: rest has moved. */
export const STILL = 9;

/** No note is longer than this, whatever stirs: rest has moved somewhere the person cannot get back from. */
export const LONGEST = 20;

/** A note has been let go if the movement has come down this much of the way from its height, and stopped there. */
export const FALLEN = 0.35, LANDED = 0.3;

/** The smallest part of the movement first shown that is still taken to be it, grown tired. */
export const TIRED = 0.15;

export class Gate {
  open = false;
  /** What is seen, a little smoothed, and where it last stirred from. */
  private smooth = 0;
  private anchor = 0;
  private stood = 0;
  /** A quicker smoothing, for seeing a letting go: its height, its lowest since, and how long it has stayed there. */
  private quick = 0;
  private top = 0;
  private floor = 0;
  private landed = 0;
  /** How long this note has been open, and the lowest it has come in the last few seconds and in those before. */
  private age = 0;
  private lowest = [0, 0];
  /** The size this person showed at first, which tiredness may have shrunk since. */
  private readonly far0: number;
  private readonly l: Learnt;
  private low = 0;
  private peak = 0;
  private quiet = 0;
  private recent = 0;
  private t: number | null = null;

  constructor(learnt: Learnt, private readonly wait = 0.22) {
    this.l = { ...learnt };
    this.far0 = learnt.far;
  }

  /** `level` is 0 to 1 of this person's own range. A null frame is nobody to see: the note closes softly. */
  feed(t: number, frame: ArrayLike<number> | null) {
    const l = this.l, dt = this.t === null ? 0 : Math.max(0, Math.min(0.5, t - this.t));
    this.t = t;
    const v = frame ? (frame[l.channel] - l.rest) * l.sign : 0, on = Math.max(2.9 * l.noise, 0.3 * l.far), off = on * 0.55;
    let began = false, ended = false;
    this.smooth += (v - this.smooth) * Math.min(1, dt / 0.4);
    if (!this.open) {
      this.quiet += dt;
      this.recent = Math.max(v, this.recent * (1 - dt / 6));
      // Rest wanders (a head sinks, light changes): follow it slowly, only while nothing is meant.
      if (Math.abs(v) < off) l.rest += l.sign * v * Math.min(1, dt / 4);
      // Well below rest can be no movement of theirs: it is where rest is now.
      else if (this.smooth < -off) {
        const step = this.smooth * Math.min(1, dt);
        l.rest += l.sign * step;
        this.smooth -= step;
      }
      // Tired: what they do now has become smaller. Come down to it, never into the noise, and never to a flicker
      // that is nothing beside what they showed: that would make the next flicker a note.
      if (this.quiet > 4 && this.recent > Math.max(3 * l.noise, TIRED * this.far0) && this.recent < on) l.far = Math.max(l.far * (1 - dt / 2), this.recent);
      if (v > on) {
        this.open = began = true;
        this.peak = v;
        this.low = this.quiet = this.recent = this.stood = 0;
        this.anchor = this.smooth;
        this.quick = this.top = this.floor = v;
        this.landed = 0;
        this.age = 0;
        this.lowest = [v, v];
      }
    } else {
      const turn = Math.floor((this.age + dt) / 4) - Math.floor(this.age / 4);
      this.age += dt;
      if (turn) this.lowest = [v, this.lowest[0]];
      this.peak = Math.max(this.peak, v);
      this.low = v < off ? this.low + dt : 0;
      if (this.low > this.wait) {
        this.open = false;
        ended = true;
        l.far = 0.75 * l.far + 0.25 * this.peak;
      }
      // Let go, but to somewhere that is not the old rest: a head that has sunk, a phone that was nudged, and the
      // person goes on playing. The fall says it was a letting go, wherever it ends.
      this.quick += (v - this.quick) * Math.min(1, dt / 0.15);
      this.top = Math.max(this.top, this.quick);
      if (this.quick < this.floor - Math.max(2 * l.noise, 0.1 * this.far0)) {
        this.floor = this.quick;
        this.landed = 0;
      } else this.landed = this.top - this.quick > Math.max(on, FALLEN * this.top) ? this.landed + dt : 0;
      // A head that sinks, a phone that is nudged, a lamp: the value goes up and stays, with nobody moving. Looked at
      // by what stirs, not by how high it is, the note closes and this becomes rest.
      if (Math.abs(this.smooth - this.anchor) > Math.max(2 * l.noise, 0.2 * this.far0)) {
        this.anchor = this.smooth;
        this.stood = 0;
      } else this.stood += dt;
      this.lowest[0] = Math.min(this.lowest[0], this.quick);
      // Where the movement has landed, or has stood a long while, is rest from now on.
      const fell = this.landed > LANDED;
      const long = this.age > LONGEST;
      if (this.open && (fell || long || this.stood > STILL)) {
        this.open = false;
        ended = true;
        const here = fell ? this.quick : long ? Math.min(...this.lowest) : this.smooth;
        l.rest += l.sign * here;
        this.smooth -= here;
        l.far = this.far0;
      }
    }
    return { open: this.open, began, ended, level: Math.max(0, Math.min(1, v / (l.far || 1))) };
  }
}

/** A picture with its own brightness and contrast taken out, so that a changing light is not a movement. */
export function flat(f: ArrayLike<number>): Float32Array {
  let m = 0, s = 0;
  for (let i = 0; i < f.length; i++) m += f[i];
  m /= f.length;
  for (let i = 0; i < f.length; i++) s += (f[i] - m) ** 2;
  s = Math.sqrt(s / f.length) || 1;
  return Float32Array.from(f, (v) => (v - m) / s);
}

/** How wide and high the small picture is, in points, and how many camera points go into each, each way. */
export const WIDE = 64, HIGH = 48, BLOCK = 4;

/**
 * The camera's picture (RGBA, `BLOCK` times as wide and high as the small one) made small and grey. Every point is
 * counted: picking out a few, as a canvas does when it shrinks, makes edges jump at the smallest sway.
 */
export function shrink(rgba: ArrayLike<number>): Float32Array {
  const out = new Float32Array(WIDE * HIGH);
  for (let y = 0; y < HIGH * BLOCK; y++)
    for (let x = 0; x < WIDE * BLOCK; x++) {
      const i = 4 * (y * WIDE * BLOCK + x);
      out[((y / BLOCK) | 0) * WIDE + ((x / BLOCK) | 0)] += (0.3 * rgba[i] + 0.59 * rgba[i + 1] + 0.11 * rgba[i + 2]) / (BLOCK * BLOCK);
    }
  return out;
}

/** How far around the moving part is looked at, to see how the whole of the person has shifted. */
const NEAR = 12, APART = 2;

/** How much it takes to believe in a shift at all: with only a plain wall around, the camera's noise must not make one. */
const STAY = 0.5;

/**
 * For a hand, a foot, anything the camera sees: how far the picture has gone from "still" towards "moved". No model.
 * 0 is still and 1 is moved.
 *
 * Nobody sits quite still, and a head that sways by a hair changes more of the picture than an eyebrow does. With
 * `steady`, the sway is seen in what lies around the moving part, and taken out before the moving part is read.
 */
export class Picture {
  private a!: Float32Array;
  private w!: Float32Array;
  private len = 1;
  /** Around the moving part: where the sway is read, with how the still picture changes sideways and upwards. */
  private around: number[] = [];
  private gx!: Float32Array;
  private gy!: Float32Array;

  constructor(stills: ArrayLike<number>[], moveds: ArrayLike<number>[], steady = false) {
    let S = stills.map(flat), M = moveds.map(flat);
    // A sway leaves faint changes all along every edge, so more is asked of a place before it is counted.
    const part = steady ? 0.7 : 0.5;
    this.weigh(S, M, part);
    if (!steady) return;
    const raws = S, rawm = M;
    // First against the whole picture, so that a sway while learning is not learnt as part of the movement; then,
    // knowing where the movement is, against what lies around it.
    for (const whole of [true, false]) {
      this.look(whole);
      S = raws.map((f) => this.steadied(f));
      M = rawm.map((f) => this.steadied(f));
      this.weigh(S, M, part);
    }
    this.look(false);
  }

  private weigh(S: Float32Array[], M: Float32Array[], part: number) {
    const mean = (fs: Float32Array[]) => {
      const o = new Float32Array(fs[0].length);
      for (const f of fs) for (let i = 0; i < o.length; i++) o[i] += f[i] / fs.length;
      return o;
    };
    const a = mean(S);
    // "Moved" is the third of the frames furthest from still.
    const far = M.map((f) => f.reduce((n, v, i) => n + (v - a[i]) ** 2, 0)), cut = quantile(far, 0.66);
    const b = mean(M.filter((_, i) => far[i] >= cut));
    const w = b.map((v, i) => v - a[i]);
    // Only the places that changed clearly; the rest of the room is left out.
    const top = quantile(w.map(Math.abs), 0.97);
    this.a = a;
    this.w = w.map((v) => (Math.abs(v) > top * part ? v : 0));
    this.len = this.w.reduce((n, v) => n + v * v, 0) || 1;
  }

  private look(whole: boolean) {
    this.around = [];
    const n = this.a.length, high = n / WIDE;
    if (!Number.isInteger(high)) return;
    this.gx = new Float32Array(n);
    this.gy = new Float32Array(n);
    const near = new Uint8Array(n);
    const mark = (at: number, r: number, as: number) => {
      const x = at % WIDE, y = (at - x) / WIDE;
      for (let j = Math.max(0, y - r); j <= Math.min(high - 1, y + r); j++)
        for (let i = Math.max(0, x - r); i <= Math.min(WIDE - 1, x + r); i++) near[j * WIDE + i] = as;
    };
    if (whole) near.fill(1);
    else {
      this.w.forEach((v, i) => v && mark(i, NEAR, 1));
      this.w.forEach((v, i) => v && mark(i, APART, 0));
    }
    for (let y = 1; y < high - 1; y++)
      for (let x = 1; x < WIDE - 1; x++) {
        const i = y * WIDE + x;
        this.gx[i] = (this.a[i + 1] - this.a[i - 1]) / 2;
        this.gy[i] = (this.a[i + WIDE] - this.a[i - WIDE]) / 2;
        if (near[i]) this.around.push(i);
      }
  }

  /** The picture as it would be if the person had not shifted: a small step sideways and up, and the light, undone. */
  private steadied(x: Float32Array): Float32Array {
    const { a, gx, gy, around } = this;
    if (!around.length) return x;
    let dx = 0, dy = 0, light = 0;
    // Weighed again and again towards what most of the places agree on: a picture on the wall does not sway.
    for (let turn = 0; turn < 4; turn++) {
      let xx = 0, xy = 0, yy = 0, x1 = 0, y1 = 0, one = 0, xd = 0, yd = 0, d1 = 0;
      for (const i of around) {
        const d = x[i] - a[i], off = turn ? d - dx * gx[i] - dy * gy[i] - light : 0, k = 1 / (1 + (off / 0.15) ** 2);
        xx += k * gx[i] * gx[i]; xy += k * gx[i] * gy[i]; yy += k * gy[i] * gy[i];
        x1 += k * gx[i]; y1 += k * gy[i]; one += k;
        xd += k * gx[i] * d; yd += k * gy[i] * d; d1 += k * d;
      }
      // Three unknowns: the light is taken out first, which leaves two.
      const A = xx - (x1 * x1) / one + STAY, B = xy - (x1 * y1) / one, C = yy - (y1 * y1) / one + STAY;
      const p = xd - (x1 * d1) / one, q = yd - (y1 * d1) / one, det = A * C - B * B;
      dx = (C * p - B * q) / det;
      dy = (A * q - B * p) / det;
      light = (d1 - dx * x1 - dy * y1) / one;
    }
    return x.map((v, i) => v - dx * gx[i] - dy * gy[i] - light);
  }

  value(f: ArrayLike<number>): number {
    const x = this.around.length ? this.steadied(flat(f)) : flat(f);
    let n = 0;
    for (let i = 0; i < x.length; i++) if (this.w[i]) n += (x[i] - this.a[i]) * this.w[i];
    return n / this.len;
  }
}
