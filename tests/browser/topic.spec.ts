import { expect, test, type Locator, type Page } from '@playwright/test';
import { lowerWords, plain } from '../../src/lib/text';
import { topicWords } from '../../src/lib/topic';
import { chosenTopics, terms, topics } from '../unit/content';
import { picture } from './figure';

const errors = new WeakMap<Page, string[]>();
test.beforeEach(({ page }) => {
  const list: string[] = [];
  errors.set(page, list);
  page.on('pageerror', (e) => list.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') list.push(m.text()); });
});
test.afterEach(({ page }) => expect(errors.get(page)).toEqual([]));

test('a card whose figure does not load stays without a picture, and the others are drawn', async ({ page }) => {
  const [bad, good] = topicWords(terms, topics.find(({ id }) => id === 'game-dev')!).sections[0]!.terms.map(({ data }) => data.demo!);
  await page.route(new RegExp(`/_astro/${bad}\\.[^/]+\\.js$`), (route) => route.abort());
  const failures: string[] = [];
  page.on('pageerror', (e) => failures.push(e.message));
  await page.goto('/game-dev', { waitUntil: 'networkidle' });
  await expect(page.locator(`[data-demo="${good}"] canvas`)).toHaveAttribute('style', /height/);
  expect(await page.locator(`[data-demo="${bad}"] canvas`).getAttribute('style')).toBeNull();
  await page.evaluate(() => dispatchEvent(new Event('beforeprint')));
  expect(failures).toEqual([]);
  errors.set(page, []); // the browser writes the failed download in the console
});

/** Presses a point of the screen, whatever is on top there. `x` and `y` go from 0 to 1 inside the element. */
async function pressAt(page: Page, target: Locator, project: string, x = 0.5, y = 0.5) {
  await target.scrollIntoViewIfNeeded();
  const box = (await target.boundingBox())!;
  const point = [box.x + box.width * x, box.y + box.height * y] as const;
  await (project === 'phone' ? page.touchscreen.tap(...point) : page.mouse.click(...point));
}
const focused = (page: Page) => page.evaluate(() => document.activeElement?.getAttribute('href') ?? document.activeElement?.id);

/** The names that a cell of the entry page links to. */
const firstOf = (topic: (typeof topics)[number]) => topic.first.flatMap((name) => terms.find((t) => t.id.startsWith(`${topic.id}/`) && plain(t.data.name) === plain(name)) ?? []);

/** A figure is drawn only when it gets near the screen, so this visits all of them. */
async function drawAll(page: Page) {
  for (const canvas of await page.locator('.picture canvas').all()) {
    await canvas.scrollIntoViewIfNeeded();
    await expect(canvas).toHaveAttribute('style', /height/);
  }
}
const isDrawn = (canvas: Locator) => canvas.evaluate((el: HTMLCanvasElement) => !!el.style.height);

/** Search results lie over cells that are links. A press on the last result must open it, not the cell below. */
async function searchOver(page: Page, cells: Locator, project: string) {
  await page.locator('#q').fill(terms.slice(0, 4).map((t) => t.data.name).join(' '));
  const last = page.locator('#results a').last();
  const [box, area, href] = [(await last.boundingBox())!, (await cells.boundingBox())!, await last.getAttribute('href')];
  expect(box.y + box.height / 2, 'the last result is over the cells').toBeGreaterThan(area.y);
  await pressAt(page, last, project);
  await expect(page).toHaveURL(href!);
}

/** The mouse on the picture of a cell and the keyboard on its link must both change what the cell looks like. */
async function showsHoverAndFocus(page: Page, cell: Locator, project: string) {
  await page.evaluate(() => document.fonts.ready);
  const link = cell.locator('.cover');
  await cell.scrollIntoViewIfNeeded();
  const box = (await cell.boundingBox())!, name = (await link.boundingBox())!;
  const shot = (clip: typeof box) => page.screenshot({ clip });
  const under = { x: name.x, y: name.y, width: name.width, height: name.height + 4 };
  const nameAtRest = await shot(under);
  if (project === 'computer') { // a phone has no mouse
    await page.mouse.move(box.x + box.width / 2, box.y + 40);
    expect(nameAtRest.equals(await shot(under)), 'hover is not visible').toBe(false);
    await page.mouse.move(0, 0);
    expect(nameAtRest.equals(await shot(under)), 'hover stays').toBe(true);
  }
  await page.locator('#q').focus();
  for (let i = 0; i < 20 && !(await link.evaluate((el) => el === document.activeElement)); i++) await page.keyboard.press('Tab');
  await expect(link).toBeFocused();
  const { x, y } = (await cell.boundingBox())!; // measured again, because Tab can scroll the page
  const corner = { x, y, width: 12, height: 12 };
  const cornerWithFocus = await shot(corner);
  await link.blur();
  expect(cornerWithFocus.equals(await shot(corner)), 'focus is not visible around the cell').toBe(false);
}

/** In each row of cards the names and the borders above them line up. Text is whole, and a figure sits in the middle in its own shape. */
async function expectAligned(page: Page) {
  await page.evaluate(() => document.fonts.ready);
  await drawAll(page);
  const all = await page.locator('.cards > li').evaluateAll((cards) => cards.map((card) => {
    const box = (selector: string) => card.querySelector(selector)?.getBoundingClientRect();
    const picture = box('.picture')!, canvas = box('canvas'), text = card.querySelector('.code, .says');
      const area = text?.getBoundingClientRect();
    const parts = [...(text?.children ?? [])].map((el) => el.getBoundingClientRect());
    return {
      row: card.getBoundingClientRect().top,
      name: box('h3')!.top,
      border: picture.bottom,
      figure: canvas && { ratio: canvas.width / canvas.height, wide: canvas.width >= 430, off: canvas.top - picture.top - (picture.bottom - 1 - canvas.bottom) },
      cut: !!area && (area.bottom > picture.bottom || text!.scrollWidth > text!.clientWidth || parts.some((p) => p.top < area.top || p.bottom > area.bottom)),
    };
  }));
  for (const card of all) {
    const first = all.find((other) => Math.abs(other.row - card.row) < 1)!;
    expect(Math.abs(card.name - first.name), 'names of a row').toBeLessThanOrEqual(1);
    expect(Math.abs(card.border - first.border), 'borders under the pictures of a row').toBeLessThanOrEqual(1);
    expect(card.cut, 'text of a picture is cut').toBe(false);
    if (!card.figure) continue;
    expect(card.figure.ratio).toBeCloseTo(card.figure.wide ? 640 / 400 : 460 / 340, 1);
    expect(Math.abs(card.figure.off), 'figure in the middle of its area').toBeLessThanOrEqual(2);
  }
}

test.describe('entry page', () => {
  test('search results open over the cells', async ({ page }, info) => {
    await page.goto('/');
    await searchOver(page, page.locator('.grid'), info.project.name);
  });

  test('hover and focus of a cell are visible', async ({ page }, info) => {
    await page.goto('/');
    await showsHoverAndFocus(page, page.locator('.grid > li').first(), info.project.name);
  });

  test('a press on an empty part of a cell opens its topic', async ({ page }, info) => {
    for (const [i, topic] of topics.entries()) {
      await page.goto('/');
      const cell = page.locator('.grid > li').nth(i);
      if (i % 2) await pressAt(page, cell.locator('.drawing'), info.project.name);
      else await pressAt(page, cell, info.project.name, 0.98, 0.99);
      await expect(page).toHaveURL(`/${topic.id}`);
      await expect(page.locator('h1')).toHaveText(topic.name);
    }
  });

  test('a press on a term inside a cell opens the term', async ({ page }, info) => {
    for (const { id } of topics.flatMap(firstOf)) {
      await page.goto('/');
      await pressAt(page, page.locator(`.terms a[href="/${id}"]`), info.project.name);
      await expect(page).toHaveURL(`/${id}`);
    }
  });

  test('Tab reaches each topic, then its terms and the link to all of them', async ({ page }) => {
    await page.goto('/');
    await page.locator('.top nav a').focus();
    for (const topic of topics) {
      for (const id of [topic.id, ...firstOf(topic).map((t) => t.id), topic.id]) {
        await page.keyboard.press('Tab');
        expect(await focused(page)).toBe(`/${id}`);
      }
    }
  });
});

for (const topic of chosenTopics) {
  const { sections, missing } = topicWords(terms, topic);
  const cards = sections.flatMap((s) => s.terms);

  test.describe(`topic ${topic.id}`, () => {
    test('lists its terms, marks itself and fits the screen', async ({ page }) => {
      await page.goto(`/${topic.id}`);
      await page.evaluate(() => document.fonts.ready);
      await expect(page.locator('h1')).toHaveText(topic.name);
      await expect(page.locator('.line')).toHaveText(topic.line);
      await expect(page.locator('.topic h2')).toHaveText([...sections.map((s) => s.name), ...(missing.length ? ['Not written yet'] : [])]);
      await expect(page.locator('.cards')).toHaveCount(sections.length);
      for (const [i, s] of sections.entries()) await expect(page.locator('.cards').nth(i).locator('h3')).toHaveText(s.terms.map((t) => t.data.name));
      await expect(page.locator('.cards h3')).toHaveText(cards.map((t) => t.data.name));
      await expect(page.locator('.cards p')).toHaveText(cards.map((t) => t.data.definition));
      await expect(page.locator('.missing')).toHaveCount(missing.length ? 1 : 0);
      await expect(page.locator('.missing li')).toHaveText(missing);
      await expect(page.locator('.index a')).toHaveText(topics.map((t) => t.name));
      await expect(page.locator('.index [aria-current=page]')).toHaveText([topic.name]);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
    });

    if (!cards.length) return;

    test('a link jumps to each section', async ({ page }) => {
      test.skip(sections.length < 2, 'one section needs no links');
      await page.setViewportSize({ width: 390, height: 200 }); // so every heading can reach the top
      await page.goto(`/${topic.id}`);
      const links = page.locator('.jump a');
      await expect(links).toHaveText(sections.map((s) => s.name));
      for (const [i, { name }] of sections.entries()) {
        await links.nth(i).click();
        await expect.poll(async () => Math.abs((await page.locator('.topic h2').nth(i).boundingBox())!.y), `${name} is not at the top`).toBeLessThan(2);
      }
    });

    test('a figure is drawn when it gets near the screen, nothing moves for it, and printing draws them all', async ({ page }) => {
      const canvases = page.locator('.picture canvas');
      await page.setViewportSize({ width: 390, height: 200 });
      await page.goto(`/${topic.id}`, { waitUntil: 'networkidle' });
      const count = await canvases.count();
      test.skip(count < 2, 'needs a card far below');
      const last = canvases.last(), height = () => page.evaluate(() => document.documentElement.scrollHeight);
      expect(await isDrawn(last), 'far below').toBe(false);
      const before = await height();
      await last.scrollIntoViewIfNeeded();
      await expect(last).toHaveAttribute('style', /height/);
      await page.evaluate(() => scrollTo(0, 0));
      expect(await isDrawn(last), 'stays drawn').toBe(true);
      expect(await height(), 'the page keeps its height').toBe(before);

      await page.goto(`/${topic.id}`, { waitUntil: 'networkidle' });
      expect(await isDrawn(last)).toBe(false);
      // Read in the same task, because the browser prints right after this event.
      expect(await page.evaluate(() => {
        dispatchEvent(new Event('beforeprint'));
        return [...document.querySelectorAll<HTMLElement>('.picture canvas')].filter((c) => c.style.height).length;
      })).toBe(count);
    });

    test('every picture is drawn, and nothing moves, plays or takes the focus', async ({ page }) => {
      await page.addInitScript(() => {
        const w = window as any;
        w.frames = w.sounds = 0;
        const frame = requestAnimationFrame;
        w.requestAnimationFrame = (f: FrameRequestCallback) => { w.frames++; return frame(f); };
        const Sound = AudioContext;
        w.AudioContext = class extends Sound { constructor() { super(); w.sounds++; } };
      });
      await page.goto(`/${topic.id}`);
      await page.evaluate(() => document.fonts.ready);
      const canvases = page.locator('.picture canvas');
      await expect(canvases).toHaveCount(cards.filter((t) => t.data.demo).length);
      await drawAll(page);
      const drawn = () => canvases.evaluateAll((all) => all.map((el) => {
        const canvas = el as HTMLCanvasElement;
        const { data } = canvas.getContext('2d')!.getImageData(0, 0, canvas.width, canvas.height);
        return data.filter((v, i) => i % 4 === 3 && v > 200).length;
      }));
      await expect.poll(async () => (await drawn()).every((dots) => dots > 500), 'a picture is blank').toBe(true);
      const pictures = () => canvases.evaluateAll((all) => all.map((el) => (el as HTMLCanvasElement).toDataURL()).join());
      const before = await pictures();
      await page.locator('#q').focus();
      const stops = await page.locator('a').count();
      for (let i = 0; i < stops; i++) {
        await page.keyboard.press('Tab');
        expect(await page.evaluate(() => !!document.activeElement?.closest('.picture'))).toBe(false);
      }
      await page.waitForTimeout(400);
      expect((await pictures()) === before, 'a picture changed').toBe(true);
      expect(await page.evaluate(() => [(window as any).frames, (window as any).sounds, document.getAnimations().length])).toEqual([0, 0, 0]);
      await expect(page.locator('[data-playing]')).toHaveCount(0);

      for (const [i, { data: t }] of cards.entries()) {
        const hidden = await page.locator('.cards > li').nth(i).locator('.picture').getAttribute('aria-hidden');
        expect(hidden, 'only a figure is hidden from screen readers').toBe(t.demo ? 'true' : null);
      }
    });

    test('the cards of a row line up, and each picture keeps its shape', async ({ page }, info) => {
      await page.goto(`/${topic.id}`);
      await page.evaluate(() => document.fonts.ready);
      const columns = await page.locator('.cards').first().evaluate((el) => getComputedStyle(el).gridTemplateColumns.split(' ').length);
      expect(columns).toBe(info.project.name === 'computer' ? 3 : 1);
      await expectAligned(page);
      for (const [i, { data: t }] of cards.entries()) {
        const card = page.locator('.cards > li').nth(i);
        if (t.code) await expect(card.locator('.code span')).toHaveText([t.code.without, t.code.with], { useInnerText: true });
        else if (!t.demo) await expect(card.locator('.says li')).toHaveText(t.says.map((s) => `“${s}”`));
      }
      await page.setViewportSize({ width: 500, height: 800 }); // one wide card: the figures draw their other shape
      await page.goto(`/${topic.id}`);
      await expectAligned(page);
    });

    test('each definition follows its own name, beside a name of two lines', async ({ page }) => {
      await page.goto(`/${topic.id}`);
      await page.evaluate(() => document.fonts.ready);
      const gaps = await page.locator('.cards > li').evaluateAll((all) => {
        all[0]!.querySelector('h3 a')!.textContent = 'A made-up name that always takes two lines';
        return all.map((card) => card.querySelector('p')!.getBoundingClientRect().top - card.querySelector('h3 a')!.getBoundingClientRect().bottom);
      });
      for (const gap of gaps) expect(Math.abs(gap)).toBeLessThan(12);
      await expectAligned(page);
    });

    test('each still is the one of the term page', async ({ page }, info) => {
      test.skip(info.project.name === 'computer', 'both pages draw at the same width only on a phone');
      await page.emulateMedia({ reducedMotion: 'reduce' });
      test.setTimeout(15_000 + cards.length * 1000);
      await page.goto(`/${topic.id}`);
      await page.evaluate(() => document.fonts.ready);
      await drawAll(page);
      const stills = await page.locator('.picture canvas').evaluateAll((all) => all.map((el) => (el as HTMLCanvasElement).toDataURL()));
      for (const [i, { id }] of cards.filter((t) => t.data.demo).entries()) {
        await page.goto(`/${id}`);
        await expect(page.locator('#status')).not.toBeEmpty();
        await page.evaluate(() => document.fonts.ready);
        await expect.poll(async () => (await picture(page)) === stills[i], `${id} is not at its default`).toBe(true);
      }
    });

    test('a long name wraps on a narrow phone', async ({ page }) => {
      await page.setViewportSize({ width: 320, height: 800 });
      await page.goto(`/${topic.id}`);
      await page.locator('.cards h3 a').first().evaluate((el) => { el.textContent = 'Abcdefghijklmnopqrstuvwxyz'; });
      const name = page.locator('.cards h3').first();
      expect(await name.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
    });

    test('search results open over the page, and hover and focus of a card are visible', async ({ page }, info) => {
      await page.goto(`/${topic.id}`);
      await showsHoverAndFocus(page, page.locator('.cards > li').first(), info.project.name);
      // On a computer the results end above the cards, over the links to the sections.
      await searchOver(page, page.locator(info.project.name === 'phone' ? '.cards' : '.topic').first(), info.project.name);
    });

    for (const [i, { id }] of cards.entries()) {
      test(`a press on the picture of a card opens the term, which links back: ${id}`, async ({ page }, info) => {
        await page.goto(`/${topic.id}`);
        await pressAt(page, page.locator('.cards > li').nth(i), info.project.name, 0.5, 0.3);
        await expect(page).toHaveURL(`/${id}`);
        const back = page.locator('.index a').first();
        await expect(back).toHaveText(topic.name);
        await pressAt(page, back, info.project.name, 0.1);
        await expect(page).toHaveURL(`/${topic.id}`);
      });
    }

    test('reads without JavaScript', async ({ browser, baseURL }) => {
      const context = await browser.newContext({ javaScriptEnabled: false, baseURL });
      const page = await context.newPage();
      await page.goto(`/${topic.id}`);
      await expect(page.locator('.needs-js:visible')).toHaveCount(0);
      await expect(page.locator('.picture:visible')).toHaveCount(cards.filter((t) => !t.data.demo).length);
      for (const card of await page.locator('.cards > li').all()) {
        const [name, text] = [(await card.locator('h3 a').boundingBox())!, (await card.locator('p').boundingBox())!];
        const gap = text.y - (name.y + name.height); // from the link: the heading itself stretches over its row
        expect(Math.abs(gap) < 12, `${gap} px between a name and its definition`).toBe(true);
      }
      await page.locator('.cards a').first().click();
      await expect(page.locator('h1')).toHaveText(lowerWords(cards[0]!.data.name));
      await context.close();
    });
  });
}
