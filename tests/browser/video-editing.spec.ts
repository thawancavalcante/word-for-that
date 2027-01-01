import { expect, test, type Page } from '@playwright/test';
import { picture, setRange } from './figure';

const open = async (page: Page, slug: string) => {
  await page.goto(`/video-editing/${slug}`);
  await expect(page.locator('#status')).not.toBeEmpty();
  await page.evaluate(() => document.fonts.ready);
};

for (const [slug, values] of [
  ['j-cut', Array.from({ length: 19 }, (_, i) => Number((0.2 + i * 0.1).toFixed(1)))],
  ['l-cut', Array.from({ length: 19 }, (_, i) => Number((0.2 + i * 0.1).toFixed(1)))],
  ['jump-cut', [0.2, 0.4, 0.6, 0.8, 1]],
  ['close-up', [30, 40, 50, 60, 70, 80, 90, 100]],
  ['frame-rate', [6, 12, 18, 24, 30, 36, 42, 48, 54, 60]],
  ['speed-ramp', [10, 20, 30, 40, 50, 60, 70, 80, 90]],
  ['cross-dissolve', [0.5, 1, 1.5, 2, 2.5, 3]],
  ['dutch-angle', [5, 10, 15, 20, 25, 30, 35, 40, 45]],
  ['color-grading', [0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100]],
] as [string, number[]][]) {
  test(`every step of the ${slug} control changes the figure`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await open(page, slug);
    const seen = new Set<string>();
    for (const value of values) {
      await setRange(page, value);
      seen.add(await picture(page));
    }
    expect(seen.size).toBe(values.length);
  });
}

test('the J-cut makes sound only from the button, and stops it when the control moves', async ({ page }) => {
  await page.addInitScript(() => {
    const Real = window.AudioContext;
    (window as any).made = [];
    window.AudioContext = class extends Real {
      constructor() { super(); (window as any).made.push(this); }
    };
  });
  await open(page, 'j-cut');
  const stage = page.locator('.stage');
  const states = () => page.evaluate(() => (window as any).made.map((ac: AudioContext) => ac.state));
  await stage.scrollIntoViewIfNeeded();
  await expect(stage, 'the figure starts by itself').toHaveAttribute('data-playing');
  await page.locator('#on').click();
  await page.locator('#on').click();
  await expect(stage).toHaveAttribute('data-playing');
  expect(await states()).toEqual([]);
  await page.locator('#replay').click();
  expect(await states()).toHaveLength(1);
  await setRange(page, 1.2);
  await expect(stage).not.toHaveAttribute('data-playing');
  await expect.poll(states, { timeout: 2000 }).toEqual(['closed']);
});

/** Presses the button of a figure and renders what it plays. Returns the highest sample of every 50 ms, from the start of the figure. */
const heard = async (page: Page, slug: string, on: boolean) => {
  await page.addInitScript(() => {
    let seed = 1; // the noise is made of random numbers: here they are the same in every run
    Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    window.AudioContext = class extends OfflineAudioContext {
      constructor() { super(1, 48_000 * 7, 48_000); (window as any).made = this; }
      close() { return Promise.resolve(); }
    } as unknown as typeof AudioContext;
  });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await open(page, slug);
  if (!on) await page.locator('#on').click();
  return page.evaluate(async () => {
    document.querySelector<HTMLButtonElement>('#replay')!.click();
    const samples = (await (window as any).made.startRendering()).getChannelData(0) as Float32Array;
    return Array.from({ length: 138 }, (_, i) => samples.subarray(2400 * (i + 1), 2400 * (i + 2)).reduce((top, x) => Math.max(top, Math.abs(x)), 0));
  });
};
const top = (list: number[]) => Math.max(...list);

test('the smash cut plays a soft sound until 2 s, and at once a much louder one', async ({ page }) => {
  const peaks = await heard(page, 'smash-cut', true), quiet = top(peaks.slice(0, 39));
  expect(top(peaks.slice(0, 10)), 'the soft sound can be heard').toBeGreaterThan(0.005);
  expect(peaks[40]! / quiet, 'the first 50 ms after the cut').toBeGreaterThan(4);
  expect(top(peaks)).toBeLessThan(0.6);
  expect(top(peaks.slice(81)), 'nothing after the end').toBeLessThan(0.001);
});
test('without the smash cut the sound gets louder little by little', async ({ page }) => {
  const peaks = await heard(page, 'smash-cut', false), second = [0, 20, 40, 60].map((n) => top(peaks.slice(n, n + 20)));
  expect(second[1]).toBeGreaterThan(second[0]!);
  expect(second[2]).toBeGreaterThan(second[1]!);
  expect(peaks[40]! / top(peaks.slice(35, 39)), 'no hit at 2 s').toBeLessThan(2);
});
test('the voice under the B-roll is the same with and without it, and never stops', async ({ page, context }) => {
  const [on, off] = [await heard(page, 'b-roll', true), await heard(await context.newPage(), 'b-roll', false)];
  expect(on).toEqual(off);
  for (let i = 0; i < 118; i += 2) expect(top(on.slice(i, i + 2)), `at ${i / 20} s`).toBeGreaterThan(0.01);
});

for (const [hz, fps] of [[30, 6], [30, 60], [60, 24], [60, 60], [144, 24], [144, 60]] as const) {
  test(`the replay shows ${fps} pictures each second on a screen of ${hz} Hz`, async ({ page }) => {
    await page.addInitScript(() => { // a screen that draws only when the test says so
      let now = 0, id = 0, waiting = new Map<number, FrameRequestCallback>();
      performance.now = () => now;
      window.requestAnimationFrame = (call) => { waiting.set(++id, call); return id; };
      window.cancelAnimationFrame = (n) => { waiting.delete(n); };
      (window as any).drawAfter = (ms: number) => { now += ms; const calls = waiting; waiting = new Map(); calls.forEach((call) => call(now)); };
    });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await open(page, 'frame-rate');
    await setRange(page, fps);
    const { pictures, seconds } = await page.evaluate((hz) => {
      const canvas = document.querySelector<HTMLCanvasElement>('.stage canvas')!, stage = document.querySelector<HTMLElement>('.stage')!;
      const look = () => new Uint32Array(canvas.getContext('2d')!.getImageData(0, 0, canvas.width, canvas.height).data.buffer);
      document.querySelector<HTMLButtonElement>('#replay')!.click();
      let before: Uint32Array | undefined, pictures = 0, draws = 0;
      while ('playing' in stage.dataset && draws < 1000) {
        (window as any).drawAfter(1000 / hz);
        draws++;
        const now = look();
        if (!before || now.some((dot, i) => dot !== before![i])) pictures++;
        before = now;
      }
      return { pictures, seconds: draws / hz };
    }, hz);
    expect(pictures, `${fps} pictures each second`).toBe(fps);
    expect(seconds, 'the same time at every value').toBeCloseTo(3, 1);
  });
}
