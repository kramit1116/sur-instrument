// Renders each raga with the program's own sound in Chromium, measures it, and keeps a minute of each to listen to.
//   node tools/sound.mjs        (needs the preinstalled Playwright, and ffmpeg for the mp3 files)
import { createRequire } from 'node:module';
import { execFileSync, execSync } from 'node:child_process';
import { mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { createServer } from 'vite';

const require = createRequire(import.meta.url);
let chromium;
try { ({ chromium } = require('playwright')); } catch { ({ chromium } = require(`${execSync('npm root -g').toString().trim()}/playwright`)); }
const server = await createServer({ server: { port: 4327 }, logLevel: 'error' });
await server.listen();
const browser = await chromium.launch();
const page = await browser.newPage();
await page.goto('http://localhost:4327/tools/blank.html');
mkdirSync('results/listen', { recursive: true });

const RATE = 44100;
async function render(id, options) {
  const got = await page.evaluate(async ([id, options]) => {
    const { render } = await import('/tools/render-page.ts');
    const r = await render(id, options);
    const b64 = (a) => { const u = new Uint8Array(a.buffer); let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode(...u.subarray(i, i + 0x8000)); return btoa(s); };
    return { left: b64(r.left), right: b64(r.right), events: r.events };
  }, [id, options]);
  const floats = (s) => { const b = Buffer.from(s, 'base64'); return new Float32Array(b.buffer, b.byteOffset, b.length / 4); };
  return { left: floats(got.left), right: floats(got.right), events: got.events };
}

const RATIO = { S: 1, r: 16 / 15, R: 9 / 8, g: 6 / 5, G: 5 / 4, m: 4 / 3, M: 45 / 32, P: 3 / 2, d: 8 / 5, D: 5 / 3, n: 9 / 5, N: 15 / 8 };
const ratio = (n) => RATIO[n[0]] * (n[1] === '.' ? 0.5 : n[1] === "'" ? 2 : 1);
const db = (x) => 20 * Math.log10(x + 1e-9);

/** The frequency near `f` that fits a stretch best, by correlating with sines a cent apart. */
function pitch(x, from, to, f) {
  let best = 0, at = 0;
  for (let c = -40; c <= 40; c++) {
    const w = (2 * Math.PI * f * 2 ** (c / 1200)) / RATE;
    let re = 0, im = 0;
    for (let i = from; i < to; i++) { const hann = 0.5 - 0.5 * Math.cos((2 * Math.PI * (i - from)) / (to - from)); re += x[i] * hann * Math.cos(w * i); im += x[i] * hann * Math.sin(w * i); }
    const p = re * re + im * im;
    if (p > best) [best, at] = [p, c];
  }
  return at;
}

function loudness(r) {
  let peak = 0, jump = 0, rise = 0;
  for (const x of [r.left, r.right]) for (let i = 1; i < x.length; i++) { peak = Math.max(peak, Math.abs(x[i])); jump = Math.max(jump, Math.abs(x[i] - x[i - 1])); }
  const win = RATE / 10, rms = [];
  for (let a = 0; a + win <= r.left.length; a += win / 5) { let s = 0; for (let i = a; i < a + win; i++) s += r.left[i] ** 2; rms.push(Math.sqrt(s / win)); }
  // From one tenth of a second to the next, after the drone has come in.
  for (let i = 15; i < rms.length; i++) rise = Math.max(rise, db(rms[i]) - db(rms[i - 5]));
  return { peakDbfs: +db(peak).toFixed(1), largestStep: +jump.toFixed(3), largestRiseDbIn100ms: +rise.toFixed(1) };
}

const results = {};
for (const id of ['bhairav', 'jaunpuri', 'sarang', 'bhimpalasi', 'yaman', 'bhoopali', 'desh', 'malkauns']) {
  const full = await render(id, {});
  const voice = await render(id, { drone: false });
  // Every note held still for long enough to measure: the middle of it, after the slide.
  const off = [];
  voice.events.forEach((e, i) => {
    if (e.kind === 'end') return;
    const next = voice.events.slice(i + 1).find((n) => n.who === e.who);
    if (!next || next.t - e.t < 0.6) return;
    const from = Math.round((e.t + 0.3) * RATE), to = Math.round((e.t + Math.min(0.65, next.t - e.t)) * RATE);
    off.push(pitch(voice.left, from, to, 207.65 * ratio(e.note)));
  });
  // A click would be a step larger where a note opens, moves or closes than anywhere in the middle of one.
  const near = new Uint8Array(voice.left.length);
  for (const e of voice.events) near.fill(1, Math.max(0, Math.round((e.t - 0.005) * RATE)), Math.round((e.t + 0.08) * RATE));
  let atChange = 0, within = 0;
  for (let i = 1; i < voice.left.length; i++) { const d = Math.abs(voice.left[i] - voice.left[i - 1]); if (near[i]) atChange = Math.max(atChange, d); else within = Math.max(within, d); }
  results[id] = { ...loudness(full), voiceStepWhereNotesChange: +atChange.toFixed(3), voiceStepWithinNotes: +within.toFixed(3), notesMeasured: off.length, worstCents: Math.max(...off.map(Math.abs)) };
  const raw = `results/listen/${id}.f32`;
  const inter = new Float32Array(full.left.length * 2);
  for (let i = 0; i < full.left.length; i++) { inter[2 * i] = full.left[i]; inter[2 * i + 1] = full.right[i]; }
  writeFileSync(raw, Buffer.from(inter.buffer));
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'f32le', '-ar', String(RATE), '-ac', '2', '-i', raw, '-b:a', '80k', `results/listen/${id}.mp3`]);
  rmSync(raw);
}
const two = await render('yaman', { two: true });
results.twoPlayers = loudness(two);
// The drone's round, eight seconds apart, is never the same twice.
const drone = await render('yaman', { voices: false, seconds: 40 });
const round = Math.round(5.05 * RATE);
let differ = 0, size = 0;
for (let i = 10 * RATE; i < 15 * RATE; i++) { differ += (drone.left[i] - drone.left[i + round]) ** 2; size += drone.left[i] ** 2; }
results.droneRoundDiffersFromNext = +Math.sqrt(differ / size).toFixed(2);
writeFileSync('results/sound.json', JSON.stringify(results, null, 1) + '\n');
console.log(results);
const bad = Object.entries(results).filter(([k, v]) => k !== 'droneRoundDiffersFromNext' && (v.peakDbfs > -6 || v.largestRiseDbIn100ms > 12 || v.largestStep > 0.2 || v.voiceStepWhereNotesChange > 1.25 * v.voiceStepWithinNotes || v.worstCents > 10));
await browser.close();
await server.close();
if (bad.length || results.droneRoundDiffersFromNext < 0.2) { console.log('FAILED', bad.map(([k]) => k)); process.exit(1); }
