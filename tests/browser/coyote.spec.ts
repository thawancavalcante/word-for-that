import { expect, test, type Page } from '@playwright/test';
import { yellowFrames } from './figure';

test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/game-dev/coyote-time');
  await expect(page.locator('#status')).toContainText('120 ms');
});

test('plays with the keyboard', async ({ page }, info) => {
  test.skip(info.project.name === 'phone', 'keyboard');
  const stage = page.locator('.stage');
  await stage.focus();
  const before = await page.evaluate(() => scrollY);
  await page.keyboard.down('ArrowRight');
  await page.waitForTimeout(260);
  await expect(stage).toHaveAttribute('data-playing');
  await page.keyboard.press('Space');
  await expect(page.locator('#status')).toContainText(/Jumped|Pressed/);
  await page.keyboard.up('ArrowRight');
  expect(await page.evaluate(() => scrollY)).toBe(before);
  await page.keyboard.press('Tab');
  await expect(stage).not.toBeFocused();
  await expect(stage).not.toHaveAttribute('data-playing');
});

test('plays with two fingers', async ({ page, context }, info) => {
  test.skip(info.project.name === 'computer', 'touch');
  await page.locator('[data-pad=r]').scrollIntoViewIfNeeded();
  const at = async (pad: string, id: number) => {
    const box = (await page.locator(`[data-pad=${pad}]`).boundingBox())!;
    return { x: box.x + box.width / 2, y: box.y + box.height / 2, id };
  };
  const cdp = await context.newCDPSession(page);
  const run = await at('r', 1);
  const jump = await at('j', 2);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [run] });
  await page.waitForTimeout(260);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [run, jump] });
  await expect(page.locator('#status')).toContainText(/Jumped|Pressed/);
  await expect(page.locator('[data-pad=r]')).toHaveClass(/down/);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await expect(page.locator('[data-pad=r]')).not.toHaveClass(/down/);
});

test('switched off, the figure and the text show only the fall', async ({ page }) => {
  expect(await yellowFrames(page), 'yellow while the effect is on').toEqual({ frames: 1, yellow: 1 });
  await page.locator('#on').click();
  await page.locator('h1').click(); // leaves the figure
  expect(await yellowFrames(page), 'the still').toEqual({ frames: 1, yellow: 0 });
  await page.locator('#replay').click();
  await expect(page.locator('#status')).toHaveText('Without coyote time, a jump pressed 90 ms after the ledge is ignored, so the coyote falls. Shown slower than real life.');
  const { frames, yellow } = await yellowFrames(page);
  expect(frames).toBeGreaterThan(20);
  expect(yellow, 'the replay').toBe(0);
});

test('Tab goes from the figure to the switch, past the on-screen buttons', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 }); // narrow enough to show them
  await expect(page.locator('.pads')).toBeVisible();
  await page.locator('.stage').focus();
  await page.keyboard.press('Tab');
  await expect(page.locator('#on')).toBeFocused();
});

/** True when the picture stays the same for longer than one run, fall and restart. */
const standsStill = (page: Page) => page.evaluate(async () => {
  const canvas = document.querySelector<HTMLCanvasElement>('.stage canvas')!;
  const first = canvas.toDataURL();
  for (let i = 0; i < 18; i++) {
    await new Promise((done) => setTimeout(done, 100));
    if (canvas.toDataURL() !== first) return false;
  }
  return true;
});
const leavePage = () => dispatchEvent(new PageTransitionEvent('pagehide', { persisted: true }));

test('Escape, leaving the figure and leaving the page all let go of a held key', async ({ page }, info) => {
  test.skip(info.project.name === 'phone', 'keyboard');
  const stage = page.locator('.stage');
  const ways = [() => page.keyboard.press('Escape'), () => page.locator('h1').click(), () => page.evaluate(leavePage)];
  for (const leave of ways) {
    await stage.focus();
    await page.keyboard.down('ArrowRight');
    await expect(stage).toHaveAttribute('data-playing');
    await leave();
    await expect(stage).not.toHaveAttribute('data-playing');
    await expect(page.locator('#status')).toContainText('Same late jump');
    await stage.focus();
    await page.keyboard.press('ArrowLeft'); // plays again, with the right arrow still down
    await expect(stage).toHaveAttribute('data-playing');
    await page.waitForTimeout(150);
    expect(await standsStill(page)).toBe(true);
    await page.keyboard.up('ArrowRight');
    await page.keyboard.press('Escape');
  }
});

test('arrows and Space do not scroll the page while the figure has focus', async ({ page }, info) => {
  test.skip(info.project.name === 'phone', 'keyboard');
  await page.setViewportSize({ width: 1280, height: 400 });
  await page.locator('.stage').focus();
  const before = await page.evaluate(() => scrollY);
  for (const key of ['ArrowDown', 'ArrowDown', 'ArrowUp', 'Space']) await page.keyboard.press(key);
  await page.waitForTimeout(300);
  expect(await page.evaluate(() => scrollY)).toBe(before);
  await page.keyboard.press('Escape');
  await page.keyboard.press('ArrowDown'); // the same key scrolls once the figure is left
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(before);
});

