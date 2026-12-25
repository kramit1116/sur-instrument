// Plays a kept piece again, live or into a file: the same voices, told the same things.
import type { Event, Piece } from '../core/cloth';
import { raga, ratio } from '../core/ragas';
import type { Sound } from './sound';

export function sing(sound: Sound, ragaId: string, e: Event, when: number) {
  const v = sound.voices[e.who];
  if (e.kind === 'end') return v.level(0, when);
  if (e.kind === 'level') return v.level(e.level, when);
  v.note(ratio(e.note), e.kind, when, ragaId === 'bhairav' && 'rd'.includes(e.note[0]));
  if (e.kind === 'lift') v.level(e.level, when);
}

export function playPiece(sound: Sound, piece: Piece, start: number) {
  for (const e of piece.events) sing(sound, piece.raga, e, start + e.t);
}

export const usesMa = (ragaId: string) => !raga(ragaId).up.includes('P');
