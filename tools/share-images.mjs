// Usage (dist built): npm run share. Makes the picture that a chat shows for each page: dist/share/ui/modal.png for /ui/modal. Set PORT to change its port.
import { chromium } from '@playwright/test';
import { spawn } from 'node:child_process';
import { existsSync, globSync, rmSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const FIGURE = 280; // width of a figure in a small card of a topic page. At two dots per pixel it is 560 px here, with large letters
const port = Number(process.env.PORT) || 4411, site = `http://127.0.0.1:${port}`;
const pages = globSync('dist/**/*.html').map((file) => file.replaceAll('\\', '/').slice('dist/'.length, -'.html'.length)).filter((page) => !/(^|\/)404$/.test(page));
const homes = ['index', 'pt-br'].filter((page) => pages.includes(page)); // one for each language
const picture = (page) => `dist/share/${page === 'index' ? 'home' : page}.png`;

const up = () => fetch(site).then((r) => r.ok, () => false);
if (await up()) throw new Error(`port ${port} is already in use; stop the program that uses it, or set PORT`);
const server = spawn(process.execPath, ['node_modules/astro/bin/astro.mjs', 'preview', '--ignore-lock', '--host', '127.0.0.1', '--port', String(port)], { stdio: 'ignore' });
let browser;
try {
  for (let i = 0; !(await up()); i++) {
    if (i > 100) throw new Error('the preview server did not start; run npm run build first');
    await new Promise((r) => setTimeout(r, 200));
  }
  browser = await chromium.launch();

  /** Does the work of one page. An error says which page it was. */
  const named = (page, work) => work().catch((error) => { throw new Error(`/${page}: ${error.message}`); });
  async function shoot(paper, page, card) {
    await paper.evaluate((card) => show(card), card);
    await paper.screenshot({ path: picture(page) });
  }
  async function openPaper() {
    const paper = await browser.newPage({ viewport: { width: 1200, height: 630 } });
    await paper.goto(pathToFileURL(resolve('tools/share.html')).href);
    return paper;
  }

  rmSync('dist/share', { recursive: true, force: true }); // so that an old picture never hides a missing one
  // The entry page has everything about the topics.
  const home = await browser.newPage(), paper = await openPaper();
  const terms = new Set(pages);
  for (const start of homes) {
    await home.goto(start === 'index' ? site : `${site}/${start}`);
    const { entry, topics } = await home.evaluate(() => {
      const all = [...document.querySelectorAll('.grid > li')].map((li) => ({
        foreign: !!li.querySelector('h2 a').hreflang, // its page is the English one, which has its own picture
        page: li.querySelector('h2 a').getAttribute('href').slice(1),
        card: {
          kind: 'topic',
          name: li.querySelector('h2').textContent,
          text: `<i>${li.querySelector('.line').innerHTML}</i>${[...li.querySelectorAll('.terms li')].map((name) => `<b>${name.textContent}</b>`).join('')}`,
          picture: li.querySelector('.drawing').innerHTML,
        },
      }));
      return { topics: all.filter((topic) => !topic.foreign), entry: { kind: 'home', name: document.querySelector('.mark').textContent, text: document.querySelector('.lead').innerHTML, picture: all.map(({ card }) => card.picture).join('') } };
    });
    for (const { page, card } of [{ page: start, card: entry }, ...topics]) {
      terms.delete(page);
      await named(page, () => shoot(paper, page, card));
    }
  }

  // The term pages, three at a time. On a page as narrow as a phone, the figure is as wide as the page without its margins and its border.
  const waiting = [...terms];
  await Promise.all([1, 2, 3].map(async () => {
    const view = await browser.newPage({ viewport: { width: FIGURE + 42, height: 800 }, deviceScaleFactor: 2, reducedMotion: 'reduce' }), paper = await openPaper();
    for (let page; (page = waiting.shift()); ) {
      await named(page, async () => {
        await view.goto(`${site}/${page}`);
        await view.waitForFunction(() => document.querySelector('canvas[style]') || !document.querySelector('canvas')); // a figure sets the height of its canvas when it draws
        const card = await view.evaluate(async () => {
          await document.fonts.ready;
          const $ = (part) => document.querySelector(part), canvas = $('canvas');
          const [without, added] = [...document.querySelectorAll('.code span')].map((code) => code.innerHTML);
          const [withoutName, addedName] = [...document.querySelectorAll('.code b')].map((name) => name.innerHTML);
          return {
            kind: canvas ? 'term' : added ? 'code' : 'words',
            name: $('h1').textContent,
            text: $('.def').innerHTML,
            picture: canvas ? `<img src="${canvas.toDataURL()}">` : !added ? `<b>${$('.rest h2').innerHTML}</b>${$('.says').innerHTML}` : `<div><b>${withoutName}</b>${without}</div><div><b>${addedName}</b>${added}</div>`,
            width: canvas?.width,
          };
        });
        if (card.kind === 'term' && card.width !== FIGURE * 2) throw new Error(`the figure is ${card.width} px wide, not ${FIGURE * 2}`);
        await shoot(paper, page, card);
      });
    }
  }));
  const missing = pages.filter((page) => !existsSync(picture(page)));
  if (missing.length) throw new Error(`no picture for ${missing.join(', ')}`);
  console.log(`${pages.length} pictures in dist/share`);
} finally {
  await browser?.close();
  server.kill();
}
