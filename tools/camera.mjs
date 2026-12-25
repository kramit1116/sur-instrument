// The camera ways, through the real program: a drawn face and a drawn hand are given to it as its camera.
//   npm run build && node tools/camera.mjs
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';

import { preview } from './preview.mjs';

const require = createRequire(import.meta.url);
let chromium;
try { ({ chromium } = require('playwright')); } catch { ({ chromium } = require(`${execSync('npm root -g').toString().trim()}/playwright`)); }
const PORT = 4333, URL = `http://localhost:${PORT}/`;
const server = await preview(PORT);
mkdirSync('shots', { recursive: true });
const problems = [], out = {};
const expect = (ok, what) => { if (!ok) problems.push(what); };
const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
const face = /window\.face=([\s\S]*?g\.restore\(\);\};)/.exec(readFileSync('tools/drawn-face.js', 'utf8'))[1];

/** A camera made of a drawing. `window.act` says how far the movement is made, 0 to 1. */
function camera({ face, what }) {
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
    } else if (window.present) draw(window.act, 0, Math.sin(n / 17) * 1.5);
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
    loud.gain.value = 0.002;
    source.connect(loud).connect(out);
    source.start();
    setInterval(() => loud.gain.setTargetAtTime(0.002 + 0.2 * window.act, ctx.currentTime, 0.02), 16);
    return out.stream;
  };
  // What was given out, so that it can be taken away again, and what was asked of the screen.
  navigator.mediaDevices.getUserMedia = async (wants) => (window.stream = wants.audio ? breath() : (what === 'pair' ? wide : c).captureStream(30));
  window.locks = [];
  navigator.wakeLock?.__proto__ && Object.defineProperty(navigator.wakeLock, 'request', { value: async () => {
    const lock = { released: false, release: async () => void (lock.released = true) };
    window.locks.push(lock);
    return lock;
  } });
}

async function open(what, lang = 'en') {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });
  await context.addInitScript((l) => localStorage.setItem('tana:lang', l), lang);
  await context.addInitScript(camera, { face, what });
  const page = await context.newPage();
  page.on('pageerror', (e) => problems.push(`script error: ${e.message}`));
  // The one complaint expected is the policy refusing the face library's log.
  page.on('console', (m) => m.type() === 'error' && !/Content Security Policy|^INFO:|googleapis\.com\/v1\/log/.test(m.text()) && problems.push(`console: ${m.text().slice(0, 200)}`));
  page.on('request', (r) => expect(r.url().startsWith(URL) || /^(blob|data):/.test(r.url()), `went elsewhere: ${r.url()}`));
  await page.goto(URL);
  return { context, page };
}
const more = (page) => page.getByRole('button', { name: /^(More|और)$/ }).click();
const line = (page) => page.locator('.large').textContent({ timeout: 1000 }).catch(() => null);

async function until(page, text, ms = 60_000) {
  const end = Date.now() + ms;
  while (Date.now() < end) { if ((await line(page))?.includes(text)) return true; await page.waitForTimeout(100); }
  return false;
}

