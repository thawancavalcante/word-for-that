import { expect, test } from '@playwright/test';
import { setRange, yellowFrames } from './figure';

test('nothing yellow is drawn at 0 px or with the effect off', async ({ page }) => {
  await page.goto('/game-dev/screen-shake');
  await expect(page.locator('#status')).not.toBeEmpty();
  const replayHasNoYellow = async (button: string) => {
    await page.locator(button).click();
    const { frames, yellow } = await yellowFrames(page);
    expect(frames, button).toBeGreaterThan(10);
    expect(yellow, `the replay after ${button}`).toBe(0);
  };
  expect(await yellowFrames(page), 'the still at the default').toEqual({ frames: 1, yellow: 1 });
  await setRange(page, 0);
  expect(await yellowFrames(page), 'the still at 0 px').toEqual({ frames: 1, yellow: 0 });
  await replayHasNoYellow('#replay');

  await setRange(page, 24); // away from 0, or the switch would prove nothing
  expect(await yellowFrames(page), 'the still at 24 px').toEqual({ frames: 1, yellow: 1 });
  await replayHasNoYellow('#on'); // switching off plays the scene too
  await expect(page.locator('#on')).toHaveAttribute('aria-checked', 'false');
  expect(await yellowFrames(page), 'the still with the effect off').toEqual({ frames: 1, yellow: 0 });
});

test('only the scene inside the figure moves, never the page or the canvas', async ({ page }) => {
  const capture = () => page.locator('.stage canvas').evaluate((el: HTMLCanvasElement) => {
    const small = el.clientWidth < 430;
    const pixels = (x: number, y: number, w: number, h: number) => el.getContext('2d')!.getImageData(x, y, w, h).data.join();
    const edge = Math.round((28 * el.width) / el.clientWidth); // from the canvas to the frame around the scene
    const low = Math.floor(el.height * (small ? 1 - 86 / 340 : 1 - 86 / 400)); // where the frame ends
    const places = ['html', 'body', 'h1', '.fig', '.stage', '.stage canvas'].map((s) => document.querySelector(s)!.getBoundingClientRect());
    return {
      page: JSON.stringify([scrollX, scrollY, places]),
      margin: [pixels(0, 0, el.width, edge), pixels(0, 0, edge, low), pixels(el.width - edge, 0, edge, low)].join(),
      coyote: pixels(edge * 2, edge * 2, Math.floor(el.width * 0.42) - edge * 2, low - edge * 3), // the explosion does not reach him
    };
  });
  await page.clock.install({ time: 0 });
  await page.goto('/game-dev/screen-shake');
  await expect(page.locator('#status')).not.toBeEmpty();
  await page.evaluate(() => document.fonts.ready);
  await page.clock.pauseAt(60_000);
  for (const strength of [24, 0]) {
    await setRange(page, strength);
    await page.locator('#replay').click();
    await page.clock.runFor(350); // the bomb explodes at 400 ms and the shake lasts 300 ms
    const before = await capture();
    let moved = 0;
    for (let i = 0; i < 6; i++) {
      await page.clock.runFor(i ? 40 : 80);
      const now = await capture();
      expect(now.page, 'the page and the canvas').toBe(before.page);
      expect(now.margin === before.margin, 'the figure outside the frame stays').toBe(true);
      if (now.coyote !== before.coyote) moved++;
    }
    expect(moved, `frames with the scene moved at ${strength} px`).toBe(strength ? 6 : 0);
    await page.clock.runFor(200);
    expect((await capture()).coyote === before.coyote, 'the scene is back in its place').toBe(true);
  }
});
