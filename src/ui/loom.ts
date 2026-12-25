// The picture: a loom in a dark room. The warp is the drone; what is played is laid across it as jamdani figures.
import type { Figure } from '../core/cloth';
import { ratio } from '../core/ragas';

export const ROOM = '#241a16', COTTON = '#e9dcc3', PALE = '#f1e6d2';
const COTTON2 = '#dfd0b3';
// Madder, turmeric, pomegranate, indigo, iron and jaggery black, and mixtures of them.
export const DYE: Record<string, string> = { S: '#8e2f25', R: '#a86a10', G: '#b8860f', m: '#63682a', M: '#4a6b42', P: '#22416b', D: '#2e607a', n: '#6b3a55', N: '#934522', r: '#8f4f26', g: '#6f6020', d: '#38486e' };
const SECOND: Record<string, string> = { S: '#22416b', R: '#2e607a', G: '#3b7287', m: '#38486e', M: '#2f5a66', P: '#141f3a', D: '#4a5f8a', n: '#3d3a63', N: '#27506e', r: '#46577d', g: '#365a6c', d: '#1f2f52' };

// With two at the loom each has a family of dyes: madder and its neighbours, and indigo and its.
const FIRST: Record<string, string> = { S: '#8e2f25', R: '#a86a10', G: '#b8860f', m: '#8a5a1c', M: '#9a5030', P: '#7a2418', D: '#a3432a', n: '#7d3448', N: '#934522', r: '#8f4f26', g: '#7a5a18', d: '#6e2a20' };

/** Where a note lies across the cloth, 0 to 1: low on the left, high on the right. */
export const across = (note: string) => (Math.log2(ratio(note)) - Math.log2(0.75)) / (Math.log2(2.5) - Math.log2(0.75));

/** A dye seen by its own light on the dark: the same colour, lifted towards cotton. */
export const bright = (dye: string) =>
  `#${[1, 3, 5].map((i, c) => Math.round(parseInt(dye.slice(i, i + 2), 16) * 0.72 + [241, 230, 210][c] * 0.28).toString(16).padStart(2, '0')).join('')}`;

/** The one thread that follows the person, before anything is woven. */
export function drawThread(g: CanvasRenderingContext2D, W: number, y: number, px: number) {
  g.fillStyle = PALE;
  g.fillRect(0, y - 5 * px, W, 10 * px);
  g.fillStyle = DYE.S;
  g.fillRect(0, y - 4 * px, W, 8 * px);
  g.fillStyle = bright(DYE.S);
  for (let x = 0; x < W; x += 12 * px) g.fillRect(x, y - 4 * px, 5 * px, 8 * px);
}

export interface Frame {
  /** Left edge and width of the cloth, in pixels. */
  x: number; w: number;
  /** The fell, where the newest thread lies, and how far down the cloth runs. */
  top: number; bottom: number;
  /** Pixels for one second of cloth. */
  speed: number;
  /** One thread, in pixels. */
  thread: number;
}

/** Draws the cloth downward from the fell: the newest at the top. */
export function drawCloth(g: CanvasRenderingContext2D, f: Frame, figures: Figure[], length: number, two: boolean) {
  const rows = Math.min(Math.ceil((f.bottom - f.top) / f.thread), Math.ceil((length * f.speed) / f.thread));
  if (rows <= 0) return;
  const height = Math.min(f.bottom - f.top, rows * f.thread);
  g.fillStyle = COTTON;
  g.fillRect(f.x, f.top, f.w, height);
  g.fillStyle = COTTON2;
  for (let y = f.thread; y < height; y += 2 * f.thread) g.fillRect(f.x, f.top + y, f.w, f.thread);
  // The warp shows through.
  g.fillStyle = '#5a46301a';
  for (let x = f.x + f.thread; x < f.x + f.w; x += 2.3 * f.thread) g.fillRect(x, f.top, f.thread * 0.6, height);

  const inner = f.w * 0.84, left = f.x + f.w * 0.08;
  for (const fig of figures) {
    const from = fig.parts[0].from, to = fig.parts[fig.parts.length - 1].to;
    const yTop = f.top + (length - to) * f.speed, yEnd = f.top + (length - from) * f.speed;
    if (yTop > f.bottom || yEnd < f.top) continue;
    const wide = Math.max(3 * f.thread, inner * (0.028 + 0.052 * fig.level));
    const span = yEnd - yTop;
    for (let y = Math.max(f.top, Math.floor(yTop / f.thread) * f.thread); y < Math.min(f.bottom, yEnd); y += f.thread) {
      // Time runs upward in a figure: it begins at its foot.
      const t = length - (y + f.thread / 2 - f.top) / f.speed;
      const i = fig.parts.findIndex((p) => t < p.to);
      const part = fig.parts[i < 0 ? fig.parts.length - 1 : i], before = fig.parts[i - 1];
      let cx = across(part.note);
      // A glide bends the figure rather than breaking it.
      if (before) cx += (across(before.note) - cx) * Math.max(0, 1 - (t - part.from) / 0.3);
      // A buti is a lozenge with stepped edges, in whole threads. One still being held keeps its width at the top.
      const u = Math.max(0, Math.min(1, (yEnd - y) / Math.max(span, f.thread * 6)));
      const v = fig.open ? u * 0.5 : u, off = Math.abs(2 * v - 1);
      const half = Math.max(f.thread, Math.round((wide * (1 - 0.86 * off ** 1.7)) / f.thread) * f.thread);
      const px = left + inner * cx, dye = (!two ? DYE : fig.who === 1 ? SECOND : FIRST)[part.note[0]];
      g.fillStyle = dye;
      g.fillRect(px - half, y, 2 * half, f.thread);
      // Inside it a lozenge left in the ground, and inside that an eye of the dye again.
      const core = Math.round((half - wide * 0.45) / f.thread) * f.thread;
      if (core > 0) {
        g.fillStyle = COTTON;
        g.fillRect(px - core, y, 2 * core, f.thread);
        const eye = Math.round((core - wide * 0.3) / f.thread) * f.thread;
        if (eye > 0) { g.fillStyle = dye; g.fillRect(px - eye, y, 2 * eye, f.thread); }
      }
      // Every few threads the ground crosses over the figure, as a woven one does.
      if (Math.round(y / f.thread) % 4 === 0) {
        g.fillStyle = '#f1e6d24d';
        for (let x = px - half + f.thread; x < px + half; x += 3 * f.thread) g.fillRect(x, y, f.thread, f.thread);
      }
    }
  }
}