test('a cancelled touch lets go of the pad', async ({ page, context }, info) => {
  test.skip(info.project.name === 'computer', 'touch');
  const pad = page.locator('[data-pad=l]');
  await pad.scrollIntoViewIfNeeded();
  const box = (await pad.boundingBox())!;
  const cdp = await context.newCDPSession(page);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: box.x + box.width / 2, y: box.y + box.height / 2, id: 1 }] });
  await expect(pad).toHaveClass(/down/);
  await expect(page.locator('.stage')).toHaveAttribute('data-playing');
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchCancel', touchPoints: [] });
  await expect(pad).not.toHaveClass(/down/);
  await page.waitForTimeout(150);
  expect(await standsStill(page)).toBe(true);

  // Keys take over from the pads, so leaving the figure ends play mode again.
  await page.locator('.stage').focus();
  await page.keyboard.press('ArrowLeft');
  await page.keyboard.press('Tab');
  await expect(page.locator('.stage')).not.toHaveAttribute('data-playing');
});

test('the control shows its still when moved while the effect is off, and keeps play mode', async ({ page }, info) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.reload();
  const stage = page.locator('.stage');
  const status = page.locator('#status');
  await expect(status).not.toBeEmpty();
  await page.locator('#on').click();
  await expect(stage).toHaveAttribute('data-playing');
  await expect(status).toHaveText('Without coyote time, a jump pressed 90 ms after the ledge is ignored, so the coyote falls. Shown slower than real life.');
  await page.locator('#value').focus();
  await page.keyboard.press('ArrowRight');
  await expect(stage).not.toHaveAttribute('data-playing', { timeout: 500 }); // a replay also ends by itself, seconds later
  await expect(status).toContainText('A 130 ms window catches it.');

  if (info.project.name === 'computer') return;
  await page.locator('[data-pad=l]').tap();
  await page.locator('#on').tap();
  await expect(status).toContainText('Coyote time is off.');
  await page.locator('#value').focus();
  await page.keyboard.press('ArrowRight');
  await expect(status).toHaveText('Coyote time is on: 140 ms.');
  await expect(stage).toHaveAttribute('data-playing');
});

test('a pad held with the mouse keeps running while the figure has focus, and Escape still leaves', async ({ page }, info) => {
  test.skip(info.project.name === 'phone', 'mouse');
  await page.setViewportSize({ width: 390, height: 844 }); // narrow enough to show the pads
  const stage = page.locator('.stage');
  const pad = page.locator('[data-pad=r]');
  await stage.click();
  await expect(stage).toBeFocused();
  await pad.hover();
  await page.mouse.down();
  await page.waitForTimeout(200);
  await expect(pad).toHaveClass(/down/);
  await expect(stage).toBeFocused();
  expect(await standsStill(page)).toBe(false);
  await page.mouse.up();
  await expect(pad).not.toHaveClass(/down/);
  await page.keyboard.press('Escape');
  await expect(stage).not.toHaveAttribute('data-playing');
});

test('crossing the 430 px width while playing changes the level and keeps him under control', async ({ page, context }, info) => {
  test.setTimeout(30_000); // plays through both levels, about 10 seconds
  const stage = page.locator('.stage');
  const phone = info.project.name === 'phone';
  const shape = () => page.locator('.stage canvas').evaluate((el: HTMLCanvasElement) => el.width / el.height);
  const wide = () => expect.poll(shape).toBeCloseTo(640 / 400, 1);
  const narrow = () => expect.poll(shape).toBeCloseTo(460 / 340, 1);
  const resize = (width: number) => page.setViewportSize({ width, height: 844 });

  // Left, because he runs in place at the wall. To the right he would fall and start again.
  const cdp = phone ? await context.newCDPSession(page) : null;
  const pad = page.locator('[data-pad=l]');
  const hold = async () => {
    if (!cdp) return page.keyboard.down('ArrowLeft');
    await pad.scrollIntoViewIfNeeded();
    const box = (await pad.boundingBox())!;
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: box.x + box.width / 2, y: box.y + box.height / 2, id: 1 }] });
  };
  const letGo = () => (cdp ? cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }) : page.keyboard.up('ArrowLeft'));

  await resize(600);
  await wide();
  if (!phone) await stage.focus();
  for (const [width, level] of [[390, narrow], [600, wide]] as const) {
    await hold();
    await expect(stage).toHaveAttribute('data-playing');
    await resize(width);
    await level();
    await expect(stage).toHaveAttribute('data-playing');
    expect(await standsStill(page), 'still runs while held').toBe(false);
    await letGo();
    await page.waitForTimeout(150);
    expect(await standsStill(page), 'stops when let go').toBe(true);
    await hold();
    await page.waitForTimeout(100);
    expect(await standsStill(page), 'can be moved again').toBe(false);
    await letGo();
    await page.waitForTimeout(150);
    expect(await standsStill(page)).toBe(true);
  }
});
