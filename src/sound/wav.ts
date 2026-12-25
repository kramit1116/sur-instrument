// A kept piece as an ordinary sound file, made from its list of notes.
import { lasts, type Piece } from '../core/cloth';
import { playPiece, usesMa } from './playback';
import { makeSound } from './sound';

export function wavBytes(channels: Float32Array[], rate: number): ArrayBuffer {
  const n = channels[0].length, size = n * channels.length * 2, buf = new ArrayBuffer(44 + size), v = new DataView(buf);
  const text = (at: number, s: string) => [...s].forEach((c, i) => v.setUint8(at + i, c.charCodeAt(0)));
  text(0, 'RIFF'); v.setUint32(4, 36 + size, true); text(8, 'WAVEfmt ');
  v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, channels.length, true);
  v.setUint32(24, rate, true); v.setUint32(28, rate * channels.length * 2, true);
  v.setUint16(32, channels.length * 2, true); v.setUint16(34, 16, true);
  text(36, 'data'); v.setUint32(40, size, true);
  let at = 44;
  for (let i = 0; i < n; i++) for (const c of channels) { v.setInt16(at, Math.round(Math.max(-1, Math.min(1, c[i])) * 32767), true); at += 2; }
  return buf;
}

export async function pieceToWav(piece: Piece): Promise<Blob> {
  const rate = 32000, seconds = Math.min(600, lasts(piece) + 3);
  const ctx = new OfflineAudioContext(2, Math.ceil(seconds * rate), rate);
  const sound = makeSound(ctx, { sa: piece.sa, ma: usesMa(piece.raga) });
  sound.drone(seconds);
  playPiece(sound, piece, 0);
  const out = await ctx.startRendering();
  return new Blob([wavBytes([out.getChannelData(0), out.getChannelData(1)], rate)], { type: 'audio/wav' });
}
