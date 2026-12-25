import { Line, RAGAS, ratio } from './raga.js';
export const HOLD = 1.1, GLIDE = 0.42;
/** From open and close to notes. Every lift is one step; a held note finds its resting place. */
export class Player {
  constructor(name, random, out) { this.line = new Line(RAGAS[name], random); this.out = out; this.since = null; }
  feed(t, g) {
    if (g.began) { const n = this.line.step(); this.since = t; this.next = t + HOLD; this.out({ t, note: n, ratio: ratio(n), how: 'lift' }); }
    else if (g.open && this.next !== null && t >= this.next) { const n = this.line.settle(); this.next = n ? t + GLIDE : null; if (n) this.out({ t, note: n, ratio: ratio(n), how: 'glide' }); }
    if (g.ended) this.out({ t, end: true, note: this.line.note, held: t - this.since });
  }
}