/** The border woven down both sides: small diamonds of madder and indigo, moving with the cloth. */
export function drawBorder(g: CanvasRenderingContext2D, f: Frame, length: number) {
  const t = f.thread, unit = 14 * t, height = Math.min(f.bottom - f.top, length * f.speed);
  for (const side of [f.x + 2 * t, f.x + f.w - 12 * t]) {
    for (let y = 0; y < height; y += t) {
      // Counted from the start of the cloth, so the pattern goes down as the cloth does.
      const along = length * f.speed - y, row = (((along % unit) + unit) % unit) / t;
      const half = Math.round(5 - Math.abs(row - 6));
      if (half <= 0) continue;
      g.fillStyle = Math.floor(along / unit) % 2 ? DYE.S : DYE.P;
      g.fillRect(side + (5 - half) * t, f.top + y, 2 * half * t, t);
    }
  }
}

/** The warp above the fell, with the four strings of the tanpura among it. */
export function drawWarp(g: CanvasRenderingContext2D, W: number, bottom: number, px: number, strings: number[], now: number, still: boolean, stir = 0) {
  g.fillStyle = stir > 0.05 ? `rgba(205,187,155,${0.17 + 0.4 * stir})` : '#cdbb9b2b';
  // The threads move with what is seen, so that one knows that one is seen.
  for (let x = 2 * px; x < W; x += 8 * px) g.fillRect(x + (still ? 0 : 5 * px * stir * Math.sin(x / (23 * px) + now * 9)), 0, px, bottom);
  strings.forEach((at, i) => {
    const age = now - at, live = age >= 0 ? Math.exp(-age * 0.9) : 0;
    const x = W * (0.2 + 0.2 * i), swing = still ? 0 : 6 * px * live * Math.sin(age * 34 + i);
    g.strokeStyle = `rgba(241,214,160,${0.28 + 0.6 * live})`;
    g.lineWidth = 2 * px;
    g.beginPath();
    g.moveTo(x, 0);
    g.quadraticCurveTo(x + swing * 2, bottom / 2, x, bottom);
    g.stroke();
  });
}

/** Where things lie on a kept cloth's picture, so that a light can be laid on it. */
export function clothLayout(length: number) {
  const W = 1200, speed = Math.min(110, Math.max(24, 1500 / Math.max(1, length + 0.6)));
  const H = Math.round(Math.max(700, (length + 0.6) * speed + 260));
  const x = 90, w = W - 180, top = 90, bottom = H - 170;
  return { W, H, x, w, top, bottom, speed, full: Math.max(length + 0.3, (bottom - top) / speed) };
}

/** A kept piece as a picture: the whole cloth, with a border woven round it and its name below. */
export function clothPicture(figures: Figure[], length: number, two: boolean, title: string, font: string): HTMLCanvasElement {
  const { W, H, x, w, top, bottom, speed, full } = clothLayout(length);
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d')!;
  g.fillStyle = ROOM;
  g.fillRect(0, 0, W, H);
  g.fillStyle = COTTON;
  g.fillRect(x, top - 20, w, bottom - top + 40);
  drawCloth(g, { x, w, top, bottom, speed, thread: 5 }, figures, full, two);
  drawBorder(g, { x, w, top, bottom, speed, thread: 4 }, full);
  // Loose warp threads at both ends.
  g.fillStyle = '#cdbb9b88';
  for (let i = x + 6; i < x + w; i += 12) { g.fillRect(i, top - 62, 2, 42); g.fillRect(i, bottom + 20, 2, 42); }
  g.fillStyle = PALE;
  g.textAlign = 'center';
  g.font = `600 64px ${font}`;
  g.fillText(title, W / 2, H - 44, W - 80);
  return c;
}