async function learnAndPlay(what, lang) {
  const { context, page } = await open(what, lang);
  const t0 = Date.now();
  await page.getByRole('button', { name: what === 'breath' ? 'With breath' : 'Begin' }).click();
  expect(await until(page, 'Rest a moment'), `${what}: never asked to rest (${await line(page)})`);
  const ready = Date.now() - t0;
  await page.screenshot({ path: `shots/learn-${what}-rest.png` });
  expect(await until(page, what === 'breath' ? 'blow gently' : 'do something', 15_000), `${what}: never asked to move`);
  // Three movements within the seven seconds.
  for (let i = 0; i < 3; i++) {
    await page.waitForTimeout(600);
    await page.evaluate(() => (window.act = 1));
    await page.waitForTimeout(900);
    if (i === 1) await page.screenshot({ path: `shots/learn-${what}-move.png` });
    await page.evaluate(() => (window.act = 0));
    await page.waitForTimeout(500);
  }
  const playing = await page.getByRole('button', { name: 'Finished' }).waitFor({ timeout: 10_000 }).then(() => true, () => false);
  expect(playing, `${what}: nothing was learnt (${await line(page)})`);
  if (!playing) { await context.close(); return; }
  await page.waitForTimeout(1200);
  for (let i = 0; i < 8; i++) {
    await page.evaluate(() => (window.act = 1));
    await page.waitForTimeout(i % 3 === 2 ? 1900 : 700);
    await page.evaluate(() => (window.act = 0));
    await page.waitForTimeout(700);
  }
  await page.screenshot({ path: `shots/learn-${what}-playing.png` });
  if (what === 'face') {
    // The face goes out of view in the middle of a note: it closes, and this is said.
    await page.evaluate(() => (window.act = 1));
    await page.waitForTimeout(600);
    await page.evaluate(() => (window.present = false));
    await page.waitForTimeout(1500);
    out.lostFace = await page.locator('#seen').textContent();
    expect(out.lostFace === 'I cannot see you', `a lost face is not said: ${out.lostFace}`);
    await page.evaluate(() => { window.present = true; window.act = 0; window.light = 0.12; });
    await page.waitForTimeout(1500);
    out.inTheDark = await page.locator('#seen').textContent();
    expect(out.inTheDark === 'It is too dark', `the dark is not said: ${out.inTheDark}`);
    await page.evaluate(() => (window.light = 1));
  }
  await page.getByRole('button', { name: 'Finished' }).click();
  const events = await page.evaluate(() => JSON.parse(localStorage.getItem('tana:kept'))[0].events);
  const lifts = events.filter((e) => e.kind === 'lift').length, wanted = what === 'face' ? 9 : 8; // the face also goes out of view once
  const ends = events.filter((e) => e.kind === 'end').length;
  out[what] = { secondsUntilReady: +(ready / 1000).toFixed(1), movements: wanted, notes: lifts, ends, glides: events.filter((e) => e.kind === 'glide').length };
  expect(Math.abs(lifts - wanted) <= (what === 'face' ? 1 : 0), `${what}: ${wanted} movements gave ${lifts} notes`);
  expect(ends >= lifts - 1, `${what}: a note was left hanging`);
  await context.close();
}

await learnAndPlay('face', 'en');
await learnAndPlay('hand', 'en');
await learnAndPlay('breath', 'en');
/** Move something `times` times: a face by its `window` name, or a key. */
async function lift(page, how, times) {
  for (let i = 0; i < times; i++) {
    if (how === 'key') await page.keyboard.down('a'); else await page.evaluate((k) => (window[k] = 1), how);
    await page.waitForTimeout(700);
    if (how === 'key') await page.keyboard.up('a'); else await page.evaluate((k) => (window[k] = 0), how);
    await page.waitForTimeout(700);
  }
}
async function lesson(page, act, asks, then = 'do something') {
  expect(await until(page, asks), `never said: ${asks} (${await line(page)})`);
  expect(await until(page, then, 20_000), `never asked to move (${await line(page)})`);
  await page.waitForTimeout(500);
  await lift(page, act, 3);
  await page.getByRole('button', { name: 'Finished' }).waitFor({ timeout: 15_000 }).catch(async () => problems.push(`nothing learnt: ${await line(page)}`));
  await page.waitForTimeout(1200);
}
const counted = (page) => page.evaluate(() => {
  const events = JSON.parse(localStorage.getItem('tana:kept'))[0].events;
  return [0, 1].map((who) => events.filter((e) => e.who === who && e.kind === 'lift').length);
});

