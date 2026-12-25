// How long from a movement to its note through the camera, also with the processor slowed as on a cheaper phone.
//   npm run build && node tools/delay.mjs
import { createRequire } from 'node:module';
import { execSync, spawn } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';

const require = createRequire(import.meta.url);
let chromium;
try { ({ chromium } = require('playwright')); } catch { ({ chromium } = require(`${execSync('npm root -g').toString().trim()}/playwright`)); }
const PORT = 4337, URL = `http://localhost:${PORT}/`;
const server = spawn(process.execPath, ['node_modules/vite/bin/vite.js', 'preview', '--port', String(PORT), '--strictPort'], { stdio: 'pipe' });
await new Promise((ok, no) => { server.stdout.on('data', (d) => d.toString().includes(String(PORT)) && ok()); server.on('exit', () => no(new Error('no preview server'))); });
mkdirSync('shots', { recursive: true });
const problems = [], out = {};
const expect = (ok, what) => { if (!ok) problems.push(what); };
const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
const face = /window\.face=([\s\S]*?g\.restore\(\);\};)/.exec(readFileSync('tools/drawn-face.js', 'utf8'))[1];

/** A camera made of a drawing. `window.act` says how far the movement is made, 0 to 1. */
function camera({ face, what, every, from }) {
  const c = document.createElement('canvas');
  c.width = 320;
  c.height = 240;
  const g = c.getContext('2d');
  const draw = eval(`(${face.replace(/;$/, '')})`);
  window.act = 0;
  window.light = 1;
  window.present = true;
  // Two faces: the second sits to the other side of the picture.
  window.act2 = 0;
  window.present2 = false;
  const wide = document.createElement('canvas');
  wide.width = 640;
  wide.height = 240;
  const w = wide.getContext('2d');
  let n = 0;
  setInterval(() => {
    n++;
    if (what === 'hand') {
      // No face: a room with stripes, and a hand-sized thing that rises.
      g.fillStyle = '#6d7b72';
      g.fillRect(0, 0, 320, 240);
      for (let x = 0; x < 320; x += 37) { g.fillStyle = '#55524a'; g.fillRect(x, 0, 14, 240); }
      g.fillStyle = '#c99a72';
      g.beginPath();
      g.ellipse(200, 170 - 40 * window.act, 30, 38, 0, 0, 7);
      g.fill();
    } else if (window.present) draw(window.act, 0, Math.sin(n / every + from) * 1.5);
    else { g.fillStyle = '#8a9aa0'; g.fillRect(0, 0, 320, 240); }
    if (window.light < 1) { g.fillStyle = `rgba(0,0,0,${1 - window.light})`; g.fillRect(0, 0, 320, 240); }
    // A camera is never quite still.
    for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(${i % 2 ? '255,255,255' : '0,0,0'},0.25)`; g.fillRect((n * 97 + i * 53) % 320, (n * 31 + i * 71) % 240, 2, 2); }
    if (what === 'pair') {
      w.fillStyle = '#8a9aa0';
      w.fillRect(0, 0, 640, 240);
      w.drawImage(c, 0, 0);
      if (window.present2) { draw(window.act2, 0, Math.sin(n / 13)); w.drawImage(c, 320, 0); }
    }
  }, 33);
  // A microphone made of hiss: louder while the movement is made.
  const breath = () => {
    const ctx = new AudioContext(), out = ctx.createMediaStreamDestination(), noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const source = ctx.createBufferSource(), loud = ctx.createGain();
    source.buffer = noise;
    source.loop = true;
    source.connect(loud).connect(out);
    source.start();
    setInterval(() => loud.gain.setTargetAtTime(0.002 + 0.2 * window.act, ctx.currentTime, 0.02), 16);
    return out.stream;
  };
  navigator.mediaDevices.getUserMedia = async (wants) => (wants.audio ? breath() : (what === 'pair' ? wide : c).captureStream(30));
}

async function open(what, sway, lang = 'en') {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });
  await context.addInitScript((l) => localStorage.setItem('tana:lang', l), lang);
  await context.addInitScript(camera, { face, what, ...sway });
  const page = await context.newPage();
  page.on('pageerror', (e) => problems.push(`script error: ${e.message}`));
  // The one complaint expected is the policy refusing the face library's log.
  page.on('console', (m) => m.type() === 'error' && !/Content Security Policy|^INFO:|googleapis\.com\/v1\/log/.test(m.text()) && problems.push(`console: ${m.text().slice(0, 200)}`));
  page.on('request', (r) => expect(r.url().startsWith(URL) || /^(blob|data):/.test(r.url()), `went elsewhere: ${r.url()}`));
  await page.goto(URL);
  return { context, page };
}
// Three sways, so that one lucky place in the sway does not speak for all.
const SWAYS = [{ every: 17, from: 0 }, { every: 34, from: 2 }, { every: 34, from: 4.5 }];
for (const what of ['face', 'hand']) for (const slow of [1, 4, 6]) {
  const waits = [], takes = [];
  for (const sway of SWAYS) {
  const { context, page } = await open(what, sway);
  // The moment the voice is told to open.
  await page.evaluate(() => {
    const real = AudioParam.prototype.setTargetAtTime;
    window.waits = [];
    AudioParam.prototype.setTargetAtTime = function (v, t, c) {
      if (window.asked && v > 0.09 && v < 0.3 && c > 0.05) { window.waits.push(performance.now() - window.asked); window.asked = 0; }
      return real.call(this, v, t, c);
    };
  });
  const cdp = await context.newCDPSession(page);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: slow });
  await page.getByRole('button', { name: 'Begin' }).click();
  await page.getByText('Now do something').waitFor({ timeout: 90_000 });
  for (let i = 0; i < 3; i++) {
    await page.waitForTimeout(600);
    await page.evaluate(() => (window.act = 1));
    await page.waitForTimeout(900);
    await page.evaluate(() => (window.act = 0));
    await page.waitForTimeout(500);
  }
  const playing = await page.getByRole('button', { name: 'Finished' }).waitFor({ timeout: 20_000 }).then(() => true, () => false);
  if (!playing) { problems.push(`${what} x${slow}: nothing was learnt`); await context.close(); continue; }
  takes.push((await page.locator('#how').textContent()).split('.')[0]);
  await page.waitForTimeout(1500);
  for (let i = 0; i < 20; i++) {
    await page.evaluate(() => { window.asked = performance.now(); window.act = 1; });
    await page.waitForTimeout(700);
    await page.evaluate(() => (window.act = 0));
    await page.waitForTimeout(700 + (i % 5) * 17);
  }
  const these = await page.evaluate(() => window.waits);
  expect(these.length >= 18, `${what} x${slow}, sway ${sway.every}/${sway.from}: ${these.length} of 20 notes`);
  waits.push(...these);
  await context.close();
  }
  waits.sort((a, b) => a - b);
  out[`${what}, processor ${slow === 1 ? 'as it is' : `${slow} times slower`}`] = waits.length ? { notes: `${waits.length} of 60`, middleMs: Math.round(waits[waits.length >> 1]), worstMs: Math.round(waits[waits.length - 1]), takes: [...new Set(takes)] } : { notes: '0 of 60' };
}
await browser.close();
server.kill();
const what = 'tools/delay.mjs: from the drawing changing to the voice being told to open, headless Chromium on a cloud machine. A real camera and loudspeaker add their own delay, which only a person can measure.';
writeFileSync('results/delay.json', JSON.stringify({ what, ...out, problems }, null, 1) + '\n');
console.log(JSON.stringify({ ...out, problems }, null, 1));
