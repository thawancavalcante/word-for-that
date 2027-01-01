import { expect, test } from '@playwright/test';

test('while the slice of the camera opens, its label says the angle that is drawn', async ({ page }) => {
  await page.addInitScript(() => {
    const w = window as any, pen = CanvasRenderingContext2D.prototype, { arc, fillText } = pen;
    let drawn = 0;
    w.labels = [];
    pen.arc = function (...a) { if (a[2] > 100 && a[4] > a[3]) drawn = ((a[4] - a[3]) * 180) / Math.PI; return arc.apply(this, a); }; // the slice, not the half circle of the world. At 0° there is none, so each label starts the next count at 0
    pen.fillText = function (...a) { if (a[0].startsWith('camera: ')) { w.labels.push({ text: a[0], drawn }); drawn = 0; } return fillText.apply(this, a); };
  });
  await page.goto('/game-dev/field-of-view');
  await expect(page.locator('#status')).not.toBeEmpty();
  await expect(page.locator('[data-playing]')).toHaveCount(0);
  await page.evaluate(() => { (window as any).labels = []; });
  await page.locator('#replay').click();
  await expect(page.locator('[data-playing]')).toHaveCount(0);
  const labels: { text: string; drawn: number }[] = await page.evaluate(() => (window as any).labels);
  for (const { text, drawn } of labels) expect(text).toBe(`camera: ${Math.round(drawn)}°`);
  expect(new Set(labels.map(({ text }) => text)).size, 'angles on the way').toBeGreaterThan(5);
  expect(labels.at(-1)!.text).toBe('camera: 70°');
});
