import { expect, test, type Page, type Route } from '@playwright/test';
import type { DemoModule } from '../../src/demos/lib/types';
import { pageValue, promptText } from '../../src/lib/prompt';
import { joinUnits, lowerWords, wordWidth } from '../../src/lib/text';
import { unitNote, unitNotes } from '../../src/lib/units';
import { seeAlso, topicWords } from '../../src/lib/topic';
import { chosenTerms, chosenTopics, terms, topics } from '../unit/content';
import { picture, setRange, yellowFrames } from './figure';

const errors = new WeakMap<Page, string[]>();
test.beforeEach(({ page }) => {
  const list: string[] = [];
  errors.set(page, list);
  page.on('pageerror', (e) => list.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') list.push(m.text()); });
});
test.afterEach(({ page }) => expect(errors.get(page)).toEqual([]));

const press = (page: Page, selector: string, project: string) => (project === 'phone' ? page.locator(selector).tap() : page.locator(selector).click());
const copied = async (page: Page) => {
  await page.locator('#copy').click();
  await expect(page.locator('#copy')).toHaveText('Copied');
  return page.evaluate(() => navigator.clipboard.readText());
};

/** Holds or breaks the file of one figure. Its name starts with the name of the figure. */
const figureFile = (page: Page, demo: string, answer: (route: Route) => Promise<void>) => page.route(new RegExp(`/_astro/${demo}\\.[^/]+\\.js$`), answer);

test('when the figure does not load, the page says so, and the slider, its number and the prompt still work', async ({ page }) => {
  const { data: t } = terms.find(({ id }) => id === 'game-dev/hit-stop')!;
  await figureFile(page, 'hit-stop', (route) => route.abort());
  await page.goto('/game-dev/hit-stop');
  for (const line of ['#status', '#status-live']) await expect(page.locator(line)).toHaveText('The picture did not load. Reload the page to try again.');
  for (const part of ['.stage', '#on', '#replay']) await expect(page.locator(part)).toBeHidden();
  await expect(page.locator('.ctl')).toContainText(t.control!.label); // the slider keeps its name
  expect((await page.locator('#value').boundingBox())!.width, 'and its length').toBeGreaterThan(200);
  expect(await copied(page)).toBe(promptText(t.prompt, t.control));
  await setRange(page, 120);
  await expect(page.locator('.n')).toHaveText('120 ms');
  await expect(page.locator('#value')).toHaveAttribute('aria-valuetext', '120 ms');
  expect(await copied(page)).toBe(promptText(t.prompt, t.control, 120));
  expect(errors.get(page)!.length, 'the cause is in the console').toBeGreaterThan(0);
  errors.set(page, []);
});

test('when the figure does not load, the slider is called what it changes, not the term', async ({ page }) => {
  const { control } = terms.find(({ id }) => id === 'game-dev/raycast')!.data;
  await figureFile(page, 'raycast', (route) => route.abort());
  await page.goto('/game-dev/raycast');
  await expect(page.locator('#on')).toBeHidden();
  await expect(page.locator('.ctl')).toHaveText(`${control!.label}${pageValue(control!.default, control!)}`);
  errors.set(page, []);
});

test('without a slider, a figure that does not load leaves no empty controls', async ({ page }) => {
  await figureFile(page, 'match-cut', (route) => route.abort());
  await page.goto('/video-editing/match-cut');
  await expect(page.locator('#status')).toHaveText('The picture did not load. Reload the page to try again.');
  for (const part of ['.stage', '.ctl', '#replay']) await expect(page.locator(part)).toBeHidden();
  errors.set(page, []);
});

test('a figure that comes late starts with what the person chose while waiting', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const open = async () => { await page.goto('/game-dev/hit-stop', { waitUntil: 'commit' }); await expect(page.locator('#value')).toHaveAttribute('aria-valuetext'); };
  const { data: t } = terms.find(({ id }) => id === 'game-dev/hit-stop')!;
  let send = () => {};
  await open();
  await page.evaluate(() => document.fonts.ready);
  await setRange(page, 150);
  const chosen = await picture(page);
  await page.locator('#on').click();
  const off = await picture(page);

  const late = new Promise<void>((done) => { send = done; });
  await figureFile(page, 'hit-stop', async (route) => { await late; await route.continue(); });
  await open();
  await setRange(page, 150);
  await expect(page.locator('.n')).toHaveText('150 ms');
  expect(await copied(page)).toBe(promptText(t.prompt, t.control, 150));
  await page.locator('#on').click();
  await expect(page.locator('#on')).toHaveAttribute('aria-checked', 'false');
  await expect(page.locator('#status')).toBeEmpty();
  send();
  await expect(page.locator('#status')).not.toBeEmpty();
  await page.evaluate(() => document.fonts.ready);
  await expect.poll(async () => (await picture(page)) === off, 'the effect is still off').toBe(true);
  await page.locator('#on').click();
  await expect(page.locator('#value')).toHaveValue('150');
  await expect.poll(async () => (await picture(page)) === chosen, 'the figure has the chosen value').toBe(true);
  await expect(page.locator('#status')).toContainText('150 ms');
});

test('a reload starts again at the default', async ({ page }) => {
  await page.goto('/game-dev/hit-stop');
  await setRange(page, 150);
  await page.reload();
  await expect(page.locator('#status')).toContainText('80 ms');
  await expect(page.locator('#value')).toHaveValue('80');
  await expect(page.locator('.n')).toHaveText('80 ms');
});

test('screen readers hear that the prompt was copied, or that it was not', async ({ page }) => {
  await page.goto('/game-dev/hit-stop');
  const live = page.locator('#copy-live');
  await expect(live).toHaveAttribute('role', 'status');
  await expect(live).toBeEmpty();
  await copied(page);
  await expect(live).toHaveText('Copied');
  await expect(live, 'so the next copy is read again').toBeEmpty();
  await page.evaluate(() => { Object.defineProperty(navigator, 'clipboard', { value: undefined }); document.execCommand = () => false; });
  await page.locator('#copy').click();
  await expect(live).toHaveText('Select the text to copy');
});

test('in forced colors the switch has an outline and a knob', async ({ page }) => {
  await page.emulateMedia({ forcedColors: 'active', colorScheme: 'light' });
  await page.goto('/game-dev/hit-stop');
  const borders = () => page.locator('#on i').evaluate((el) => [getComputedStyle(el).borderTopWidth, getComputedStyle(el, '::after').borderTopWidth]);
  expect(await borders()).toEqual(['1px', '1px']);
  await page.emulateMedia({ forcedColors: 'none' });
  expect(await borders()).toEqual(['0px', '0px']);
});

