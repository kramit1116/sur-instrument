// The built page in a browser: the first note by one key, one switch through every screen, small screens and large
// letters, accessibility, how long from key to note, and that nothing is asked from anywhere else.
//   npm run build && node tools/check.mjs        (needs the preinstalled Playwright)
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';

import { preview } from './preview.mjs';

const require = createRequire(import.meta.url);
let chromium;
try { ({ chromium } = require('playwright')); } catch { ({ chromium } = require(`${execSync('npm root -g').toString().trim()}/playwright`)); }
const PORT = 4329, URL = `http://localhost:${PORT}/`;
const server = await preview(PORT);
mkdirSync('shots', { recursive: true });
const problems = [], out = {};
const expect = (ok, what) => { if (!ok) problems.push(what); };
const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
const axe = readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');

async function open(width, height, { lang = 'hi', large = false, reduced = false } = {}) {
  // The accessibility checker is put into the page, which the page's own policy would refuse.
  const context = await browser.newContext({ bypassCSP: true, viewport: { width, height }, reducedMotion: reduced ? 'reduce' : 'no-preference', acceptDownloads: true });
  await context.addInitScript((l) => { if (!localStorage.getItem('tana:lang')) localStorage.setItem('tana:lang', l); }, lang);
  const page = await context.newPage();
  page.on('pageerror', (e) => problems.push(`script error: ${e.message}`));
  page.on('console', (m) => m.type() === 'error' && problems.push(`console: ${m.text()}`));
  page.on('request', (r) => expect(r.url().startsWith(URL) || /^(blob|data):/.test(r.url()), `went elsewhere: ${r.url()}`));
  await page.goto(URL);
  if (large) await page.addStyleTag({ content: 'html { font-size: 200% }' });
  await page.evaluate(() => document.fonts.ready);
  return { context, page };
}

async function accessible(page, where) {
  await page.addScriptTag({ content: axe });
  const found = await page.evaluate(async () => (await window.axe.run(document, { resultTypes: ['violations'] })).violations.map((v) => `${v.id}: ${v.nodes[0].target}`));
  for (const f of found) problems.push(`axe on ${where}: ${f}`);
}

const more = (page) => page.getByRole('button', { name: /^(और|More)$/ }).click();
const note = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('tana:kept') ?? '[]')[0]);

// One switch only, from the first sight to a kept cloth and back.
{
  const { context, page } = await open(390, 844);
  const focused = () => page.evaluate(() => (document.activeElement.id === 'loom' ? 'loom' : document.activeElement.textContent));
  const until = async (label) => { for (let i = 0; i < 80; i++) { if (label.test(await focused())) return true; await page.waitForTimeout(250); } expect(false, `the switch never reached ${label}`); return false; };
  await page.keyboard.press('Space');
  for (let i = 0; i < 4; i++) { await page.keyboard.down('Space'); await page.waitForTimeout(400); await page.keyboard.up('Space'); await page.waitForTimeout(200); }
  // Rests of ten, twenty and sixty seconds: the next press is a note every time, and the cloth stays on the loom.
  const lifts = () => page.evaluate(() => JSON.parse(localStorage.getItem('tana:now') || '{"events":[]}').events.filter((e) => e.kind === 'lift').length);
  for (const rest of [5, 10, 20, 60]) {
    await page.waitForTimeout(rest * 1000);
    await page.keyboard.down('Space'); await page.waitForTimeout(400); await page.keyboard.up('Space'); await page.waitForTimeout(200);
  }
  out.oneSwitch = { notesBeforeAndAfterRests: await lifts() };
  expect(out.oneSwitch.notesBeforeAndAfterRests === 8, `after resting, a press was not a note: ${out.oneSwitch.notesBeforeAndAfterRests} of 8`);
  // A long hold asks for the buttons; "Finished" comes last.
  await page.keyboard.down('Space'); await page.waitForTimeout(5500);
  await page.screenshot({ path: 'shots/one-switch-let-go.png' });
  await page.keyboard.up('Space');
  if (await until(/पूरा हुआ/)) await page.keyboard.press('Space');
  await page.waitForTimeout(400);
  // A slip costs nothing: the first button offered is the way back to the loom.
  if (await until(/बजाते रहिए/)) await page.keyboard.press('Space');
  await page.waitForTimeout(400);
  await page.keyboard.down('Space'); await page.waitForTimeout(400); await page.keyboard.up('Space'); await page.waitForTimeout(200);
  expect((await lifts()) === 10, `"keep playing" did not go on with the same cloth: ${await lifts()} notes of 10`);
  await page.keyboard.down('Space'); await page.waitForTimeout(5500); await page.keyboard.up('Space');
  if (await until(/पूरा हुआ/)) await page.keyboard.press('Space');
  await page.waitForTimeout(400);
  const kept = await note(page);
  out.oneSwitch.notes = kept?.events.filter((e) => e.kind === 'lift').length;
  out.oneSwitch.cloths = await page.evaluate(() => JSON.parse(localStorage.getItem('tana:kept')).length);
  expect(out.oneSwitch.notes === 11 && out.oneSwitch.cloths === 1, `one weaving was not kept as one cloth of 11 notes: ${JSON.stringify(out.oneSwitch)}`);
  if (await until(/वापस/)) await page.keyboard.press('Space');
  if (await until(/रखे हुए/)) await page.keyboard.press('Space');
  expect((await page.locator('h2').textContent()) === 'रखे हुए कपड़े', 'the switch did not open the kept cloths');
  await context.close();
}

