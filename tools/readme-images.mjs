// Usage (site built, ffmpeg installed): node tools/readme-images.mjs. Makes the pictures of the README and the card of the repository in docs/images.
// Run it again when coyote time or the drawing of a topic changes. Set PORT to change its port.
import { chromium } from '@playwright/test';
import { execFileSync, spawn } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const STEP = 50; // ms between two pictures of the animation
const HOLD = 1.6; // seconds the last picture stays
const port = Number(process.env.PORT) || 4412, site = `http://127.0.0.1:${port}`, out = 'docs/images';

const up = () => fetch(site).then((r) => r.ok, () => false);
if (await up()) throw new Error(`port ${port} is already in use; stop the program that uses it, or set PORT`);
const server = spawn(process.execPath, ['node_modules/astro/bin/astro.mjs', 'preview', '--ignore-lock', '--host', '127.0.0.1', '--port', String(port)], { stdio: 'ignore' });
mkdirSync(out, { recursive: true });
mkdirSync('test-results', { recursive: true });
const frames = mkdtempSync('test-results/readme-');
let browser;
try {
  for (let i = 0; !(await up()); i++) {
    if (i > 100) throw new Error('the preview server did not start; run npm run build first');
    await new Promise((r) => setTimeout(r, 200));
  }
  browser = await chromium.launch();
  const paper = async (width, height) => {
    const page = await browser.newPage({ viewport: { width, height } });
    await page.goto(pathToFileURL(resolve('tools/share.html')).href); // it has the fonts and the letters of the drawings
    return page;
  };

  // The eight topics, and the card of the repository.
  const home = await browser.newPage();
  await home.goto(site);
  const entry = await home.evaluate(() => ({ kind: 'home', name: document.querySelector('.mark').textContent, text: 'A visual dictionary for vibe coding. Learn what things are called before you ask an AI to build them.', picture: [...document.querySelectorAll('.drawing')].map((drawing) => drawing.innerHTML).join('') }));
  const names = await home.locator('.grid h2').allTextContents();
  const card = await paper(1280, 640);
  await card.evaluate((entry) => show(entry), entry); // it checks that everything fits in its own, smaller card
  await card.addStyleTag({ content: 'body { width: 1280px; height: 640px; padding-inline: 84px; }' });
  await card.screenshot({ path: `${out}/social.png` });
  const grid = await paper(1280, 640);
  await grid.setContent((await grid.content()).replace(/<h1>[^]*$/, '<div class="eight"></div>'));
  await grid.addStyleTag({ content: `
    body { all: unset; display: block; } .eight { width: 1280px; background: #fff; border: solid #141414; border-width: 2px 0 0 2px; display: grid; grid-template-columns: repeat(4, 1fr); }
    .eight div { border: solid #141414; border-width: 0 2px 2px 0; padding: 14px 14px 18px; } .eight svg { display: block; width: 100%; } .eight b { display: block; font: 800 30px/1 Franklin; letter-spacing: -.01em; padding: 12px 6px 0; color: #141414; }` });
  await grid.evaluate(async ({ names, picture }) => {
    document.querySelector('.eight').innerHTML = picture.match(/<svg[^]*?<\/svg>/g).map((svg, i) => `<div>${svg}<b>${names[i]}</b></div>`).join('');
    await document.fonts.ready;
  }, { names, picture: entry.picture });
  await grid.locator('.eight').screenshot({ path: `${out}/topics.png` });

  // The animation: what a person says, the word for it, and the figure of its page, one picture at a time.
  const term = await browser.newPage({ viewport: { width: 560, height: 900 }, deviceScaleFactor: 2 }); // wide enough for the longer level, where he lands inside the picture
  await term.clock.install();
  await term.goto(`${site}/game-dev/coyote-time`);
  await term.waitForFunction(() => document.querySelector('canvas[style]'));
  const word = await term.evaluate(async () => {
    await document.fonts.ready;
    return { says: document.querySelector('.says li').textContent, name: document.querySelector('h1').textContent, def: document.querySelector('.def').innerHTML };
  });
  const scene = await paper(1280, 560);
  await scene.setContent((await scene.content()).replace(/<h1>[^]*$/, '<div class="words-of"><p>You say</p><em></em><p>The word</p><h2></h2><span></span></div><img>'));
  await scene.addStyleTag({ content: `
    body { all: unset; display: grid; grid-template-columns: 1fr 696px; gap: 40px; align-items: center; box-sizing: border-box; width: 1280px; height: 560px; padding: 0 28px 0 40px; border: 2px solid #141414; background: #fff; color: #141414; }
    p { font: 700 24px/1 Franklin; color: #5c5c5c; margin-bottom: 12px; } em { display: block; font: 38px/1.25 SourceSI; margin-bottom: 44px; } h2 { font: 800 76px/.95 Franklin; letter-spacing: -.025em; margin-bottom: 18px; } span { display: block; font: 30px/1.35 SourceS; text-wrap: balance; } img { width: 696px; border: 2px solid; }` });
  await scene.evaluate(({ says, name, def }) => { document.querySelector('em').textContent = says; document.querySelector('h2').textContent = name; document.querySelector('.words-of span').innerHTML = def; }, word);
  await term.clock.pauseAt(Date.now() + 60_000);
  await term.locator('#replay').click();
  let count = 0;
  for (let playing = true; playing; count++) {
    const now = await term.evaluate(() => ({ figure: document.querySelector('.stage canvas').toDataURL(), playing: 'playing' in document.querySelector('.stage').dataset }));
    playing = now.playing;
    await scene.evaluate(async (figure) => { const img = document.querySelector('img'); img.src = figure; await img.decode(); }, now.figure);
    await scene.screenshot({ path: `${frames}/${String(count).padStart(4, '0')}.png` });
    if (count > 400) throw new Error('the replay does not end');
    await term.clock.runFor(STEP);
  }
  execFileSync('ffmpeg', ['-y', '-v', 'error', '-framerate', String(1000 / STEP), '-i', `${frames}/%04d.png`, '-filter_complex', `tpad=stop_mode=clone:stop_duration=${HOLD},split[a][b];[a]palettegen=max_colors=64:stats_mode=full[p];[b][p]paletteuse=dither=none:diff_mode=rectangle`, `${out}/coyote-time.gif`]);
  console.log(`${count} pictures in the animation`);
} finally {
  await browser?.close();
  server.kill();
  rmSync(frames, { recursive: true, force: true });
}