if (chosenTerms[0]) {
  const { id, data } = chosenTerms[0];
  test('no title breaks inside a word, and only a title that needs it is smaller', async ({ page }) => {
    await page.goto(`/${id}`);
    await page.evaluate(() => document.fonts.ready);
    const h1 = page.locator('h1');
    expect(await h1.evaluate((h) => h.style.getPropertyValue('--word'))).toBe(`${wordWidth(lowerWords(data.name))}`);
    for (const width of [320, 390, 700, 901, 1024, 1280, 1920]) {
      await page.setViewportSize({ width, height: 844 });
      const show = (name: string) => h1.evaluate((h: HTMLElement, [name, word]) => {
        h.textContent = name!;
        h.style.setProperty('--word', word!);
        return { lines: Math.round(h.offsetHeight / parseFloat(getComputedStyle(h).lineHeight)), size: parseFloat(getComputedStyle(h).fontSize) };
      }, [name, `${wordWidth(name)}`]);
      for (const name of ['glassmorphism', 'normalization', 'authorization', 'breadcrumbs', 'compression']) expect((await show(name)).lines, `${name} at ${width}`).toBe(1);
      expect((await show('coyote time')).size, `short words at ${width}`).toBeCloseTo(Math.min(60, Math.max(40, width * 0.045)), 1);
    }
  });
}

const oneControl = chosenTerms.find((t) => t.data.control);
if (oneControl) {
  test('at 320 px, a long name in the switch keeps clear of the value', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 844 });
    await page.goto(`/${oneControl.id}`);
    await expect(page.locator('#status')).not.toBeEmpty();
    await page.evaluate(() => document.fonts.ready);
    for (const name of ['Dash', 'Variable jump height', 'Invincibility frames']) {
      const { right, bottom, value, track } = await page.evaluate((name) => {
        const label = document.querySelector('#on')!.lastChild!, n = document.querySelector<HTMLElement>('.n')!, text = document.createRange();
        label.textContent = name;
        n.firstChild!.textContent = n.dataset.values = '1,000 ms';
        text.selectNodeContents(label);
        const { right, bottom } = text.getBoundingClientRect();
        return { right, bottom, value: n.getBoundingClientRect().toJSON() as DOMRect, track: document.querySelector('#value')!.getBoundingClientRect().toJSON() as DOMRect };
      }, name);
      expect(value.left - right >= 24 || value.top >= bottom, `${name}: the value is beside it with space, or below it`).toBe(true);
      expect(value.right, name).toBeLessThanOrEqual(300);
      expect(track.top, name).toBeGreaterThanOrEqual(value.bottom);
      expect(track.width, name).toBe(280);
    }
  });
}