// Nobody presses "Finished": the page is reloaded in the middle of a note, as a phone does when it is put away.
{
  const { context, page } = await open(390, 844, { lang: 'en' });
  await page.getByRole('button', { name: 'Without the camera' }).click();
  for (let i = 0; i < 6; i++) { await page.keyboard.down('a'); await page.waitForTimeout(300); await page.keyboard.up('a'); await page.waitForTimeout(200); }
  await page.keyboard.down('a'); await page.waitForTimeout(300);
  await page.reload();
  const kept = await note(page);
  out.reloaded = { notes: kept?.events.filter((e) => e.kind === 'lift').length, ends: kept?.events.filter((e) => e.kind === 'end').length };
  expect(out.reloaded.notes === 7 && out.reloaded.ends === 7, `a reload lost the cloth: ${JSON.stringify(out.reloaded)}`);
  await page.getByRole('button', { name: 'Your last cloth' }).click();
  expect((await page.locator('h2').textContent()) === 'Your cloth', 'the last cloth is not offered');
  // Deleted is deleted: not offered again, and hearing it first does not write it down anew.
  await page.getByRole('button', { name: 'Hear it again' }).click();
  await page.evaluate(() => dispatchEvent(new Event('pagehide')));
  await page.getByRole('button', { name: 'Delete' }).click();
  await page.getByRole('button', { name: 'Yes, delete it' }).click();
  expect((await page.getByRole('button', { name: 'Your last cloth' }).count()) === 0, 'a deleted cloth is still offered');
  await page.reload();
  expect((await note(page)) === undefined && (await page.getByRole('button', { name: 'Your last cloth' }).count()) === 0, 'a deleted cloth came back');
  await context.close();
}

// Forty kept cloths, then one stray note and a reload: nothing is dropped, and the note is offered, not kept.
{
  const { context, page } = await open(390, 844, { lang: 'en' });
  await page.evaluate(() => localStorage.setItem('tana:kept', JSON.stringify(Array.from({ length: 40 }, (_, i) => ({ v: 1, raga: 'yaman', sa: 207.65, made: `2026-01-01T00:00:${String(i).padStart(2, '0')}.000Z`, events: [{ t: 0.5, who: 0, kind: 'lift', note: 'S', level: 0.7 }, { t: 1, who: 0, kind: 'end', note: 'S', level: 0.7 }] })))));
  const count = () => page.evaluate(() => JSON.parse(localStorage.getItem('tana:kept')).length);
  await page.getByRole('button', { name: 'Without the camera' }).click();
  await page.keyboard.down('a'); await page.waitForTimeout(300); await page.keyboard.up('a'); await page.waitForTimeout(200);
  await page.reload();
  const left = await count();
  await page.getByRole('button', { name: 'Your last cloth' }).click();
  await page.getByRole('button', { name: 'Keep it' }).click();
  out.fortyKept = { afterAStrayNote: left, afterKeepingIt: await count() };
  expect(left === 40 && out.fortyKept.afterKeepingIt === 41, `kept cloths: ${JSON.stringify(out.fortyKept)}`);
  await context.close();
}

// Two by hand: Space is one person, Enter the other, and so are the two halves of the screen.
{
  const { context, page } = await open(820, 900, { lang: 'en' });
  await page.getByRole('button', { name: 'Without the camera' }).click();
  await more(page);
  await page.getByRole('button', { name: 'Together' }).click();
  await page.getByRole('button', { name: 'Play by key or touch' }).click();
  const hit = async (key) => { await page.keyboard.down(key); await page.waitForTimeout(350); await page.keyboard.up(key); await page.waitForTimeout(350); };
  await hit('a'); await hit('Enter'); await hit('a'); await hit('Enter'); await hit('a');
  for (const x of [150, 650, 650]) { await page.mouse.move(x, 420); await page.mouse.down(); await page.waitForTimeout(350); await page.mouse.up(); await page.waitForTimeout(350); }
  await page.screenshot({ path: 'shots/two-by-hand.png' });
  await page.getByRole('button', { name: 'Finished' }).click();
  const events = (await note(page)).events;
  out.twoByHand = [0, 1].map((who) => events.filter((e) => e.who === who && e.kind === 'lift').length);
  expect(out.twoByHand.join() === '4,4', `two by hand: ${out.twoByHand} notes for 4 and 4`);
  await context.close();
}

