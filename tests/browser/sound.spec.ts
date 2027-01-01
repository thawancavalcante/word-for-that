import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import { terms } from '../unit/content';
import { setRange } from './figure';

const open = async (page: Page, id: string) => {
  await page.goto(`/${id}`);
  await expect(page.locator('#status')).not.toBeEmpty();
  await page.evaluate(() => document.fonts.ready);
};

/** First and last column with strong yellow in a band of the figure, as parts of its width. */
const yellow = (page: Page, top: number, bottom: number) => page.locator('.stage canvas').evaluate((el: HTMLCanvasElement, [top, bottom]) => {
  const y = Math.round(el.height * top!);
  const { data, width } = el.getContext('2d')!.getImageData(0, y, el.width, Math.round(el.height * bottom!) - y);
  let from = Infinity, to = -Infinity;
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3]! < 200 || data[i]! - data[i + 2]! < 150) continue; // the pale yellow of the room is not counted
    from = Math.min(from, (i / 4) % width);
    to = Math.max(to, (i / 4) % width);
  }
  return to < from ? undefined : { from: from / width, to: to / width };
}, [top, bottom]);

/** Every figure that can make a sound, whatever its topic, so a new one is never left out. */
const loud = terms.filter(({ data }) => data.demo && readFileSync(`src/demos/${data.demo}.ts`, 'utf8').includes('soundPlayer(')).map(({ id }) => id);
test('the figures with sound are found', () => expect(loud).toEqual(expect.arrayContaining(['sound/ducking', 'video-editing/l-cut'])));
for (const id of loud) {
  test(`${id} makes a sound only after a click, and a change ends it`, async ({ page }) => {
    await page.addInitScript(() => {
      const Real = window.AudioContext;
      (window as any).made = [];
      window.AudioContext = class extends Real { constructor() { super(); (window as any).made.push(this); } };
    });
    await open(page, id);
    const stage = page.locator('.stage');
    await stage.scrollIntoViewIfNeeded();
    await expect(stage).toHaveAttribute('data-playing');
    expect(await page.evaluate(() => (window as any).made.length)).toBe(0);
    await page.locator('#replay').click();
    expect(await page.evaluate(() => (window as any).made.length)).toBe(1);
    if (await page.locator('#value').count()) {
      await page.locator('#value').focus();
      await page.keyboard.press('ArrowRight');
      await expect(stage).not.toHaveAttribute('data-playing');
    } else await page.locator('#on').click(); // plays again, without sound
    await expect.poll(() => page.evaluate(() => (window as any).made[0].state), { timeout: 1500 }).toBe('closed');
  });
}

