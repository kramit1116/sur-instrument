// "Be still" and then "show me something you can do easily". Any number of channels come in; one is chosen, with the
// size it has for this person. After that: open at once, close slowly, so that a tremor does not chop the note.
const q = (a, p) => { const s = [...a].sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(p * s.length))]; };

export function learn(still, moved) { // two lists of frames, each frame a list of channels
  let best = null;
  for (let c = 0; c < still[0].length; c++) {
    const a = still.map((f) => f[c]), b = moved.map((f) => f[c]), rest = q(a, 0.5), noise = Math.max(1e-4, (q(a, 0.95) - q(a, 0.05)) / 2);
    for (const sign of [1, -1]) {
      const far = q(b.map((v) => (v - rest) * sign), 0.9), clear = far / noise;
      if (!best || clear > best.clear) best = { channel: c, sign, rest, noise, far, clear };
    }
  }
  return best;
}

export class Gate {
  constructor(l, { wait = 0.22 } = {}) { this.l = { ...l }; this.open = false; this.wait = wait; this.low = 0; this.peak = 0; this.quiet = 0; this.t = null; this.recent = 0; }
  /** Returns { open, began, ended, level }, level 0 to 1 of this person's own range. */
  feed(t, frame) {
    const l = this.l, dt = this.t === null ? 0 : t - this.t; this.t = t;
    const v = (frame[l.channel] - l.rest) * l.sign, on = Math.max(2.9 * l.noise, 0.3 * l.far), off = on * 0.55;
    let began = false, ended = false;
    if (!this.open) {
      this.quiet += dt; this.recent = Math.max(v, this.recent * (1 - dt / 6));
      // Rest wanders (a head sinks, light changes): follow it slowly, only while nothing is meant.
      if (Math.abs(v) < off) l.rest += l.sign * v * Math.min(1, dt / 4);
      // Tired: what they do now has become smaller. Come down to it, never into the noise.
      if (this.quiet > 4 && this.recent > 3 * l.noise && this.recent < on) l.far = Math.max(l.far * (1 - dt / 2), this.recent);
      if (v > on) { this.open = began = true; this.peak = v; this.low = 0; this.quiet = 0; this.recent = 0; }
    } else {
      this.peak = Math.max(this.peak, v);
      this.low = v < off ? this.low + dt : 0;
      if (this.low > this.wait) { this.open = false; ended = true; l.far = 0.75 * l.far + 0.25 * this.peak; }
    }
    return { open: this.open, began, ended, level: Math.max(0, Math.min(1, v / (l.far || 1))) };
  }
}

/** For a hand, a foot, anything the camera sees: how far the picture has gone from "still" towards "moved". No model. */
export class Picture {
  constructor(stills, moveds) {
    const mean = (fs) => { const o = new Float32Array(fs[0].length); for (const f of fs) f.forEach((v, i) => (o[i] += v / fs.length)); return o; };
    const S = stills.map(Picture.flat), M = moveds.map(Picture.flat);
    this.a = mean(S);
    // "Moved" is the third of the frames furthest from still.
    const far = M.map((f) => f.reduce((n, v, i) => n + (v - this.a[i]) ** 2, 0)), cut = q(far, 0.66);
    const b = mean(M.filter((_, i) => far[i] >= cut));
    this.w = b.map((v, i) => v - this.a[i]);
    // Only the places that changed clearly; the rest of the room is left out.
    const top = q(this.w.map(Math.abs), 0.97); this.w = this.w.map((v) => (Math.abs(v) > top * 0.5 ? v : 0));
    this.len = this.w.reduce((n, v) => n + v * v, 0) || 1;
  }
  static flat(f) { let m = 0, s = 0; for (const v of f) m += v; m /= f.length; for (const v of f) s += (v - m) ** 2; s = Math.sqrt(s / f.length) || 1; return f.map((v) => (v - m) / s); }
  value(f) { const x = Picture.flat(f); let n = 0; for (let i = 0; i < x.length; i++) if (this.w[i]) n += (x[i] - this.a[i]) * this.w[i]; return n / this.len; }
}