// A second hand that comes and stays is asked in; a quick one is not. A cloth can be given a name, and keeps it.
{
  const { context, page } = await open(390, 844, { lang: 'en' });
  await page.getByRole('button', { name: 'Without the camera' }).click();
  const ask = page.getByRole('button', { name: 'Play together?' });
  await page.keyboard.down('a'); await page.keyboard.down('Enter'); await page.waitForTimeout(500); await page.keyboard.up('Enter'); await page.waitForTimeout(1200);
  expect((await ask.count()) === 0, 'a passing second key was asked to join');
  await page.keyboard.down('Enter'); await page.waitForTimeout(1600);
  await page.screenshot({ path: 'shots/ask-together.png' });
  expect((await ask.count()) === 1, 'a second key that stayed was not asked to join');
  await accessible(page, 'asked to join');
  await ask.click();
  await page.keyboard.up('a'); await page.keyboard.up('Enter');
  for (const key of ['a', 'Enter']) { await page.keyboard.down(key); await page.waitForTimeout(350); await page.keyboard.up(key); await page.waitForTimeout(350); }
  await page.getByRole('button', { name: 'Finished' }).click();
  const events = (await note(page)).events;
  expect(events.some((e) => e.who === 1), 'the one who was asked in has no notes of their own');
  await page.getByRole('textbox', { name: 'Name' }).fill('Meena, the first time');
  await page.getByRole('textbox').blur();
  // Taken off, played on and finished again: it is the same cloth under the same name.
  await page.getByRole('button', { name: 'Keep playing' }).click();
  await page.keyboard.down('a'); await page.waitForTimeout(350); await page.keyboard.up('a');
  await page.getByRole('button', { name: 'Finished' }).click();
  await page.reload();
  await page.getByRole('button', { name: 'Kept cloths' }).click();
  await accessible(page, 'kept');
  out.named = { name: (await note(page)).name, onTheList: await page.getByRole('button', { name: /^Meena, the first time/ }).count() };
  expect(out.named.name === 'Meena, the first time' && out.named.onTheList === 1, `the name was not kept: ${JSON.stringify(out.named)}`);
  await context.close();
}

// Another raga or height in the middle: every kept cloth holds only the notes of the raga it names, at one height.
{
  const { context, page } = await open(390, 844, { lang: 'en' });
  const ragas = JSON.parse(readFileSync('src/core/ragas.json', 'utf8'));
  const press = async (n) => { for (let i = 0; i < n; i++) { await page.keyboard.down('a'); await page.waitForTimeout(250); await page.keyboard.up('a'); await page.waitForTimeout(150); } };
  const change = async (name) => {
    await more(page);
    await page.getByRole('button', { name: /^Raga/ }).click();
    await page.locator('.choices button, .sheet .row button').filter({ hasText: name }).first().click();
    if (await page.getByRole('button', { name: 'Back' }).isVisible()) await page.getByRole('button', { name: 'Back' }).click();
  };
  await page.getByRole('button', { name: 'Without the camera' }).click();
  await change('Bhairav');
  await press(8);
  await change('Malkauns');
  await press(4);
  await change('Low');
  await press(3);
  // The raga that is already there is no change.
  await change('Malkauns');
  await press(1);
  // Two notes are no cloth of their own.
  await change('Bhairav');
  await press(2);
  await change('Malkauns');
  await press(3);
  await page.getByRole('button', { name: 'Finished' }).click();
  const cloths = await page.evaluate(() => JSON.parse(localStorage.getItem('tana:kept')));
  const foreign = cloths.flatMap((c) => {
    const r = ragas.find((x) => x.id === c.raga), own = new Set([...r.up, ...r.down].map((n) => n[0]));
    return c.events.filter((e) => !own.has(e.note[0])).map((e) => `${e.note} in ${c.raga}`);
  });
  out.changedMidway = cloths.map((c) => ({ raga: c.raga, sa: c.sa, notes: c.events.filter((e) => e.kind === 'lift').length })).reverse();
  expect(!foreign.length, `notes from outside the raga: ${foreign}`);
  expect(out.changedMidway.map((c) => `${c.raga} ${c.notes}`).join() === 'bhairav 8,malkauns 4,malkauns 4,malkauns 3', `changed midway: ${JSON.stringify(out.changedMidway)}`);
  expect(new Set(out.changedMidway.map((c) => c.sa)).size === 2, 'the cloths do not keep their own height');
  await context.close();
}

