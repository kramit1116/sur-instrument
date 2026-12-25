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
      }
    } else {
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
      // Where the movement has landed, or has stood a long while, is rest from now on.
      const fell = this.landed > LANDED;
      if (this.open && (fell || this.stood > STILL)) {
        this.open = false;
        ended = true;
        const here = fell ? this.quick : this.smooth;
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

/**
 * For a hand, a foot, anything the camera sees: how far the picture has gone from "still" towards "moved". No model.
 * 0 is still and 1 is moved.
 */
export class Picture {
  private readonly a: Float32Array;
  private readonly w: Float32Array;
  private readonly len: number;

  constructor(stills: ArrayLike<number>[], moveds: ArrayLike<number>[]) {
    const mean = (fs: Float32Array[]) => {
      const o = new Float32Array(fs[0].length);
      for (const f of fs) for (let i = 0; i < o.length; i++) o[i] += f[i] / fs.length;
      return o;
    };
    const M = moveds.map(flat);
    this.a = mean(stills.map(flat));
    // "Moved" is the third of the frames furthest from still.
    const far = M.map((f) => f.reduce((n, v, i) => n + (v - this.a[i]) ** 2, 0)), cut = quantile(far, 0.66);
    const b = mean(M.filter((_, i) => far[i] >= cut));
    const w = b.map((v, i) => v - this.a[i]);
    // Only the places that changed clearly; the rest of the room is left out.
    const top = quantile(w.map(Math.abs), 0.97);
    this.w = w.map((v) => (Math.abs(v) > top * 0.5 ? v : 0));
    this.len = this.w.reduce((n, v) => n + v * v, 0) || 1;
  }

  value(f: ArrayLike<number>): number {
    const x = flat(f);
    let n = 0;
    for (let i = 0; i < x.length; i++) if (this.w[i]) n += (x[i] - this.a[i]) * this.w[i];
    return n / this.len;
  }
}
