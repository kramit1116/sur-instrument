// Pictures, and the sound rendered to a file and measured. NODE_PATH=$(npm root -g) node prototype/look.cjs
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const type = { '.js': 'text/javascript', '.html': 'text/html' };
const s = http.createServer((q, r) => { const f = path.join(__dirname, q.url.split('?')[0].replace(/^\/$/, '/index.html')); if (!fs.existsSync(f)) { r.statusCode = 404; return r.end(); } r.setHeader('content-type', type[path.extname(f)] ?? 'text/plain'); r.end(fs.readFileSync(f)); });
s.listen(4810, async () => {
  const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] }), U = 'http://localhost:4810/', out = process.argv[2] ?? '.';
  await Promise.all([[390, 844], [1440, 900]].map(async ([w, h]) => { const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 2 }); p.on('pageerror', (e) => console.log('ERR', e.message)); await p.goto(U + '?play=1'); for (const t of [4, 26]) { await p.waitForTimeout(t * 1000 - (t > 4 ? 4000 : 0)); await p.screenshot({ path: `${out}/${w}-${t}.png` }); } console.log(w, (await p.evaluate(() => state().history)).join(' ')); }));
  const p = await b.newPage(); await p.goto(U + 'raga.js');
  const r = await p.evaluate(async () => {
    const { instrument } = await import('/sound.js'), { Player } = await import('/play.js'), rate = 44100, T = 40, ctx = new OfflineAudioContext(2, rate * T, rate), i = instrument(ctx); let a = 5, t = 0, k = 0; const rnd = () => (a = (a * 16807) % 2147483647) / 2147483647;
    while (t < T) { i.pluck(k, t); t += k % 4 === 3 ? 1.6 : 1.15; k++; }
    const ev = []; let end = -9; const pl = new Player('yaman', rnd, (e) => { if (e.end) { i.level(0, e.t); end = e.t; } else { i.note(e.ratio, e.how, e.t, e.how === 'glide' || e.t - end < 0.3); i.level(0.75, e.t); ev.push(e); } });
    let on = false, next = 5; for (let f = 0; f < T * 60; f++) { const t = f / 60; let g = { open: on }; if (t >= next) { on = !on; g = { open: on, began: on, ended: !on }; next = t + (on ? (rnd() < 0.4 ? 2.2 : 0.55) : 0.3 + 0.4 * rnd()); } pl.feed(t, g); }
    const buf = await ctx.startRendering(), L = buf.getChannelData(0), R = buf.getChannelData(1);
    const rms = (x, y) => { let s = 0; for (let n = x * rate | 0; n < y * rate; n++) s += L[n] ** 2; return 20 * Math.log10(Math.sqrt(s / ((y - x) * rate))); };
    // Pitch of each note that stands long enough: strongest frequency within 60 cents of where it should be, against the tuning.
    const cents = []; ev.forEach((e, n) => { const stop = ev[n + 1]?.t ?? T; if (stop - e.t < 0.5) return; const A = e.t + 0.22, f0 = 207.65 * e.ratio; let best = [0, 0]; for (let c = -60; c <= 60; c += 3) { const w = 2 * Math.PI * f0 * 2 ** (c / 1200) / rate; let x = 0, y = 0; const N = 0.25 * rate; for (let m = 0; m < N; m++) { const h = 0.5 - 0.5 * Math.cos(6.283 * m / N), v = L[(A * rate | 0) + m] * h; x += v * Math.cos(w * m); y += v * Math.sin(w * m); } if (x * x + y * y > best[0]) best = [x * x + y * y, c]; } cents.push([e.note, best[1]]); });
    let peak = 0; for (const v of L) peak = Math.max(peak, Math.abs(v));
    const pcm = new Int16Array(L.length * 2); L.forEach((v, n) => { pcm[2 * n] = v * 32000; pcm[2 * n + 1] = R[n] * 32000; }); let bin = ''; const u = new Uint8Array(pcm.buffer); for (let n = 0; n < u.length; n += 32768) bin += String.fromCharCode(...u.subarray(n, n + 32768));
    return { peak, droneAloneDb: rms(1, 5), withVoiceDb: rms(8, 38), cents, pcm: btoa(bin) };
  });
  fs.writeFileSync(`${out}/line.raw`, Buffer.from(r.pcm, 'base64')); delete r.pcm; r.cents = r.cents.map((c) => c.join(' ')).join(', '); console.log(r); fs.writeFileSync(path.join(__dirname, '../results/prototype-sound.json'), JSON.stringify(r, null, 1) + '\n');
  // A key pressed: how soon the page has asked for the note, and what the browser says it adds.
  const q = await b.newPage(); await q.goto(U); await q.keyboard.down('a'); await q.waitForTimeout(600); console.log(await q.evaluate(() => state()));
  await b.close(); s.close();
});
