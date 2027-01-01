import { expect, test, type Page } from '@playwright/test';

const errors: string[] = [];
const SOON = { timeout: 2000 }; // the sound also closes by itself when the figure ends, after 4 seconds
const states = (page: Page) => page.evaluate(() => (window as any).made.map((ac: AudioContext) => ac.state));

test.beforeEach(async ({ page }) => {
  errors.length = 0;
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.addInitScript(() => {
    const Real = window.AudioContext;
    (window as any).made = [];
    window.AudioContext = class extends Real {
      closes = 0;
      constructor() { super(); (window as any).made.push(this); }
      close() { this.closes++; return super.close(); }
    };
  });
  await page.goto('/sound/ducking');
  await expect(page.locator('#status')).not.toBeEmpty();
});
test.afterEach(() => expect(errors).toEqual([]));

test('sound starts only from the button and stops when the control moves', async ({ page }) => {
  const stage = page.locator('.stage');
  await stage.scrollIntoViewIfNeeded();
  await expect(stage, 'the figure starts by itself').toHaveAttribute('data-playing');
  await page.locator('#value').focus();
  await page.keyboard.press('ArrowRight');
  await expect(stage, 'the control ends it').not.toHaveAttribute('data-playing');
  await page.locator('#on').click();
  await page.locator('#on').click();
  await expect(stage).toHaveAttribute('data-playing');
  expect(await page.evaluate(() => (window as any).made.length)).toBe(0);
  await page.locator('#replay').click();
  expect(await page.evaluate(() => (window as any).made.length)).toBe(1);
  await page.locator('#value').focus();
  await page.keyboard.press('ArrowRight');
  await expect.poll(() => page.evaluate(() => (window as any).made[0].state), SOON).toBe('closed');
});

test('a second replay replaces the sound, and leaving the page closes it', async ({ page }) => {
  await page.locator('#replay').click();
  await page.locator('#replay').click();
  await expect.poll(() => states(page), SOON).toEqual(['closed', 'running']);
  // Twice: after Back, the browser can restore this same document and leave it again.
  for (let i = 0; i < 2; i++) await page.evaluate(() => dispatchEvent(new PageTransitionEvent('pagehide', { persisted: true })));
  await expect.poll(() => states(page), SOON).toEqual(['closed', 'closed']);
});

test('the sound fades before it closes, also when stopped again, and closes at once only when the page is hidden', async ({ page }) => {
  // In one task, so that no timer can run in between.
  const closed = await page.evaluate(() => {
    const made = (window as any).made as (AudioContext & { closes: number })[];
    const replay = document.querySelector<HTMLButtonElement>('#replay')!;
    const closes = () => made.map((ac) => ac.closes);
    const steps: number[][] = [];
    replay.click();
    replay.click();
    steps.push(closes());
    replay.click();
    steps.push(closes());
    dispatchEvent(new PageTransitionEvent('pagehide', { persisted: true }));
    steps.push(closes());
    Object.defineProperty(document, 'hidden', { value: true, configurable: true });
    document.dispatchEvent(new Event('visibilitychange'));
    steps.push(closes());
    return steps;
  });
  expect(closed).toEqual([[0, 0], [0, 0, 0], [0, 0, 0], [1, 1, 1]]);
  await page.waitForTimeout(200); // the timers of the fades must not close anything twice
  expect(await page.evaluate(() => (window as any).made.map((ac: any) => ac.closes))).toEqual([1, 1, 1]);
});

test('moving the control while switched off stops twice, and the sound still fades', async ({ page }) => {
  await page.locator('#on').click();
  const closes = () => page.evaluate(() => (window as any).made.map((ac: any) => ac.closes));
  const atOnce = await page.evaluate(() => {
    const range = document.querySelector<HTMLInputElement>('#value')!;
    document.querySelector<HTMLButtonElement>('#replay')!.click();
    for (let i = 0; i < 3; i++) range.dispatchEvent(new Event('input', { bubbles: true })); // the first one also switches it on
    return (window as any).made.map((ac: any) => ac.closes);
  });
  expect(atOnce).toEqual([0]);
  await expect.poll(closes, SOON).toEqual([1]);
  await page.waitForTimeout(200);
  expect(await closes()).toEqual([1]);
});

test('yellow marks the music only while it is lower, and the voice stays black', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/sound/ducking');
  await expect(page.locator('#status')).not.toBeEmpty();
  /** Seconds of the figure, 4 from left to right, where each row has its first and last yellow pixel. */
  const yellow = () => page.locator('.stage canvas').evaluate((el: HTMLCanvasElement) => {
    const { data, width, height } = el.getContext('2d')!.getImageData(0, 0, el.width, el.height);
    const rows = { voice: [] as number[], music: [] as number[] };
    for (let i = 0; i < data.length; i += 4) {
      if (data[i + 3]! < 200 || data[i]! - data[i + 2]! < 100) continue;
      const x = (i / 4) % width, y = Math.floor(i / 4 / width);
      rows[y < height / 2 ? 'voice' : 'music'].push((x / width) * 4);
    }
    const ends = (list: number[]) => (list.length ? [list.reduce((a, b) => Math.min(a, b)), list.reduce((a, b) => Math.max(a, b))] : []);
    return { voice: ends(rows.voice), music: ends(rows.music) };
  });
  const { voice, music } = await yellow();
  expect(voice).toEqual([]);
  expect(music[0]).toBeGreaterThan(1.1);
  expect(music[0]).toBeLessThan(1.25); // a bar and its gap take up to 0.1 s
  expect(music[1]).toBeGreaterThan(3.05);
  expect(music[1]).toBeLessThan(3.3);
  await page.locator('#on').click();
  expect(await yellow()).toEqual({ voice: [], music: [] });
});