// Key to note: what the page itself adds, and what the browser says the sound card adds.
{
  const { context, page } = await open(1280, 800, { lang: 'en' });
  await page.addInitScript(() => {});
  await page.evaluate(() => {
    const Real = window.AudioContext;
    window.AudioContext = class extends Real { constructor(o) { super(o); window.ctx = this; } };
    const real = AudioParam.prototype.setTargetAtTime;
    window.waits = [];
    AudioParam.prototype.setTargetAtTime = function (v, t, c) { if (window.asked && v > 0.05 && v < 0.3) { window.waits.push(performance.now() - window.asked); window.asked = 0; } return real.call(this, v, t, c); };
    addEventListener('keydown', (e) => { window.asked = e.timeStamp; }, true);
  });
  await page.getByRole('button', { name: 'Without the camera' }).click();
  await page.waitForTimeout(500);
  for (let i = 0; i < 20; i++) { await page.keyboard.down('a'); await page.waitForTimeout(120); await page.keyboard.up('a'); await page.waitForTimeout(200); }
  const m = await page.evaluate(() => ({ waits: window.waits.sort((a, b) => a - b), base: window.ctx.baseLatency, output: window.ctx.outputLatency }));
  expect(m.waits.length >= 19, `only ${m.waits.length} of 20 presses opened a note`);
  out.keyToNote = { presses: m.waits.length, msInThePage: +m.waits[m.waits.length >> 1].toFixed(1), worstMsInThePage: +m.waits[m.waits.length - 1].toFixed(1), msBaseLatency: +(1000 * m.base).toFixed(1), msOutputLatencyHeadless: +(1000 * (m.output ?? 0)).toFixed(1), note: 'headless Chromium; a phone and its loudspeaker add more, which only a person can measure' };
  await accessible(page, 'playing');
  await more(page);
  await page.getByRole('button', { name: /Raga/ }).click();
  await accessible(page, 'raga');
  await page.getByRole('button', { name: 'Back' }).click();
  await page.getByRole('button', { name: 'Finished' }).click();
  await accessible(page, 'finished');
  const [wav] = await Promise.all([page.waitForEvent('download', { timeout: 60_000 }), page.getByRole('button', { name: 'Save the sound' }).click()]);
  const bytes = readFileSync(await wav.path());
  let peak = 0; for (let i = 44; i + 1 < bytes.length; i += 2) peak = Math.max(peak, Math.abs(bytes.readInt16LE(i)));
  out.savedSound = { bytes: bytes.length, riff: bytes.subarray(0, 4).toString(), peak: +(peak / 32767).toFixed(2) };
  expect(out.savedSound.riff === 'RIFF' && out.savedSound.peak > 0.05, 'the saved sound is empty');
  const [png] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Save the picture' }).click()]);
  out.savedPicture = readFileSync(await png.path()).length;
  await context.close();
}

// Small screen, large letters: everything can be reached, nothing runs off the side.
for (const lang of ['hi', 'en']) {
  const { context, page } = await open(360, 640, { lang, large: true });
  const fits = async (where) => {
    await page.screenshot({ path: `shots/large-${lang}-${where}.png` });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${lang} ${where}: wider than the screen at 200%`);
  };
  await fits('first');
  await accessible(page, `first ${lang}`);
  for (const [name, label] of [['helper', /^(साथ बैठने वाले के लिए|For the one who helps)$/], ['ragas', /^(रागों के बारे में|About the ragas)$/]]) {
    await page.getByRole('button', { name: label }).click();
    await fits(name);
    await accessible(page, `${name} ${lang}`);
    await page.getByRole('button', { name: /^(वापस|Back)$/ }).click();
  }
  await page.getByRole('button', { name: /^(बिना कैमरे के|Without the camera)$/ }).click();
  await page.waitForTimeout(300);
  await fits('play-empty');
  await page.keyboard.down('a'); await page.waitForTimeout(600); await page.keyboard.up('a'); await page.waitForTimeout(300);
  await fits('play');
  await more(page);
  await page.getByRole('button', { name: /^(राग|Raga)/ }).click();
  await fits('raga');
  await page.getByRole('button', { name: /^(वापस|Back)$/ }).click();
  await more(page);
  await fits('more');
  await accessible(page, `more ${lang}`);
  await page.getByRole('button', { name: /^(वापस|Back)$/ }).click();
  await page.getByRole('button', { name: /^(पूरा हुआ|Finished)$/ }).click();
  await fits('finished');
  await context.close();
}

await browser.close();
server.kill();
mkdirSync('results', { recursive: true });
writeFileSync('results/page.json', JSON.stringify({ ...out, problems }, null, 1) + '\n');
console.log(JSON.stringify({ ...out, problems }, null, 1));
process.exit(problems.length ? 1 : 0);