/** Texts that a line or a bar touched in any frame, from the start of a replay to its end. Time moves in fixed steps, so a busy computer sees the same frames. */
const touched = async (page: Page, id: string) => {
  await page.addInitScript(() => {
    type Box = [number, number, number, number]; // left, top, right, bottom
    const P = CanvasRenderingContext2D.prototype, waiting = new Map<number, FrameRequestCallback>();
    let time = 0, last = 0;
    performance.now = () => time;
    window.requestAnimationFrame = (run) => { waiting.set(++last, run); return last; };
    window.cancelAnimationFrame = (id) => { waiting.delete(id); };
    (window as any).frame = () => {
      const runs = [...waiting.values()];
      waiting.clear();
      time += 1000 / 30;
      for (const run of runs) run(time);
    };
    const found: Set<string> = (window as any).found = new Set<string>();
    let texts: (Box & { text?: string })[] = [], marks: Box[] = [], path: [number, number][][] = [];
    const wrap = (name: string, before: (c: CanvasRenderingContext2D, ...a: any[]) => void) => {
      const real = (P as any)[name];
      (P as any)[name] = function (...a: any[]) { before(this, ...a); return real.apply(this, a); };
    };
    const at = (c: CanvasRenderingContext2D, x: number, y: number) => { const p = c.getTransform().transformPoint({ x, y }); return [p.x, p.y] as [number, number]; };
    const hits = ([l, t, r, b]: Box, [x0, y0, x1, y1]: Box) => { // whether the line between two points has a part inside the box
      let from = 0, to = 1;
      for (const [start, way, low, high] of [[x0, x1 - x0, l, r], [y0, y1 - y0, t, b]] as const) {
        if (!way && (start <= low || start >= high)) return false;
        if (!way) continue;
        const ends = [(low - start) / way, (high - start) / way];
        from = Math.max(from, Math.min(...ends));
        to = Math.min(to, Math.max(...ends));
      }
      return from < to;
    };
    wrap('clearRect', () => {
      for (const text of texts) if (marks.some((mark) => hits(text, mark))) found.add(text.text!);
      texts = [];
      marks = [];
    });
    wrap('beginPath', () => { path = []; });
    wrap('moveTo', (c, x, y) => path.push([at(c, x, y)]));
    wrap('lineTo', (c, x, y) => path.at(-1)?.push(at(c, x, y)));
    wrap('stroke', (c) => {
      const half = (c.lineWidth * c.getTransform().a) / 2;
      for (const points of path) points.slice(1).forEach(([x, y], i) => { for (const side of [-half, half]) marks.push([points[i]![0] + side, points[i]![1], x + side, y], [points[i]![0], points[i]![1] + side, x, y + side]); });
    });
    wrap('fillRect', (c, x, y, w, h) => { const [l, t] = at(c, x, y), [r, b] = at(c, x + w, y + h); marks.push([l, t, r, b], [l, b, r, t], [(l + r) / 2, t, (l + r) / 2, b]); });
    wrap('fillText', (c, text, x, y) => {
      const m = c.measureText(text), [l, t] = at(c, x - m.actualBoundingBoxLeft, y - m.actualBoundingBoxAscent), [r, b] = at(c, x + m.actualBoundingBoxRight, y + m.actualBoundingBoxDescent);
      texts.push(Object.assign([l, t, r, b] as Box, { text }));
    });
  });
  await open(page, id);
  const stage = page.locator('.stage'), range = page.locator('#value'), finish = () => page.evaluate(() => { // the number of frames until the replay ends
    const { dataset } = document.querySelector<HTMLElement>('.stage')!;
    let frames = 0;
    for (; 'playing' in dataset && frames < 3000; frames++) (window as any).frame();
    return frames;
  });
  const report: string[] = [];
  const play = async (state: string, start?: () => Promise<void>) => {
    await start?.();
    await finish(); // the switch starts a replay too
    await page.evaluate(() => (window as any).found.clear());
    await page.locator('#replay').click();
    const frames = await finish();
    expect(frames, `${state}: frames of the replay`).toBeGreaterThan(30);
    expect(frames, `${state}: the replay ends`).toBeLessThan(3000);
    await page.evaluate(() => { const el = document.querySelector<HTMLCanvasElement>('.stage canvas')!; el.getContext('2d')!.clearRect(0, 0, 0, 0); });
    for (const text of await page.evaluate(() => [...(window as any).found] as string[])) report.push(`${state}: ${text}`);
  };
  await stage.scrollIntoViewIfNeeded();
  await expect(stage).toHaveAttribute('data-playing'); // it starts by itself
  await finish();
  if (await range.count()) for (const end of ['min', 'max'] as const) await play(end, async () => setRange(page, Number(await range.getAttribute(end))));
  await play('off', () => page.locator('#on').click());
  await play('on', () => page.locator('#on').click());
  return report;
};
for (const width of (process.env.WIDTHS ?? '320,1280').split(',').map(Number)) {
  for (const { id, data } of terms.filter((t) => t.id.startsWith('sound/') && t.data.demo)) {
    test(`${data.name}: nothing touches a label while it plays, ${width} px wide`, async ({ page }, info) => {
      test.skip(info.project.name !== 'computer', 'the width is set here');
      test.slow();
      await page.setViewportSize({ width, height: 844 });
      expect(await touched(page, id)).toEqual([]);
    });
  }
}

/** Where a second of the figure lies, as a part of its width: 20 units are empty on each side. */
const place = async (page: Page, second: number, seconds: number) => {
  const W = (await page.locator('.stage').evaluate((el) => el.clientWidth)) < 430 ? 460 : 640;
  return (20 + (second / seconds) * (W - 40)) / W;
};

/** Every yellow bar lies inside the measure, and the first and the last one are next to its ends. */
const fits = async (page: Page, bars: { from: number; to: number }, from: number, to: number, seconds: number, name: string) => {
  const [start, end] = [await place(page, from, seconds), await place(page, to, seconds)];
  expect(bars.from, `${name}: first bar`).toBeGreaterThan(start - 0.003); // the line at each end is 0.003 wide
  expect(bars.from, `${name}: first bar`).toBeLessThan(start + 0.02);
  expect(bars.to, `${name}: last bar`).toBeLessThan(end + 0.003);
  expect(bars.to, `${name}: last bar`).toBeGreaterThan(end - 0.025);
};

test('crossfade marks the same time in both songs, and the measure covers every marked bar', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await open(page, 'sound/crossfade');
  for (const value of [0.5, 1, 1.5, 2, 2.5, 3]) {
    await setRange(page, value);
    for (const [top, bottom] of [[0, 0.5], [0.5, 1]] as const) {
      await fits(page, (await yellow(page, top, bottom))!, 3 - value / 2, 3 + value / 2, 6, `${value} s, ${top ? 'next' : 'first'} song`);
    }
  }
});

test('reverb marks a tail as long as the value, and the measure covers every marked bar', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await open(page, 'sound/reverb');
  for (const value of [0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4]) {
    await setRange(page, value);
    await fits(page, (await yellow(page, 0.55, 1))!, 0.5, 0.5 + value, 5, `${value} s`);
  }
});

test('fade out marks bars as long as the value, and nothing without it', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await open(page, 'sound/fade-out');
  for (let value = 0.5; value <= 4.5; value += 0.5) {
    await setRange(page, value);
    await fits(page, (await yellow(page, 0, 1))!, 4.875 - value, 4.875, 6, `${value} s`);
  }
  await page.locator('#on').click();
  expect(await yellow(page, 0, 1)).toBeUndefined();
});
