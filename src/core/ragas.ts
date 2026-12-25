// The notes of each raga, from `ragas.json`. "." is the low octave, "'" the high one. Small r g d n are komal; m is the
// plain Ma and M the sharp one.
import data from './ragas.json';

export type Note = string;
export interface Raga {
  id: string; hi: string; en: string; hours: number[]; when: { hi: string; en: string };
  /** The way up and the way down within one octave, as the sources give them. */
  up: string; down: string;
  rest: string;
  /** Short phrases from the sources; the first is the raga's own (its pakad). */
  phrases: string[];
  sources: string[];
}

export const RAGAS: Raga[] = data;
export const raga = (id: string) => RAGAS.find((r) => r.id === id) ?? RAGAS[4];

/** The raga of this hour of the day. */
export const ragaOfHour = (hour: number) => RAGAS.find(({ hours: [a, b] }) => (a < b ? hour >= a && hour < b : hour >= a || hour < b))!;

// Just intonation against Sa, so that a held note sits still over the drone.
const RATIO: Record<string, number> = { S: 1, r: 16 / 15, R: 9 / 8, g: 6 / 5, G: 5 / 4, m: 4 / 3, M: 45 / 32, P: 3 / 2, d: 8 / 5, D: 5 / 3, n: 9 / 5, N: 15 / 8 };
const SEMI = 'SrRgGmMPdDnN';
export const octave = (n: Note) => (n[1] === '.' ? -1 : n[1] === "'" ? 1 : 0);
export const ratio = (n: Note) => RATIO[n[0]] * 2 ** octave(n);
/** Semitones from Sa: for order and direction only, never for tuning. */
export const height = (n: Note) => SEMI.indexOf(n[0]) + 12 * octave(n);

/** The lowest and highest notes the line may visit. */
export const LOW = height('P.'), HIGH = height("G'");
export const inRange = (n: Note) => height(n) >= LOW && height(n) <= HIGH;
export const resting = (r: Raga, n: Note) => r.rest.includes(n[0]);