for (const term of chosenTerms) {
  const { id, data: t } = term, { control, demo } = t;
  // The build also imports every demo in Node, so none of them can touch the page before create().
  const meta = demo ? ((await import(`../../src/demos/${demo}.ts`)) as DemoModule).meta : undefined;

  test.describe(id, () => {
    test('fits the screen and copies the prompt', async ({ page }, info) => {
      await page.goto(`/${id}`);
      await page.evaluate(() => document.fonts.ready);
      // Not innerWidth: on a phone it grows together with content that is too wide.
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
      if (info.project.name === 'computer') {
        for (const part of ['h1', '.def', '#prompt', '#copy']) {
          const box = (await page.locator(part).boundingBox())!;
          expect(box.y + box.height, `${part} on the first screen`).toBeLessThanOrEqual(800);
        }
      }
      await expect(page.locator('.pos')).toContainText(`${t.kind}, ${lowerWords(topics.find((x) => x.id === id.split('/')[0])!.name)}.`);
      expect(await copied(page)).toBe(promptText(t.prompt, t.control));
    });

    test('copies without the clipboard API, as on plain http', async ({ page }) => {
      await page.addInitScript(() => {
        Object.defineProperty(navigator, 'clipboard', { value: undefined });
        document.addEventListener('copy', () => { (window as any).got = (document.activeElement as HTMLTextAreaElement).value; });
      });
      await page.goto(`/${id}`);
      await page.locator('#copy').click();
      await expect(page.locator('#copy')).toHaveText('Copied');
      expect(await page.evaluate(() => (window as any).got)).toBe(promptText(t.prompt, t.control));
    });

    // 360 and 600 are where the text has the least room for the lines that are kept.
    for (const width of [360, 390, 600, 1280]) for (const reducedMotion of ['no-preference', ...(meta?.stillWhenCalm ? ['reduce' as const] : [])] as const) test(`at ${width} px${reducedMotion === 'reduce' ? ' with reduced motion' : ''} the page keeps its height when the figure comes and at every value, on and off`, async ({ page }, info) => {
      test.skip((info.project.name === 'phone') !== width < 600, 'one project for each width');
      await page.setViewportSize({ width, height: 844 });
      await page.emulateMedia({ reducedMotion });
      let send = () => {};
      const late = new Promise<void>((done) => { send = done; });
      await page.route('**/_astro/*.js', async (route) => { await late; await route.continue(); });
      await page.goto(`/${id}`, { waitUntil: 'commit' });
      await expect(page.locator('#prompt')).toBeVisible();
      await page.waitForFunction(() => document.readyState !== 'loading');
      await page.evaluate(() => Promise.all([...document.fonts].map((font) => font.load())));
      const height = () => page.evaluate(() => document.documentElement.scrollHeight);
      const before = await height();
      send();
      if (!meta) return page.waitForLoadState('networkidle').then(async () => expect(await height()).toBe(before));
      await expect(page.locator('#status')).not.toBeEmpty();
      expect(await height(), 'when the figure starts').toBe(before);
      const heights = await page.evaluate(() => {
        const range = document.querySelector<HTMLInputElement>('#value'), on = document.querySelector<HTMLButtonElement>('#on'), seen: Record<string, number> = {};
        const add = (name: string) => { seen[name] = document.documentElement.scrollHeight; };
        const values = range ? Array.from({ length: Math.round((+range.max - +range.min) / +range.step) + 1 }, (_, i) => +range.min + i * +range.step) : [0];
        for (const value of values) {
          if (range) { range.value = `${value}`; range.dispatchEvent(new Event('input', { bubbles: true })); } // this turns the effect on
          add(`on ${value}`);
          on?.click();
          add(`off ${value}`);
          if (!range) on?.click();
        }
        return seen;
      });
      expect(Object.entries(heights).filter(([, h]) => h !== before)).toEqual([]);
    });

    test('reads without JavaScript', async ({ browser, baseURL }) => {
      const context = await browser.newContext({ javaScriptEnabled: false, baseURL });
      const page = await context.newPage();
      await page.goto(`/${id}`);
      const text = (await page.locator('#prompt').textContent())!.replaceAll('\u00a0', ' ').replaceAll('\u2060', '');
      expect(text).toBe(promptText(t.prompt, t.control));
      await expect(page.locator('.needs-js:visible')).toHaveCount(0);
      await context.close();
    });

    if (t.name.includes('-')) test('its name does not break at the hyphen', async ({ page }) => {
      for (const width of [320, 360, 390, 1280, 1920]) {
        await page.setViewportSize({ width, height: 800 });
        await page.goto(`/${id}`);
        await page.evaluate(() => document.fonts.ready);
        if (meta) await expect(page.locator('#status')).not.toBeEmpty();
        const broken = await page.evaluate((words) => {
          const list: string[] = [], texts = document.createTreeWalker(document.querySelector('main')!, NodeFilter.SHOW_TEXT);
          for (let node = texts.nextNode() as Text | null; node; node = texts.nextNode() as Text | null) {
            if (node.parentElement!.closest('h1, .sr')) continue; // the title may break, its size counts on that
            for (const found of node.data.matchAll(new RegExp(words.join('|').replaceAll('-', '-\\u2060?'), 'gi'))) {
              const range = document.createRange();
              range.setStart(node, found.index);
              range.setEnd(node, found.index + found[0].length);
              if (new Set([...range.getClientRects()].map(({ top }) => Math.round(top))).size > 1) list.push(node.data);
            }
          }
          return list;
        }, t.name.match(/\S+-\S+/g)!);
        expect(broken, `${width} px`).toEqual([]);
      }
    });

    test('explains the units of the control and of the texts, and no others', async ({ page }) => {
      await page.goto(`/${id}`);
      const notes = meta ? unitNotes({ ...t, related: seeAlso(terms, term) }) : []; // without a figure there is no place for them
      // The raw text, because toHaveText takes a non-breaking space for a normal one.
      expect(await page.locator('.unit').allTextContents()).toEqual(notes.map(joinUnits));
      await expect(page.locator('[role=status] .unit, [aria-live] .unit')).toHaveCount(0);
      if (!meta) return;
      const status = page.locator('#status'), unit = page.locator('.unit').first();
      await expect(status).not.toBeEmpty();
      const said = (await status.textContent())!;
      for (const [name, note] of Object.entries(unitNote)) if (new RegExp(`\\d\\s${name}\\b`).test(said)) expect([said.replaceAll('\u00a0', ' '), ...notes].join('\n'), 'the line under the figure uses it').toContain(note); // the line can explain it itself
      if (!notes.length) return;
      for (const part of [status, page.locator('#replay')]) {
        const above = (await part.count()) ? await part.boundingBox() : null; // null for a hidden button
        if (above) expect((await unit.boundingBox())!.y, 'the last line under the figure').toBeGreaterThanOrEqual(above.y + above.height);
      }
      await expect(unit).toHaveCSS('color', 'rgb(80, 82, 94)');
    });

    if (meta && !meta.replay) test('at 768 px there is no empty space under the last line of the figure', async ({ page }, info) => {
      test.skip(info.project.name === 'phone', 'the width is the same');
      await page.setViewportSize({ width: 768, height: 800 });
      await page.goto(`/${id}`);
      await expect(page.locator('#status')).not.toBeEmpty();
      await page.evaluate(() => document.fonts.ready);
      const empty = await page.locator('figcaption').evaluate((el) => el.getBoundingClientRect().bottom - [...el.children].findLast((x) => !x.matches('.sr'))!.getBoundingClientRect().bottom);
      expect(empty).toBeLessThan(30); // one line of text, and a little
    });

    if (meta) {
      test(`starts still with reduced motion${meta.replay ? ', and replays only from the button' : ''}`, async ({ page }, info) => {
        await page.emulateMedia({ reducedMotion: 'reduce' });
        await page.goto(`/${id}`);
        await expect(page.locator('#status')).not.toBeEmpty();
        await page.locator('.stage').scrollIntoViewIfNeeded();
        await page.waitForTimeout(500);
        await expect(page.locator('.stage')).not.toHaveAttribute('data-playing');
        if (!meta.replay) return;
        if (meta.stillWhenCalm) return expect(page.locator('#replay')).toBeHidden();
        await press(page, '#replay', info.project.name);
        await expect(page.locator('.stage')).toHaveAttribute('data-playing');
      });

      test('keeps working after the page is left and restored', async ({ page }, info) => {
        await page.goto(`/${id}`);
        await expect(page.locator('#status')).not.toBeEmpty();
        const stage = page.locator('.stage');
        const replay = async () => {
          if (!meta.replay) return;
          await press(page, '#replay', info.project.name);
          await expect(stage).toHaveAttribute('data-playing');
        };
        if (meta.autoplay === false) {
          await stage.scrollIntoViewIfNeeded();
          await page.waitForTimeout(500);
          await expect(stage, 'never moves before a click').not.toHaveAttribute('data-playing');
        }
        await replay();
        // What the browser sends when the page goes to the back/forward cache.
        await page.evaluate(() => dispatchEvent(new PageTransitionEvent('pagehide', { persisted: true })));
        await expect(stage).not.toHaveAttribute('data-playing');
        const { width, height } = page.viewportSize()!;
        await page.setViewportSize({ width: width - 50, height });
        await expect
          .poll(() => page.locator('.stage canvas').evaluate((el: HTMLCanvasElement) => Math.abs(el.width / el.height - el.clientWidth / el.clientHeight)))
          .toBeLessThan(0.02);
        await replay();
      });
    }

    if (control) {
      test('control, number, prompt and figure agree', async ({ page }) => {
        await page.emulateMedia({ reducedMotion: 'reduce' });
        await page.goto(`/${id}`);
        await expect(page.locator('#status')).not.toBeEmpty();
        await page.evaluate(() => document.fonts.ready);
        for (const value of new Set([control.min, control.default, control.max])) {
          await setRange(page, value);
          await expect(page.locator('#value')).toHaveAttribute('aria-valuetext', pageValue(value, control));
          await expect(page.locator('.n')).toHaveText(pageValue(value, control));
          await expect(page.locator('#status')).toContainText(pageValue(value, control));
          const text = (await page.locator('#status').textContent())!;
          expect(text, 'number and unit never split').toBe(joinUnits(text));
          expect(await copied(page)).toBe(promptText(t.prompt, control, value));
        }
      });

      test('every step of the control changes the figure', async ({ page }) => {
        await page.emulateMedia({ reducedMotion: 'reduce' }); // so each value draws its still at once
        await page.goto(`/${id}`);
        await expect(page.locator('#status')).not.toBeEmpty();
        await page.evaluate(() => document.fonts.ready);
        const { steps, same } = await page.locator('#value').evaluate((el: HTMLInputElement) => {
          const canvas = document.querySelector<HTMLCanvasElement>('.stage canvas')!;
          const seen = new Map<string, string>(), same: string[] = [];
          let steps = 0;
          el.value = el.min;
          for (let last = ''; el.value !== last; el.stepUp()) {
            last = el.value;
            el.dispatchEvent(new Event('input', { bubbles: true }));
            const drawn = canvas.toDataURL(), before = seen.get(drawn);
            if (before !== undefined) same.push(`${last} is like ${before}`);
            seen.set(drawn, last);
            steps++;
          }
          return { steps, same };
        });
        expect(steps).toBe(Math.round((control.max - control.min) / control.step) + 1);
        expect(same).toEqual([]);
      });

      test('the slider track keeps its place at every position of the control', async ({ page }) => {
        await page.goto(`/${id}`);
        await page.evaluate(() => document.fonts.ready);
        const places = await page.locator('#value').evaluate((el: HTMLInputElement) => {
          const list: string[] = [];
          const add = (value: string) => {
            el.value = value;
            el.dispatchEvent(new Event('input', { bubbles: true }));
            const { left, right } = el.getBoundingClientRect();
            list.push(`${left.toFixed(1)} to ${right.toFixed(1)}`);
          };
          add(el.defaultValue);
          add(el.max);
          for (add(el.min); el.value !== el.max;) { el.stepUp(); add(el.value); }
          return list;
        });
        expect(places.length).toBeGreaterThan(3);
        expect([...new Set(places)]).toHaveLength(1);
      });

      test('the number is clean at every position of the control', async ({ page }) => {
        await page.emulateMedia({ reducedMotion: 'reduce' });
        await page.goto(`/${id}`);
        await expect(page.locator('#status')).not.toBeEmpty();
        const seen = await page.locator('#value').evaluate((el: HTMLInputElement) => {
          const list: string[][] = [];
          el.value = el.min;
          for (let last = ''; el.value !== last; el.stepUp()) {
            last = el.value;
            el.dispatchEvent(new Event('input', { bubbles: true }));
            list.push(['.n', '#prompt [data-prompt-value]', '#status'].map((part) => document.querySelector(part)!.textContent!));
          }
          return list;
        });
        expect(seen).toHaveLength(Math.round((control.max - control.min) / control.step) + 1);
        expect(seen.flat().filter((text) => /\d\.\d{3}/.test(text))).toEqual([]);
      });
    }

    if (meta && (control || meta.toggle)) {
      test('the text under the figure fits in three lines at 390 px, and Replay stays in its place', async ({ page }) => {
        await page.setViewportSize({ width: 390, height: 844 });
        await page.goto(`/${id}`);
        await expect(page.locator('#status')).not.toBeEmpty();
        await page.evaluate(() => document.fonts.ready);
        const seen = await page.evaluate(() => {
          const range = document.querySelector<HTMLInputElement>('#value'), status = document.querySelector('#status')!;
          const replay = document.querySelector('#replay'), stage = document.querySelector('.stage')!;
          const list: { text: string; lines: number; top: number }[] = [];
          const add = () => {
            const text = document.createRange();
            text.selectNodeContents(status);
            const lines = text.getBoundingClientRect().height / parseFloat(getComputedStyle(status).lineHeight);
            list.push({ text: status.textContent!, lines: Math.round(lines), top: replay ? Math.round((replay.getBoundingClientRect().top - stage.getBoundingClientRect().top) * 10) / 10 : 0 });
          };
          add();
          if (range) {
            range.value = range.min;
            for (let last = ''; range.value !== last; range.stepUp()) {
              last = range.value;
              range.dispatchEvent(new Event('input', { bubbles: true }));
              add();
            }
          }
          document.querySelector<HTMLButtonElement>('#on')!.click();
          add();
          return list;
        });
        expect(seen.filter(({ lines }) => lines > 3)).toEqual([]);
        expect(new Set(seen.map(({ top }) => top)).size, 'places of the button').toBe(1);
        const [line, replay] = [await page.locator('#status').boundingBox(), await page.locator('#replay').count() ? await page.locator('#replay').boundingBox() : null];
        if (replay) expect(replay.y - line!.y - line!.height, 'space between a text of three lines and the button').toBeGreaterThanOrEqual(14);
      });

      test('the switch names the effect and the slider names what it changes', async ({ page }) => {
        await page.goto(`/${id}`);
        await expect(page.getByRole('switch', { name: t.name, exact: true })).toBeVisible();
        if (control) await expect(page.getByRole('slider', { name: control.label, exact: true })).toBeVisible();
      });

      test('the switch works by click, touch and keyboard, and changes the figure', async ({ page }, info) => {
        await page.emulateMedia({ reducedMotion: 'reduce' });
        await page.goto(`/${id}`);
        await expect(page.locator('#status')).not.toBeEmpty();
        await page.evaluate(() => document.fonts.ready);
        const on = page.locator('#on');
        const withEffect = await page.locator('#status').textContent();
        const drawnWithEffect = await picture(page);
        await press(page, '#on', info.project.name);
        await expect(on).toHaveAttribute('aria-checked', 'false');
        await expect(page.locator('.ctl')).toHaveAttribute('data-off');
        await expect(page.locator('#status')).not.toHaveText(withEffect!);
        await expect.poll(async () => (await picture(page)) === drawnWithEffect, 'the figure is the same with the effect off').toBe(false);
        if (control) {
          await page.locator('#value').focus();
          await page.keyboard.press(control.default < control.max ? 'ArrowRight' : 'ArrowLeft'); // moving the control turns the effect back on
        } else await press(page, '#on', info.project.name);
        await expect(on).toHaveAttribute('aria-checked', 'true');
        await expect(page.locator('.ctl')).not.toHaveAttribute('data-off');
        await expect.poll(() => on.evaluate((el) => el.matches(':active')), 'the tap is over').toBe(false); // the browser drops a Space that comes within 0.15 s of a tap
        await on.focus();
        await page.keyboard.press('Space');
        await expect(on).toHaveAttribute('aria-checked', 'false');
        if (!meta?.replay || meta.stillWhenCalm) return;
        await press(page, '#replay', info.project.name);
        await expect(page.locator('.stage'), 'replays with the effect off').toHaveAttribute('data-playing');
      });

      test('nothing in the figure is yellow with the effect off', async ({ page }) => {
        await page.clock.install(); // time still runs by itself until pauseAt
        const open = async (reducedMotion: 'reduce' | 'no-preference') => {
          await page.emulateMedia({ reducedMotion });
          await page.goto(`/${id}`);
          await expect(page.locator('#status')).not.toBeEmpty();
          await page.evaluate(() => document.fonts.ready);
        };
        await open('reduce');
        expect(await yellowFrames(page), 'the still with the effect on').toEqual({ frames: 1, yellow: 1 });
        await page.locator('#on').click();
        expect(await yellowFrames(page), 'the still').toEqual({ frames: 1, yellow: 0 });
        if (!meta?.replay) return;
        await open('no-preference'); // some figures replay only with it
        await page.locator('#on').click();
        await page.clock.pauseAt(Date.now() + 60_000); // from here every frame is drawn, however slow the computer is
        await page.locator('#replay').click();
        await expect(page.locator('#on')).toHaveAttribute('aria-checked', 'false');
        let ended = false;
        const all = yellowFrames(page).finally(() => { ended = true; });
        while (!ended) await page.clock.runFor(500);
        const { frames, yellow } = await all;
        expect(frames, 'frames of the replay').toBeGreaterThan(10);
        expect(yellow, 'the replay').toBe(0);
      });
    }
  });
}

