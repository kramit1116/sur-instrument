// The built page after one visit, with the network gone: it opens, plays, and the camera way still works.
//   npm run build && node tools/offline.mjs
import { createRequire } from 'node:module';
import { execSync, spawn } from 'node:child_process';
import { readdirSync, statSync, writeFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { readFileSync } from 'node:fs';

const require = createRequire(import.meta.url);
let chromium;
try { ({ chromium } = require('playwright')); } catch { ({ chromium } = require(`${execSync('npm root -g').toString().trim()}/playwright`)); }
const PORT = 4335, URL = `http://localhost:${PORT}/`;
const server = spawn(process.execPath, ['node_modules/vite/bin/vite.js', 'preview', '--port', String(PORT), '--strictPort'], { stdio: 'pipe' });
await new Promise((ok, no) => { server.stdout.on('data', (d) => d.toString().includes(String(PORT)) && ok()); server.on('exit', () => no(new Error('no preview server'))); });
const problems = [], out = {};
const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required', '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'] });
const context = await browser.newContext({ viewport: { width: 390, height: 844 }, permissions: ['camera'] });
const page = await context.newPage();
page.on('pageerror', (e) => problems.push(`script error: ${e.message}`));
await page.goto(URL);
await page.evaluate(() => navigator.serviceWorker.ready);
// The camera once while there is a network, which fetches the face model.
await page.getByRole('button', { name: 'शुरू कीजिए' }).click();
await page.getByText('ज़रा थम जाइए।').waitFor({ timeout: 30_000 });
await context.setOffline(true);
await page.reload();
await page.getByRole('button', { name: 'शुरू कीजिए' }).waitFor({ timeout: 10_000 });
await page.getByRole('button', { name: 'शुरू कीजिए' }).click();
const still = await page.getByText('ज़रा थम जाइए।').waitFor({ timeout: 30_000 }).then(() => true, () => false);
const model = await page.evaluate(async () => (await fetch('models/face_landmarker.task').then((r) => r.ok, () => false)));
if (!still || !model) problems.push(`offline: the camera way does not start (asked to rest ${still}, model ${model})`);
await page.getByRole('button', { name: 'बटन या छूकर बजाइए' }).click();
await page.keyboard.down('a'); await page.waitForTimeout(400); await page.keyboard.up('a');
await page.getByRole('button', { name: 'पूरा हुआ' }).click();
if (!(await page.getByRole('button', { name: 'फिर सुनिए' }).isVisible())) problems.push('offline: nothing was woven');
out.worksOffline = problems.length === 0;

// What a first visit fetches, and what the camera adds, as sent compressed.
const size = (f) => gzipSync(readFileSync(f)).length;
const walk = (d) => readdirSync(d).flatMap((n) => (statSync(`${d}/${n}`).isDirectory() ? walk(`${d}/${n}`) : [`${d}/${n}`]));
const files = walk('dist');
const big = files.filter((f) => /dist\/(mediapipe|models)\//.test(f)), small = files.filter((f) => !big.includes(f) && !f.endsWith('.woff'));
out.firstVisitKB = Math.round(small.reduce((n, f) => n + size(f), 0) / 1000);
out.cameraAddsMB = +(big.reduce((n, f) => n + statSync(f).size, 0) / 1e6).toFixed(1);
out.cameraAddsCompressedMB = +(big.reduce((n, f) => n + size(f), 0) / 1e6).toFixed(1);
await browser.close();
server.kill();
writeFileSync('results/offline.json', JSON.stringify({ ...out, problems }, null, 1) + '\n');
console.log({ ...out, problems });
process.exit(problems.length ? 1 : 0);
