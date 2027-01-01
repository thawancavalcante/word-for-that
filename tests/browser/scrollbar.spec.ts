import { expect, test } from '@playwright/test';

test.use({ launchOptions: { ignoreDefaultArgs: ['--hide-scrollbars'] } }); // a scroll bar that takes space, as on Windows

test('beside a scroll bar, the lines of the side list and the yellow band end at the border', async ({ page }, info) => {
  test.skip(info.project.name === 'phone', 'the list does not scroll there');
  const list = page.locator('.words');
  await page.setViewportSize({ width: 1280, height: 480 });
  await page.goto('/game-dev/hit-stop');
  await page.evaluate(() => document.fonts.ready);
  const border = await page.locator('.index').evaluate((el) => el.getBoundingClientRect().right - 1);
  const { bar, top, bottom } = await list.evaluate((el) => ({ bar: (el as HTMLElement).offsetWidth - el.clientWidth, top: el.getBoundingClientRect().top, bottom: el.getBoundingClientRect().bottom }));
  expect(bar, 'the test needs a scroll bar that takes space').toBeGreaterThan(5);
  /** Whether a line is drawn at this height, over the last 10 px before the border and over the scroll bar after it. */
  const line = async (y: number) => {
    const png = await page.screenshot({ clip: { x: border - 10, y: Math.round(y), width: 11 + bar, height: 1 } });
    const dark = await page.evaluate(async (src) => {
      const image = new Image(), pen = document.createElement('canvas').getContext('2d')!;
      image.src = src;
      await image.decode();
      pen.drawImage(image, 0, 0);
      return [...pen.getImageData(0, 0, image.width, 1).data].filter((_, i) => i % 4 === 0).map((v) => v < 90);
    }, `data:image/png;base64,${png.toString('base64')}`);
    return { before: dark.slice(0, 10).every(Boolean), after: dark.slice(11).some(Boolean) };
  };
  for (const [scroll, above, below] of [[0, false, true], [60, true, true], [5000, true, false]] as const) {
    await list.evaluate((el, y) => { el.scrollTop = y; }, scroll);
    await expect.poll(async () => [await line(top), await line(bottom - 1)], `scrolled by ${scroll}`).toEqual([{ before: above, after: false }, { before: below, after: false }]);
  }
  for (const height of [480, 2000]) { // with and without something to scroll
    await page.setViewportSize({ width: 1280, height });
    expect(await list.locator('[aria-current]').evaluate((el) => el.getBoundingClientRect().right), `${height}`).toBeCloseTo(border, 0);
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
});