test('debounce starts by itself in view and ends on its still', async ({ page }) => {
  const stage = page.locator('.stage');
  const open = async () => {
    await page.goto('/programming/debounce');
    await expect(page.locator('#status')).not.toBeEmpty();
    await page.evaluate(() => document.fonts.ready);
  };
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await open();
  const still = await picture(page);

  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await open();
  await stage.scrollIntoViewIfNeeded();
  await expect(stage).toHaveAttribute('data-playing');
  await expect(stage).not.toHaveAttribute('data-playing');
  expect((await picture(page)) === still).toBe(true);
});

test('the debounce label stays clear of its line at every size', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/programming/debounce');
  await expect(page.locator('#status')).not.toBeEmpty();
  await page.evaluate(() => document.fonts.ready);
  /** Widest empty space, in CSS px, between the start of the label and the middle of the figure. Letters are closer than 3 px. */
  const space = () => page.locator('.stage canvas').evaluate((el: HTMLCanvasElement) => {
    const scale = el.width / el.clientWidth, height = Math.round(12 * scale);
    const { data, width } = el.getContext('2d')!.getImageData(0, Math.round(el.height * 0.68) - height / 2, el.width / 2, height);
    let widest = 0, run = 0, started = false;
    for (let x = 0; x < width; x++) {
      let ink = false;
      for (let y = 0; y < height; y++) ink ||= data[(y * width + x) * 4 + 3]! > 60;
      if (ink) { started = true; run = 0; } else if (started) widest = Math.max(widest, ++run);
    }
    return widest / scale;
  });
  for (const width of [472, 496, 520, 1100, 1180, 1280]) {
    await page.setViewportSize({ width, height: 800 });
    await expect.poll(() => page.locator('.stage canvas').evaluate((el: HTMLCanvasElement) => Math.abs(el.width / el.height - el.clientWidth / el.clientHeight))).toBeLessThan(0.02);
    await setRange(page, 300);
    expect(await space(), `${width} px, on`).toBeGreaterThan(3);
    await page.locator('#on').click();
    expect(await space(), `${width} px, off`).toBeGreaterThan(3);
  }
});