// Two faces: each moves only their own notes.
{
  const { context, page } = await open('pair');
  await page.getByRole('button', { name: 'Begin' }).click();
  await lesson(page, 'act', 'Rest a moment');
  await lift(page, 'act', 3);
  await page.evaluate(() => (window.present2 = true));
  await more(page);
  await page.getByRole('button', { name: 'Together' }).click();
  await page.getByRole('button', { name: 'The other by face too' }).click();
  await lesson(page, 'act2', 'Now for the second');
  await lift(page, 'act', 4);
  await lift(page, 'act2', 5);
  await page.screenshot({ path: 'shots/two-faces.png' });
  await page.getByRole('button', { name: 'Finished' }).click();
  const [first, second] = await counted(page);
  out.twoFaces = { firstMoved: 7, firstNotes: first, secondMoved: 5, secondNotes: second };
  expect(first === 7 && second === 5, `two faces: ${first} and ${second} notes for 7 and 5 movements`);
  await context.close();
}
// A face and a key.
{
  const { context, page } = await open('face');
  await page.getByRole('button', { name: 'Begin' }).click();
  await lesson(page, 'act', 'Rest a moment');
  await more(page);
  await page.getByRole('button', { name: 'Together' }).click();
  await page.getByRole('button', { name: 'Play by key or touch' }).click();
  await lift(page, 'act', 3);
  await lift(page, 'key', 4);
  await page.screenshot({ path: 'shots/face-and-key.png' });
  await page.getByRole('button', { name: 'Finished' }).click();
  const [first, second] = await counted(page);
  out.faceAndKey = { firstMoved: 3, firstNotes: first, secondPressed: 4, secondNotes: second };
  expect(first === 3 && second === 4, `face and key: ${first} and ${second} notes for 3 and 4`);
  // "Learn again" and then "Back": there are still two.
  await page.getByRole('button', { name: 'Keep playing' }).click();
  await page.waitForTimeout(4000);
  await more(page);
  await page.getByRole('button', { name: 'Learn again' }).click();
  expect(await until(page, 'Rest a moment'), 'learn again does not ask to rest');
  await page.getByRole('button', { name: 'Back' }).click();
  await page.waitForTimeout(800);
  await lift(page, 'act', 2);
  await lift(page, 'key', 2);
  await page.getByRole('button', { name: 'Finished' }).click();
  const after = await counted(page);
  out.twoAfterBack = { moved: 5, pressed: 6, notes: after };
  expect(after.join() === '5,6', `two, after back: ${after} notes for 5 and 6`);
  await context.close();
}
// "Learn again" and then "Back": the cloth stays on the loom, and what was learnt before still plays.
{
  const { context, page } = await open('face');
  await page.getByRole('button', { name: 'Begin' }).click();
  await lesson(page, 'act', 'Rest a moment');
  out.saysWhat = await page.locator('#how').textContent();
  expect(/plays/.test(out.saysWhat), `what was learnt is not said: ${out.saysWhat}`);
  await lift(page, 'act', 3);
  // The loom is left in the middle of a note: it closes, and does not sound on behind the sheet.
  await page.evaluate(() => (window.act = 1));
  await page.waitForTimeout(600);
  await more(page);
  out.leftOpen = await page.evaluate(() => { const e = JSON.parse(localStorage.getItem('tana:now')).events; return e.filter((x) => x.kind === 'lift').length - e.filter((x) => x.kind === 'end').length; });
  expect(out.leftOpen === 0, 'a note was left sounding behind the sheet');
  await page.evaluate(() => (window.act = 0));
  await page.waitForTimeout(500);
  await page.getByRole('button', { name: 'Learn again' }).click();
  expect(await until(page, 'Rest a moment'), 'learn again does not ask to rest');
  await page.getByRole('button', { name: 'Back' }).click();
  await page.waitForTimeout(800);
  await lift(page, 'act', 3);
  // Finished, and taken back: the face plays on without being learnt again.
  await page.getByRole('button', { name: 'Finished' }).click();
  await page.getByRole('button', { name: 'Keep playing' }).click();
  await page.waitForTimeout(4000);
  await lift(page, 'act', 2);
  await page.getByRole('button', { name: 'Finished' }).click();
  const [first] = await counted(page);
  out.backAndOn = { moved: 9, notes: first };
  expect(first === 9, `back from learning, and on after finishing: ${first} notes for 9 movements`);
  await context.close();
}
// Rest is not where it was (a head has sunk), and the person goes on playing: after a try or two, a note each time.
for (const what of ['face', 'hand']) {
  const { context, page } = await open(what);
  await page.getByRole('button', { name: 'Begin' }).click();
  await lesson(page, 'act', 'Rest a moment');
  await lift(page, 'act', 3);
  const lifts = () => page.evaluate(() => JSON.parse(localStorage.getItem('tana:now')).events.filter((e) => e.kind === 'lift').length);
  const move = async (times) => {
    for (let i = 0; i < times; i++) {
      await page.evaluate(() => (window.act = 1));
      await page.waitForTimeout(800);
      await page.evaluate(() => (window.act = 0.4));
      await page.waitForTimeout(1000);
    }
  };
  await page.evaluate(() => (window.act = 0.4));
  await page.waitForTimeout(1000);
  await move(3);
  const before = await lifts();
  await move(7);
  const notes = (await lifts()) - before;
  out[`${what}RestMoved`] = { moved: 7, notes };
  expect(notes === 7, `${what}, rest moved: ${notes} notes for 7 movements`);
  await context.close();
}
// Breath, and then another raga and another height: the breath still plays.

