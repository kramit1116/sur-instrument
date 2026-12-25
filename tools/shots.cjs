// Pictures of every screen, played by key, for looking at. node tools/shots.cjs <url> <dir>
const { chromium } = require('playwright');
const [url, dir] = process.argv.slice(2);
(async () => {
  const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  for (const [name, w, h, lang] of [['phone', 390, 844, 'hi'], ['desk', 1440, 900, 'hi'], ['tab', 820, 1100, 'en']]) {
    const c = await b.newContext({ viewport: { width: w, height: h }, hasTouch: name === 'phone', deviceScaleFactor: 2 });
    await c.addInitScript((l) => localStorage.setItem('tana:lang', l), lang);
    const p = await c.newPage();
    p.on('pageerror', (e) => console.log('ERROR', e.message));
    p.on('console', (m) => m.type() === 'error' && console.log('console', m.text()));
    await p.goto(url);
    await p.evaluate(() => document.fonts.ready);
    await p.waitForTimeout(400);
    await p.screenshot({ path: `${dir}/${name}-1-first.png` });
    await p.getByRole('button', { name: /^(बिना कैमरे के|Without the camera)$/ }).click();
    await p.waitForTimeout(600);
    await p.screenshot({ path: `${dir}/${name}-2-play-empty.png` });
    let s = 5;
    for (let i = 0; i < 16; i++) {
      s = (s * 16807) % 2147483647;
      const long = s % 3 === 0;
      await p.keyboard.down('a');
      await p.waitForTimeout(long ? 1900 : 350 + (s % 400));
      if (i === 15) await p.screenshot({ path: `${dir}/${name}-3-playing.png` });
      await p.keyboard.up('a');
      await p.waitForTimeout(150 + (s % 300));
    }
    await p.getByRole('button', { name: /^(और|More)$/ }).click();
    await p.screenshot({ path: `${dir}/${name}-4-more.png` });
    await p.getByRole('button', { name: /^(राग|Raga)/ }).click();
    await p.waitForTimeout(200);
    await p.screenshot({ path: `${dir}/${name}-4-raga.png` });
    await p.getByRole('button', { name: /^(वापस|Back)$/ }).click();
    await p.getByRole('button', { name: /^(पूरा हुआ|Finished)$/ }).click();
    await p.waitForTimeout(500);
    await p.screenshot({ path: `${dir}/${name}-5-finished.png` });
    await c.close();
  }
  await b.close();
})();
