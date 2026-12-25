// From a movement that is open or closed to notes. A lift is the next note of the line; a long hold glides to rest.
import type { Line } from './line';
import type { Note } from './ragas';

export const HOLD = 1.1, GLIDE = 0.42;
export interface Heard { t: number; kind: 'lift' | 'glide' | 'end'; note: Note; held: number }
export interface Movement { began: boolean; open: boolean; ended: boolean }

export class Player {
  private since = 0;
  private next: number | null = null;
  /** The note sounding now, or null. */
  note: Note | null = null;

  constructor(readonly line: Line, private out: (e: Heard) => void) {}

  /** `other` is the note somebody else is holding, if anybody is. */
  feed(t: number, m: Movement, other: Note | null = null) {
    if (m.began) {
      this.note = this.line.step(other);
      this.since = t;
      this.next = t + HOLD;
      this.out({ t, kind: 'lift', note: this.note, held: 0 });
    } else if (m.open && this.next !== null && t >= this.next) {
      const n = this.line.settle();
      this.next = n ? t + GLIDE : null;
      if (n) this.out({ t, kind: 'glide', note: (this.note = n), held: t - this.since });
    }
    if (m.ended && this.note) {
      this.out({ t, kind: 'end', note: this.note, held: t - this.since });
      this.note = null;
      this.next = null;
    }
  }
}