{
  const { context, page } = await open('hand');
  await page.getByRole('button', { name: 'With breath' }).click();
  await lesson(page, 'act', 'Rest a moment', 'blow gently');
  await lift(page, 'act', 3);
  await more(page);
  await page.getByRole('button', { name: /^Raga/ }).click();
  await page.locator('.choices button[aria-pressed="false"]').first().click();
  await page.waitForTimeout(1500);
  await lift(page, 'act', 3);
  await more(page);
  await page.getByRole('button', { name: /^Raga/ }).click();
  await page.getByRole('button', { name: 'Low' }).click();
  await page.getByRole('button', { name: 'Back' }).click();
  await page.waitForTimeout(1500);
  await lift(page, 'act', 3);
  // A new height and, at once, a new raga, with a microphone that is slow to open.
  await page.evaluate(() => {
    const ask = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
    navigator.mediaDevices.getUserMedia = async (w) => { await new Promise((ok) => setTimeout(ok, 1500)); return ask(w); };
  });
  await more(page);
  await page.getByRole('button', { name: /^Raga/ }).click();
  await page.getByRole('button', { name: 'High' }).click();
  await page.locator('.choices button[aria-pressed="false"]').first().click();
  await page.waitForTimeout(3000);
  await lift(page, 'act', 3);
  await page.getByRole('button', { name: 'Finished' }).click();
  // Each new raga or height began a new cloth: count over all of them.
  const notes = await page.evaluate(() => JSON.parse(localStorage.getItem('tana:kept')).reduce((n, c) => n + c.events.filter((e) => e.kind === 'lift').length, 0));
  out.breathAfterRaga = { moved: 12, notes };
  expect(notes === 12, `breath after a new raga: ${notes} notes for 12`);
  await context.close();
}
// The camera or microphone is taken away in the middle of a note: the note closes, this is said, and it is opened again.
for (const what of ['hand', 'breath']) {
  const { context, page } = await open('hand');
  await page.getByRole('button', { name: what === 'breath' ? 'With breath' : 'Begin' }).click();
  await lesson(page, 'act', 'Rest a moment', what === 'breath' ? 'blow gently' : 'do something');
  const count = () => page.evaluate(() => { const e = JSON.parse(localStorage.getItem('tana:now') || '{"events":[]}').events; return { lifts: e.filter((x) => x.kind === 'lift').length, ends: e.filter((x) => x.kind === 'end').length }; });
  const held = () => page.evaluate(() => window.locks.filter((l) => !l.released).length);
  const awake = await held();
  expect(awake === 1, `${what}: the screen is not asked to stay on while playing (${awake})`);
  await lift(page, 'act', 2);
  // Gone for good: asked for again, it does not open, at first.
  await page.evaluate(() => (window.act = 1));
  await page.waitForTimeout(600);
  await page.evaluate(() => {
    const give = navigator.mediaDevices.getUserMedia;
    window.back = () => (navigator.mediaDevices.getUserMedia = give);
    navigator.mediaDevices.getUserMedia = async () => { throw new DOMException('taken', 'NotReadableError'); };
    window.stream.getTracks().forEach((t) => { t.stop(); t.dispatchEvent(new Event('ended')); });
  });
  await page.waitForTimeout(500);
  const closed = await count(), said = await page.locator('#seen').textContent();
  expect(closed.lifts === 3 && closed.ends === 3, `${what} gone: the note did not close (${JSON.stringify(closed)})`);
  expect(/stopped/.test(said), `${what} gone: not said (${said})`);
  await page.evaluate(() => { window.act = 0; window.back(); });
  // Asked again by itself, with nobody touching anything.
  await page.waitForTimeout(7000);
  await lift(page, 'act', 3);
  const after = await count();
  expect(after.lifts === 6 && after.ends === 6, `${what}, opened again: ${JSON.stringify(after)} for 6 movements`);
  out[`${what}TakenAway`] = { said, closed, afterThreeMore: after };
  await page.getByRole('button', { name: 'Finished' }).click();
  await page.waitForTimeout(500);
  const left = await held();
  expect(left === 0, `${what}: the screen is still held on after finishing`);
  await page.getByRole('button', { name: 'Hear it again' }).click();
  await page.waitForTimeout(300);
  expect((await held()) === 1, `${what}: the screen may go dark while a cloth is heard`);
  await page.getByRole('button', { name: 'Stop' }).click();
  await page.waitForTimeout(300);
  expect((await held()) === 0, `${what}: the screen is held on after the cloth is heard`);
  await context.close();
}
// The pictures stop coming with no word from the camera, or come with nothing in them: an open note closes.
for (const how of ['frozen', 'black']) {
  const { context, page } = await open('hand');
  await page.getByRole('button', { name: 'Begin' }).click();
  await lesson(page, 'act', 'Rest a moment');
  await lift(page, 'act', 1);
  await page.evaluate(() => (window.act = 1));
  await page.waitForTimeout(600);
  if (how === 'frozen') await page.evaluate(() => (HTMLVideoElement.prototype.requestVideoFrameCallback = () => 0));
  else await page.evaluate(() => (window.light = 0));
  await page.waitForTimeout(2500);
  const open_ = await page.evaluate(() => { const e = JSON.parse(localStorage.getItem('tana:now')).events; return e.filter((x) => x.kind === 'lift').length - e.filter((x) => x.kind === 'end').length; });
  expect(open_ === 0, `${how} pictures: a note was left sounding`);
  out[`${how}Pictures`] = { leftSounding: open_ };
  await context.close();
}
// Nobody moves: it blames nobody and offers to look again or a key.
{
  const { context, page } = await open('hand');
  await page.getByRole('button', { name: 'Begin' }).click();
  expect(await until(page, 'did not see it well'), `stillness was taken for a movement (${await line(page)})`);
  await page.screenshot({ path: 'shots/learn-unclear.png' });
  await page.getByRole('button', { name: 'Play by key or touch' }).click();
  expect(await page.getByRole('button', { name: 'Finished' }).isVisible(), 'the key is not offered');
  out.stillness = 'said it did not see a movement';
  await context.close();
}
// The camera refused.
{
  const { context, page } = await open('hand');
  await page.evaluate(() => { navigator.mediaDevices.getUserMedia = async () => { throw new DOMException('no', 'NotAllowedError'); }; });
  await page.getByRole('button', { name: 'Begin' }).click();
  expect(await until(page, 'did not open', 10_000), 'a refused camera is not said');
  out.refused = 'said, with a key offered';
  await context.close();
}
await browser.close();
server.kill();
writeFileSync('results/camera.json', JSON.stringify({ what: 'tools/camera.mjs: a drawn face and a drawn hand as the camera, headless Chromium, no real person', ...out, problems }, null, 1) + '\n');
console.log(JSON.stringify({ ...out, problems }, null, 1));
process.exit(problems.length ? 1 : 0);
