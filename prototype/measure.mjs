// Made-up movements, 30 pictures a second. node prototype/measure.mjs
import { writeFileSync } from 'node:fs';
import { Gate, Picture, learn } from './learn.js';
import { Player } from './play.js';
import { RAGAS } from './raga.js';
const seeded = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647;
const bell = (r) => Math.sqrt(-2 * Math.log(r() + 1e-9)) * Math.cos(6.283 * r());
// The rules once more, written apart from raga.js, straight from the sources: who may follow whom.
const RULES = {
  yaman: { up: 'SR RG GM MP PD DN NS', down: 'SN ND DP PM MG GR RS', rest: 'SGPN' },
  bhoopali: { up: 'SR RG GP PD DS', down: 'SD DP PG GR RS', rest: 'SGPD' },
  desh: { up: 'SR Rm mP PN NS GS', down: 'Sn nD DP Pm mG GR RG GS', rest: 'SRP' },
};
const height = (x) => ({ S: 0, r: 1, R: 2, g: 3, G: 4, m: 5, M: 6, P: 7, d: 8, D: 9, n: 10, N: 11 })[x[0]] + (x[1] === '.' ? -12 : x[1] === "'" ? 12 : 0);
function broken(raga, notes) {
  const R = RULES[raga], bad = [];
  notes.slice(1).forEach((b, i) => { const a = notes[i], way = height(b) > height(a) ? 'up' : 'down'; const pair = a[0] + b[0]; if (!`${R[way]} ${raga === 'desh' && pair === 'RG' ? 'RG' : ''}`.split(' ').includes(pair)) bad.push(`${a}${b}`); });
  return bad;
}
const FPS = 30;
// Each person: how far they move (of the channel's whole range), noise, tremor, how the lift goes.
const PEOPLE = {
  'easy movement': { far: 0.5, noise: 0.01 },
  'tiny range, an eyebrow': { far: 0.035, noise: 0.004 },
  'tremor, 5 a second': { far: 0.4, noise: 0.01, tremor: 0.12, hz: 5 },
  'slow, 1.2 s to lift': { far: 0.3, noise: 0.01, rise: 1.2 },
  'tires to a third': { far: 0.4, noise: 0.01, tire: 0.33 },
  'head sinks slowly': { far: 0.2, noise: 0.01, drift: -0.2 },
  'one switch': { far: 1, noise: 0, rise: 0.001 },
};
function run(p, raga, seed, naive) {
  const r = seeded(seed), other = Array.from({ length: 12 }, () => r()), T = 150;
  const lifts = []; let t = 14; while (t < T - 4) { const held = r() < 0.3 ? 2.6 : 0.5 + 0.5 * r(); lifts.push([t, t + held + (p.rise ?? 0.15)]); t += held + (p.rise ?? 0.15) + 0.9 + 1.6 * r(); }
  const all = [[4, 5.2], [6.4, 7.6], [8.8, 10], ...lifts];
  const at = (t, tremble = true) => { let v = 0; for (const [a, b] of all) { const up = p.rise ?? 0.15; if (t > a && t < b + 0.15) v = Math.min(1, (t - a) / up) * Math.min(1, Math.max(0, (b + 0.15 - t) / 0.15)); }
    const tired = p.tire ? 1 - (1 - p.tire) * Math.min(1, Math.max(0, (t - 14) / 90)) : 1;
    return 0.3 + p.far * v * tired + (p.drift ?? 0) * Math.max(0, t - 10) / T + (tremble && p.tremor ? p.tremor * Math.sin(6.283 * p.hz * t) * (0.3 + 0.7 * v) : 0) + p.noise * bell(r); };
  const frame = (t) => [...other.map((o, i) => o + 0.02 * bell(r) + 0.03 * Math.sin(t / 3 + i)), at(t)];
  const S = [], M = []; let i = 0;
  for (; i / FPS < 3; i++) S.push(frame(i / FPS)); for (; i / FPS < 10.5; i++) M.push(frame(i / FPS));
  const l = learn(S, M), gate = new Gate(l), notes = [], out = [];
  const pl = new Player(raga, seeded(seed + 9), (e) => out.push(e)); let was = false;
  for (; i / FPS < T; i++) { const t = i / FPS, f = frame(t); let g;
    if (naive) { const open = (f[l.channel] - l.rest) * l.sign > 0.45 * l.far; g = { open, began: open && !was, ended: was && !open, level: 1 }; was = open; } else g = gate.feed(t, f);
    pl.feed(t, g); }
  const begun = out.filter((e) => e.how === 'lift'); const delays = []; let missed = 0, used = new Set();
  for (const [a, b] of lifts) { const hit = begun.findIndex((e, k) => !used.has(k) && e.t >= a - 0.05 && e.t <= b + 0.3); if (hit < 0) missed++; else { used.add(hit); delays.push(begun[hit].t - a); } }
  const seq = out.filter((e) => e.how).map((e) => e.note), long = out.filter((e) => e.end && e.held > 2.4);
  delays.sort((a, b) => a - b);
  return { right: l.channel === 12, lifts: lifts.length, missed, extra: begun.length - used.size, delay: delays[delays.length >> 1], notes: seq, bad: broken(raga, seq), restless: long.filter((e) => !RULES[raga].rest.includes(e.note[0])).length, long: long.length };
}
const result = {};
for (const [who, p] of Object.entries(PEOPLE)) for (const naive of [false, true]) {
  const all = Object.keys(RAGAS).flatMap((raga) => [1, 2, 3, 4, 5, 6].map((s) => run(p, raga, s * 7919, naive))), sum = (f) => all.reduce((n, x) => n + f(x), 0);
  result[`${who}${naive ? ' (control: one fixed line)' : ''}`] = { movementFound: `${sum((x) => +x.right)} of ${all.length}`, lifts: sum((x) => x.lifts), missed: sum((x) => x.missed), extra: sum((x) => x.extra), msFromMovementToNote: Math.round(1000 * all.map((x) => x.delay ?? 9).sort((a, b) => a - b)[all.length >> 1]), notes: sum((x) => x.notes.length), againstTheRaga: sum((x) => x.bad.length), ...(sum((x) => x.bad.length) && { which: all.flatMap((x) => x.bad) }), longHoldsNotAtRest: `${sum((x) => x.restless)} of ${sum((x) => x.long)}` };
}
// Without a model: a small thing moves 2 pixels in a noisy 64 x 48 picture while the light changes.
{ const r = seeded(77), W = 64, H = 48, room = Array.from({ length: W * H }, (_, i) => 90 + 50 * Math.sin(i / 7) * Math.cos((i / W) / 5) + 20 * r());
  const pic = (v, light, sway = 0) => Float32Array.from(room, (_, i) => { const x = i % W, y = (i / W) | 0, b = room[y * W + Math.min(W - 1, Math.max(0, Math.round(x + sway)))]; const d = Math.hypot((x - 34) / 3, (y - 30 + 2 * v) / 6); return (d < 1 ? 200 : b) * light + 4 * bell(r); });
  const wave = (t) => Math.max(0, Math.sin(t)); const p = new Picture(Array.from({ length: 60 }, () => pic(0, 1)), Array.from({ length: 150 }, (_, i) => pic(wave(i / 12), 1)));
  const see = (v, light) => { const a = Array.from({ length: 40 }, () => p.value(pic(v, light))); const m = a.reduce((x, y) => x + y) / 40; return [+m.toFixed(2), +Math.sqrt(a.reduce((x, y) => x + (y - m) ** 2, 0) / 40).toFixed(3)]; };
  result.pictureWithoutModel = { still: see(0, 1), half: see(0.5, 1), moved: see(1, 1), stillDarker30: see(0, 0.7), movedDarker30: see(1, 0.7), meaning: '[mean, spread]' }; }
result.aLine = Object.fromEntries(Object.keys(RAGAS).map((g) => [g, run(PEOPLE['easy movement'], g, 7919).notes.join(' ')]));
writeFileSync(new URL('../results/prototype-movement.json', import.meta.url), JSON.stringify(result, null, 1) + '\n');
console.log(JSON.stringify(result, null, 1));