test('hit stop freezes the coyote and the block', async ({ page }) => {
  // The scene above the ground. The time mark below it keeps moving on purpose.
  const capture = () => page.locator('.stage canvas').evaluate((el: HTMLCanvasElement) => {
    const ground = el.clientWidth < 430 ? 236 / 340 : 296 / 400;
    const y = Math.floor(el.height * ground);
    const pixels = (top: number, height: number) => el.getContext('2d')!.getImageData(0, top, el.width, height).data.join();
    return { scene: pixels(0, y), clock: pixels(y, el.height - y) };
  });
  await page.clock.install({ time: 0 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/game-dev/hit-stop');
  await expect(page.locator('#status')).not.toBeEmpty();
  await page.evaluate(() => document.fonts.ready);
  await setRange(page, 200);
  await page.clock.pauseAt(60_000);
  await page.locator('#replay').click();
  await page.clock.runFor(1050); // shown 3 times slower: frozen from 900 to 1500 ms
  const early = await capture();
  await page.clock.runFor(100);
  const late = await capture();
  await page.clock.runFor(500);
  const after = await capture();
  // Booleans, because a failed comparison would print every pixel.
  expect(late.clock === early.clock, 'the time mark moves').toBe(false);
  expect(late.scene === early.scene, 'the scene is frozen').toBe(true);
  expect(after.scene === early.scene, 'the scene goes on').toBe(false);
});

test('screen readers hear the status only once it settles', async ({ page }) => {
  const live = page.locator('#status-live');
  const status = page.locator('#status');
  await page.clock.install({ time: 0 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/game-dev/hit-stop');
  await expect(status).toContainText('80 ms');
  await expect(status).not.toHaveAttribute('role');
  await expect(live).toHaveAttribute('role', 'status');
  await page.clock.pauseAt(60_000);
  await expect(live, 'the first text').toBeEmpty();
  for (const value of [90, 100, 110]) {
    await setRange(page, value);
    await expect(status, 'the visible text does not wait').toContainText(`${value} ms`);
    await page.clock.runFor(500);
    await expect(live, 'still changing').toBeEmpty();
  }
  await page.clock.runFor(150);
  await expect(live).toHaveText((await status.textContent())!);

  const changes = await live.evaluateHandle((el) => {
    const seen = { count: 0 };
    new MutationObserver((list) => { seen.count += list.length; }).observe(el, { childList: true, characterData: true, subtree: true });
    return seen;
  });
  await page.locator('#on').click();
  await page.locator('#on').click();
  await page.clock.runFor(1000);
  expect((await changes.jsonValue()).count, 'the same text again').toBe(0);
  await setRange(page, 80);
  await page.clock.runFor(650);
  await expect(live, 'the first text, after another one').toContainText('80 ms');
});

test('a term page downloads its own figure and no other', async ({ page }) => {
  const figures = new Set(terms.map(({ data }) => data.demo));
  const pages = [...topics.map((topic) => terms.find(({ id, data }) => id.startsWith(`${topic.id}/`) && data.demo)!), terms.find(({ data }) => data.code)!];
  let files: string[] = [];
  page.on('request', (r) => files.push(r.url().match(/\/_astro\/(.+)\.[^.]+\.js$/)?.[1] ?? ''));
  for (const { id, data } of pages) {
    files = [];
    await page.goto(`/${id}`, { waitUntil: 'networkidle' });
    expect(files.filter((name) => figures.has(name)), id).toEqual(data.demo ? [data.demo] : []);
  }
});

test('a long bold phrase in the prompt wraps, and the value stays whole', async ({ page }) => {
  await page.goto('/game-dev/coyote-time');
  await page.locator('#prompt b').first().evaluate((el) => { el.textContent = 'a much longer bold phrase than any page has today, wider than a phone and wider than the column beside the figure'; });
  expect(await page.locator('#prompt').evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
  await expect(page.locator('#prompt [data-prompt-value]')).toHaveCSS('white-space', 'nowrap');
});

test('search results close when focus leaves, and Escape works from a result', async ({ page }) => {
  await page.goto('/programming/debounce');
  const input = page.locator('#q');
  const results = page.locator('#results');
  const first = results.locator('a').first();

  await input.fill('charged twice');
  await expect(first).toBeVisible(); // the words of the search come from a file
  await page.keyboard.press('Tab');
  await expect(first).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(results).toBeHidden();
  await expect(input).toBeFocused();
  await expect(input).toHaveValue('');

  await input.fill('charged twice');
  const count = await results.locator('a').count();
  for (let i = 0; i < count; i++) await page.keyboard.press('Tab');
  await expect(results).toBeVisible();
  await page.keyboard.press('Tab');
  await expect(results).toBeHidden();

  await input.focus();
  await first.click();
  await expect(page).toHaveURL(/\/programming\/idempotent$/);
});

test('the term comes before the side list, for the keyboard and for screen readers', async ({ page }) => {
  for (const path of ['/programming/debounce', '/programming']) {
    await page.goto(path);
    expect(await page.evaluate(() => document.querySelector('main')!.compareDocumentPosition(document.querySelector('.index')!) & Node.DOCUMENT_POSITION_FOLLOWING), path).toBeTruthy();
  }
  await page.goto('/programming/debounce');
  await expect(page.locator('#status')).not.toBeEmpty();
  await page.locator('.top nav a').last().focus();
  await page.keyboard.press('Tab');
  expect(await page.evaluate(() => !!document.activeElement!.closest('main')), 'after the header').toBe(true);
});

test('Tab goes through the term in the order that the eye sees', async ({ page }, info) => {
  await page.goto('/game-dev/hit-stop');
  await expect(page.locator('#status')).not.toBeEmpty();
  await page.locator('.top nav a').last().focus();
  const order: string[] = [];
  for (let i = 0; i < 4; i++) { await page.keyboard.press('Tab'); order.push(await page.evaluate(() => document.activeElement!.id)); }
  // The figure is beside the text on a computer, and above the prompt on a phone.
  expect(order).toEqual(info.project.name === 'phone' ? ['on', 'value', 'replay', 'copy'] : ['copy', 'on', 'value', 'replay']);
});

test('in a long side list the current word is in view and every word is in reach', async ({ page }, info) => {
  // The real page with two more sections around its own, so the test does not depend on how many terms exist.
  const section = (name: string) => `<li>${name}<ul>${`<li><a href="/">${name} word</a></li>`.repeat(20)}</ul></li>`;
  await page.route('**/game-dev/hit-stop', async (route) => {
    const response = await route.fetch();
    const [start, words, end] = (await response.text()).split(/(<ul class="words">[^]*?)(?=<\/ul>\s*<\/div>)/) as [string, string, string];
    await route.fulfill({ response, body: start + words.replace('<ul class="words">', `$&${section('Early')}`) + section('Late') + end });
  });
  await page.goto('/game-dev/hit-stop');
  const links = page.locator('.words a'), here = page.locator('.words [aria-current=page]');
  expect(await links.count()).toBeGreaterThan(40);
  await expect(here).toHaveText('Hit stop');
  if (info.project.name === 'phone') {
    const [menu, text] = [(await page.locator('.menu').boundingBox())!, (await page.locator('main').boundingBox())!];
    return expect(menu.y, 'the list comes after the term').toBeGreaterThanOrEqual(text.y + text.height);
  }
  await expect(here).toBeInViewport({ ratio: 1 });
  expect(await page.evaluate(() => scrollY), 'the page stays at its top').toBe(0);
  await expect(page.locator('.menu .up')).toBeInViewport({ ratio: 1 });
  await page.setViewportSize({ width: 800, height: 800 }); // opened with the list after the term, then made wider
  await page.reload();
  await expect(here).not.toBeInViewport();
  await page.setViewportSize({ width: 1280, height: 800 });
  await expect(here).toBeInViewport({ ratio: 1 });
  await page.locator('.words').hover();
  for (const [by, link] of [[-5000, links.first()], [5000, links.last()]] as const) {
    await page.mouse.wheel(0, by);
    await expect(link).toBeInViewport({ ratio: 1 });
  }
});

/** The side list on a low screen, where the real words do not fit: what is hidden, and which of its two lines are drawn. */
const sideList = async (page: Page) => {
  const list = await page.locator('.words').evaluate((el) => {
    const { top, bottom } = el.getBoundingClientRect(), links = [...el.querySelectorAll('a')], here = links.indexOf(el.querySelector('[aria-current]')!);
    const text = (node: Node) => { const range = document.createRange(); range.selectNode(node); return range.getBoundingClientRect(); };
    const lines = [...el.querySelectorAll(':scope > li, a')].map((x) => text(x.firstChild!)).sort((a, b) => a.top - b.top);
    const whole = (a?: Element) => !a || (a.getBoundingClientRect().top >= top && a.getBoundingClientRect().bottom <= bottom - 39); // the fade is 40px
    return {
      top, bottom, scroll: el.scrollTop, overflows: el.scrollHeight > el.clientHeight,
      hidden: [lines[0]!.top < top, lines.at(-1)!.bottom > bottom],
      space: lines.find((line) => line.bottom > top + 1)!.top - top,
      whole: { before: whole(links[here - 1]), here: whole(links[here]), after: whole(links[here + 1]), focused: whole(document.activeElement!) },
      nextEnd: (links[here + 1] ?? links[here]!).getBoundingClientRect().bottom - top + el.scrollTop, // from the start of the list
    };
  });
  const dark = async (y: number) => {
    const png = await page.screenshot({ clip: { x: 4, y, width: 20, height: 3 } }); // left of the words
    return page.evaluate(async (src) => {
      const image = new Image(), pen = document.createElement('canvas').getContext('2d')!;
      image.src = src;
      await image.decode();
      pen.drawImage(image, 0, 0);
      const { data } = pen.getImageData(0, 0, 20, 3);
      return data.some((v, i) => i % 4 === 0 && v < 90);
    }, `data:image/png;base64,${png.toString('base64')}`);
  };
  return { ...list, lines: [await dark(Math.round(list.top) - 1), await dark(Math.round(list.bottom) - 3)] };
};
const longTopic = topicWords(terms, topics.find((t) => t.id === 'programming')!).sections.flatMap((s) => s.terms);

test('the side list opens at its top when it can, else on a whole line, with the words around the current one in view', async ({ page }, info) => {
  test.skip(info.project.name === 'phone', 'the list does not scroll there');
  test.setTimeout(60_000);
  await page.setViewportSize({ width: 1280, height: 480 });
  const scrolls = new Set<boolean>();
  for (const { id } of longTopic) {
    await page.goto(`/${id}`);
    await page.evaluate(() => document.fonts.ready);
    const list = await sideList(page);
    expect(list.overflows, 'the test needs a list that does not fit').toBe(true);
    expect(list.scroll > 0, `${id}: scrolls only for the current word and the next one`).toBe(list.nextEnd + 40 > list.bottom - list.top);
    expect(list.space, `${id}: over the first line`).toBeGreaterThanOrEqual(7);
    expect(list.whole, id).toMatchObject({ before: true, here: true, after: true });
    expect(list.lines, id).toEqual(list.hidden);
    scrolls.add(list.scroll > 0);
  }
  expect(scrolls.size, 'both cases were seen').toBe(2);
});

test('the side list draws a line only at an end that hides words, while it scrolls and after a resize', async ({ page }, info) => {
  test.skip(info.project.name === 'phone', 'the list does not scroll there');
  await page.setViewportSize({ width: 1280, height: 480 });
  await page.goto(`/${longTopic[0]!.id}`);
  await page.evaluate(() => document.fonts.ready);
  await page.locator('.words').hover();
  for (const [by, lines] of [[0, [false, true]], [60, [true, true]], [5000, [true, false]], [-5000, [false, true]]] as const) {
    await page.mouse.wheel(0, by);
    await expect.poll(async () => (await sideList(page)).lines, `after a scroll of ${by}`).toEqual(lines);
    expect((await sideList(page)).hidden).toEqual(lines);
  }
  await page.setViewportSize({ width: 1280, height: 2000 });
  expect(await sideList(page)).toMatchObject({ overflows: false, hidden: [false, false], lines: [false, false] });
  await page.setViewportSize({ width: 1280, height: 480 });
  expect(await sideList(page)).toMatchObject({ hidden: [false, true], lines: [false, true] });
});

test('in forced colors the side list keeps its lines', async ({ page }, info) => {
  test.skip(info.project.name === 'phone', 'the list does not scroll there');
  await page.emulateMedia({ forcedColors: 'active', colorScheme: 'light' });
  await page.setViewportSize({ width: 1280, height: 480 });
  await page.goto(`/${longTopic[0]!.id}`);
  expect((await sideList(page)).lines).toEqual([false, true]);
  await page.locator('.words').evaluate((el) => { el.scrollTop = el.scrollHeight; });
  expect((await sideList(page)).lines).toEqual([true, false]);
});

test('fonts that come late do not undo a scroll of the side list', async ({ page }, info) => {
  test.skip(info.project.name === 'phone', 'the list does not scroll there');
  let send = () => {};
  const late = new Promise<void>((done) => { send = done; });
  await page.route('**/*.woff2', async (route) => { await late; await route.continue(); });
  await page.setViewportSize({ width: 1280, height: 480 });
  await page.goto(`/${longTopic.at(-1)!.id}`, { waitUntil: 'commit' });
  const list = page.locator('.words'), scroll = () => list.evaluate((el) => el.scrollTop);
  await expect.poll(scroll).toBeGreaterThan(0);
  expect(await page.evaluate(() => document.fonts.status)).toBe('loading');
  await list.evaluate((el) => { el.scrollTop = 0; });
  send();
  await page.evaluate(() => document.fonts.ready);
  expect(await scroll()).toBe(0);
});

test('fonts that come late and make the side list shorter leave it on a whole line', async ({ page }, info) => {
  test.skip(info.project.name === 'phone', 'the list does not scroll there');
  test.setTimeout(60_000);
  let send = () => {}, late = Promise.resolve();
  await page.route('**/*.woff2', async (route) => { await late; await route.continue(); });
  await page.route('**/programming/*', async (route) => { // until the font comes, the names are wide and take more lines
    const response = await route.fetch();
    const wide = '<style>@font-face { font-family: Wide; src: local("Arial"), local("Liberation Sans"); size-adjust: 180%; } .words { font-family: Franklin, Wide; }</style>';
    await route.fulfill({ response, body: (await response.text()).replace('</head>', `${wide}</head>`) });
  });
  await page.setViewportSize({ width: 1280, height: 480 });
  const height = () => page.locator('.words').evaluate((el) => [...el.children].reduce((sum, li) => sum + li.clientHeight, 0));
  for (const { id } of longTopic) {
    late = new Promise<void>((done) => { send = done; });
    await page.goto(`/${id}`, { waitUntil: 'commit' });
    await expect(page.locator('.index > script')).toBeAttached(); // after the list
    const before = await height();
    send();
    await page.evaluate(() => document.fonts.ready);
    expect(await height(), 'the test needs names that wrap').toBeLessThan(before);
    const list = await sideList(page);
    expect.soft(list.space, `${id}: over the first line`).toBeGreaterThanOrEqual(7);
    expect.soft(list.whole, id).toMatchObject({ before: true, here: true, after: true });
  }
});

test('in a very low window the side list still opens with the current word in view', async ({ page }, info) => {
  test.skip(info.project.name === 'phone', 'the list does not scroll there');
  await page.setViewportSize({ width: 1280, height: 290 });
  for (const { id } of longTopic) {
    await page.goto(`/${id}`);
    await page.evaluate(() => document.fonts.ready);
    const list = await sideList(page);
    expect(list.whole.here, id).toBe(true);
    expect(list.space, `${id}: over the first line`).toBeGreaterThanOrEqual(7);
  }
});

test('in a very low window a long name right under its label is still in view', async ({ page }, info) => {
  test.skip(info.project.name === 'phone', 'the list does not scroll there');
  const firsts = topicWords(terms, topics.find((t) => t.id === 'programming')!).sections.map((s) => s.terms[0]!);
  await page.route('**/programming/*', async (route) => { // a name of two lines, so the test does not depend on the words of today
    const response = await route.fetch();
    const body = firsts.reduce((html, { id, data }) => html.replace(new RegExp(`(<a href="/${id}"[^>]*>)${data.name}`), '$1Environment variable'), await response.text());
    await route.fulfill({ response, body });
  });
  await page.setViewportSize({ width: 1280, height: 290 });
  for (const { id } of firsts) {
    await page.goto(`/${id}`);
    await page.evaluate(() => document.fonts.ready);
    const list = await sideList(page);
    expect(list.whole.here, id).toBe(true);
    expect(list.space, `${id}: over the first line`).toBeGreaterThanOrEqual(7);
  }
});

test('in the side list, the link with the keyboard focus is whole and clear of the fade', async ({ page }, info) => {
  test.skip(info.project.name === 'phone', 'the list does not scroll there');
  await page.setViewportSize({ width: 1280, height: 480 });
  await page.goto(`/${longTopic[0]!.id}`);
  await page.locator('.menu .up').focus();
  for (const [key, order] of [['Tab', longTopic], ['Shift+Tab', longTopic.slice(0, -1).reverse()]] as const) {
    for (const { id } of order) {
      await page.keyboard.press(key);
      await expect(page.locator(`.words a[href="/${id}"]`)).toBeFocused();
      expect((await sideList(page)).whole.focused, `${key} to ${id}`).toBe(true);
    }
  }
});

test('without JavaScript every word of the side list is in reach', async ({ browser, baseURL }, info) => {
  test.skip(info.project.name === 'phone', 'the list does not scroll there');
  const page = await browser.newPage({ baseURL, javaScriptEnabled: false, viewport: { width: 1280, height: 480 } });
  await page.goto(`/${longTopic[0]!.id}`);
  const last = page.locator('.words a').last();
  await expect(last).not.toBeInViewport({ ratio: 1 });
  await page.locator('.words').hover();
  await page.mouse.wheel(0, 5000);
  await expect(last).toBeInViewport({ ratio: 1 });
  await page.close();
});

test('on a phone the side list shows every word, with no scroll of its own and no fade', async ({ page }, info) => {
  test.skip(info.project.name !== 'phone', 'beside the text the list scrolls');
  await page.goto(`/${longTopic.at(-1)!.id}`);
  expect(await page.locator('.words').evaluate((el) => {
    const { overflowY, backgroundImage } = getComputedStyle(el);
    return { overflowY, backgroundImage, fade: getComputedStyle(el, '::after').content, rest: el.scrollHeight - el.clientHeight };
  })).toEqual({ overflowY: 'visible', backgroundImage: 'none', fade: 'none', rest: 0 });
});

test('every label of the side list has the same space above and below, whichever word is current, and stays clear of the yellow band', async ({ page }) => {
  // Three sections of two words, so the test does not depend on how many terms exist. `current` is the word with the band.
  const measure = (current: number) => page.evaluate((current) => {
    const link = (i: number) => `<li><a href="/"${i === current ? ' aria-current="page"' : ''}>Word</a></li>`;
    document.querySelector('.words')!.innerHTML = [0, 2, 4].map((i) => `<li>Label<ul>${link(i)}${link(i + 1)}</ul></li>`).join('');
    const text = (node: Node) => { const range = document.createRange(); range.selectNode(node); return range.getBoundingClientRect(); };
    const round = (n: number) => Math.round(n * 10) / 10;
    const sections = [...document.querySelectorAll('.words > li')].map((li) => {
      const label = text(li.firstChild!), links = li.querySelectorAll('a'), first = links[0]!, last = links[1]!;
      return { label, first: text(first.firstChild!), last: text(last.firstChild!), band: first.getBoundingClientRect().top };
    });
    return {
      above: sections.slice(1).map(({ label }, i) => round(label.top - sections[i]!.last.bottom)),
      below: sections.map(({ label, first }) => round(first.top - label.bottom)),
      toBand: sections.map(({ label, band }) => round(band - label.bottom)),
    };
  }, current);
  await page.goto('/game-dev/hit-stop');
  await page.evaluate(() => document.fonts.ready);
  const all = [];
  for (let current = 0; current < 6; current++) all.push(await measure(current));
  const above = new Set(all.flatMap((m) => m.above)), below = new Set(all.flatMap((m) => m.below));
  expect([...above], 'over the labels').toHaveLength(1);
  expect([...below], 'under the labels').toHaveLength(1);
  expect([...above][0]!, 'a label belongs to the words under it').toBeGreaterThan([...below][0]! + 6);
  expect(Math.min(...all.flatMap((m) => m.toBand)), 'from a label to the band').toBeGreaterThanOrEqual(6);
});

for (const topic of chosenTopics) {
  test(`the side list of ${topic.id} has the sections of the topic page`, async ({ page }) => {
    const { sections } = topicWords(terms, topic);
    const term = sections[0]?.terms[0];
    test.skip(!term, 'no term yet');
    await page.goto(`/${term!.id}`);
    await expect(page.locator('.words ul')).toHaveCount(sections.length);
    for (const [i, s] of sections.entries()) {
      const part = page.locator('.words > li').nth(i);
      await expect(part).toContainText(s.name);
      await expect(part.locator('a')).toHaveText(s.terms.map((t) => t.data.name));
    }
  });
}
