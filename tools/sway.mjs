// The plain picture against a drawn face that is never quite still: it sways a little, sideways and up and down,
// while it lifts an eyebrow, or while a fingertip beside it rises. Also a movement that is the whole head, which steadying must not take away.
//   node tools/sway.mjs      (about two minutes)
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';

const require = createRequire(import.meta.url);
let chromium;
try { ({ chromium } = require('playwright')); } catch { ({ chromium } = require(`${execSync('npm root -g').toString().trim()}/playwright`)); }
const core = `${mkdtempSync(`${tmpdir()}/sway-`)}/core.js`;
writeFileSync(`${core}.ts`, `export * from '${process.cwd()}/src/core/sense';\nexport * from '${process.cwd()}/src/core/learn';\n`);
execSync(`npx rolldown ${core}.ts --format iife --name Core -o ${core}`, { stdio: 'pipe' });
const face = /window\.face=([\s\S]*?g\.restore\(\);\};)/.exec(readFileSync('tools/drawn-face.js', 'utf8'))[1].replace(/;$/, '');
const browser = await chromium.launch(), page = await browser.newPage(), errors = [];
page.on('pageerror', (e) => errors.push(e.message));
await page.addScriptTag({ path: core });
const lines = await page.evaluate((face) => {
  const { understand, shrink, WIDE, HIGH, BLOCK } = window.Core;
  const c = document.createElement('canvas');
  c.width = 320;
  c.height = 240;
  const g = c.getContext('2d');
  const draw = eval(`(${face})`);
  const s = document.createElement('canvas');
  s.width = WIDE * BLOCK;
  s.height = HIGH * BLOCK;
  const h = s.getContext('2d', { willReadFrequently: true });
  let n = 0, fingering = false;
  const cache = new Map();
  // `head` is how far the head itself is moved, in points of the 320-wide picture, as the movement being made.
  const pic = (brow, dx, dy, head) => {
    const qx = Math.round((dx + head) * 20) / 20, qy = Math.round(dy * 20) / 20, key = `${fingering}/${brow}/${qx}/${qy}/${n++ % 6}`;
    let o = cache.get(key);
    if (o) return o;
    g.save();
    g.fillStyle = '#8a9aa0';
    g.fillRect(0, 0, 320, 240);
    g.translate(0, qy);
    draw(fingering ? 0 : brow, 0, qx);
    g.restore();
    // A fingertip held up beside the head, which does not sway with it.
    if (fingering) {
      g.fillStyle = '#7d4d31';
      g.beginPath();
      g.roundRect(262, 150 - 14 * brow, 16, 60, 8);
      g.fill();
    }
    // A camera is never quite still.
    for (let i = 0; i < 60; i++) {
      g.fillStyle = `rgba(${i % 2 ? '255,255,255' : '0,0,0'},0.25)`;
      g.fillRect((n * 97 + i * 53) % 320, (n * 31 + i * 71) % 240, 2, 2);
    }
    h.drawImage(c, 0, 0, s.width, s.height);
    o = shrink(h.getImageData(0, 0, s.width, s.height).data);
    cache.set(key, o);
    return o;
  };
  const out = [];
  for (const move of ['an eyebrow', 'a fingertip', 'the head'])
    for (const amp of [0, 0.75, 1.5, 3])
      for (const T of [3.5, 7])
        for (const fps of [30, 10, 5]) {
          if ((!amp && T > 3.5) || (move !== 'an eyebrow' && amp > 1.5)) continue;
          fingering = move === 'a fingertip';
          let learnt = 0, heard = 0, all = 0, short = 0, worst = 12;
          for (let k = 0; k < 16; k++) {
            const ph = (k / 16) * 6.283, x = (t) => amp * Math.sin((6.283 * t) / T + ph), y = (t) => 0.6 * amp * Math.sin((6.283 * t) / (T * 1.3) + 2 * ph);
            const at = (t, a) => ({ picture: move === 'the head' ? pic(0, x(t), y(t), 14 * a) : pic(a, x(t), y(t), 0), face: null });
            const still = [], moved = [];
            const act = (t) => { const u = t - 3.5; for (let i = 0; i < 3; i++) if (u > 0.5 + i * 1.4 && u < 1.2 + i * 1.4) return 1; return 0; };
            for (let t = 1; t < 3.5; t += 1 / fps) still.push(at(t, 0));
            for (let t = 3.5; t < 10.5; t += 1 / fps) moved.push(at(t, act(t)));
            const sense = understand(still, moved, true);
            if (!sense) continue;
            learnt++;
            const hit = Array(12).fill(0);
            for (let t = 11; t < 11 + 12 * 1.4 + 1; t += 1 / 30) {
              const i = Math.floor((t - 11.7) / 1.4), a = i >= 0 && i < 12 && t - 11.7 - i * 1.4 < 0.7 ? 1 : 0;
              if (sense.gate.feed(t, sense.read(at(t, a))).began && i >= 0 && i < 12) hit[i]++;
            }
            const good = hit.filter((v) => v === 1).length;
            heard += good;
            all += 12;
            if (good < 11) short++;
            worst = Math.min(worst, good);
          }
          out.push({ move, sway: amp, every: T, picturesASecond: fps, learnt: `${learnt} of 16`, notes: `${heard} of ${all}`, fewerThan11of12: short, worst });
        }
  return out;
}, face);
await browser.close();
// What must hold: whenever the picture is taken, at least 11 of 12 are heard, up to a sway of 1.5 points.
// A small fingertip is asked only to be learnt and counted here, not held to the same bar: see the design's limits.
const problems = [...errors, ...lines.filter((l) => l.move !== 'a fingertip' && l.sway <= 1.5 && (l.fewerThan11of12 || l.learnt === '0 of 16')).map((l) => `${l.move}, sway ${l.sway} every ${l.every} s, ${l.picturesASecond} a second: ${l.fewerThan11of12} people short, ${l.learnt} learnt`)];
writeFileSync('results/sway.json', `${JSON.stringify({ what: 'tools/sway.mjs: the plain picture, a drawn face 120 points wide in a picture 320 wide, swaying by `sway` points; 16 starting places of the sway a line, 12 movements each. No real person.', lines, problems }, null, 1)}\n`);
for (const l of lines) console.log(`${l.move}, sway ${l.sway} every ${l.every} s at ${l.picturesASecond}/s: learnt ${l.learnt}, ${l.notes}, short ${l.fewerThan11of12}, worst ${l.worst}`);
console.log(problems);
process.exit(problems.length ? 1 : 0);
