import { expect, test, type Page } from '@playwright/test';
import { scene } from '../../src/demos/bloom';
import { layout } from '../../src/demos/motion-blur';
import { setRange } from './figure';

// The two projects draw the two layouts: 640 wide on the computer, 460 on the phone.
const open = async (page: Page, slug: string) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(`/visual-effects/${slug}`);
  await expect(page.locator('#status')).not.toBeEmpty();
  await page.evaluate(() => document.fonts.ready);
};
const size = (page: Page) => page.locator('.stage').evaluate((el) => {
  const small = el.clientWidth < 430, W = small ? 460 : 640;
  return { small, W, H: small ? 340 : 400, px: W / el.clientWidth };
});

test('the smeared ball is as long as the line says, at every step', async ({ page }, info) => {
  await open(page, 'motion-blur');
  const { small, W, H } = await size(page), { r, gap, balls } = layout(small);
  expect(small).toBe(info.project.name === 'phone');
  /** Opacity along the path, from the canvas, with the place in the units of the figure. */
  const path = () => page.locator('.stage canvas').evaluate((el: HTMLCanvasElement, [W, y]) => {
    const { data } = el.getContext('2d')!.getImageData(0, Math.round((y! * el.width) / W!), el.width, 1);
    return Array.from({ length: el.width }, (_, i) => ({ x: ((i + 0.5) * W!) / el.width, a: data[i * 4 + 3]! / 255, yellow: data[i * 4]! - data[i * 4 + 2]! > 40 }));
  }, [W, H * 0.4]);
  let before = 0;
  for (let v = 0; v <= 100; v += 10) {
    await setRange(page, v);
    const dots = await path();
    const length = balls[0]! + r - dots.find((d) => d.a > 0.02)!.x - 2 * r; // what the first ball shows beyond its own width
    expect(Math.abs(length / gap - v / 100), `${v}%`).toBeLessThan(0.02);
    if (v) {
      expect(length - before, `${v}% is longer than ${v - 10}%`).toBeGreaterThan(0.07 * gap);
      expect(dots.some((d) => d.a > 0.9 && !d.yellow && Math.abs(d.x - balls[0]!) < r - 3), 'no black ball').toBe(false);
    }
    before = length;
    const lowest = Math.min(...dots.filter((d) => d.x > balls[0]! && d.x < balls[3]! - r).map((d) => d.a));
    if (v === 100) expect(lowest, 'no gaps at 100%').toBeGreaterThan(0.97);
    else expect(lowest, `a gap at ${v}%`).toBeLessThan(0.75);
    if (v === 10) {
      const seen = dots.filter((d) => d.a > 0.2 && d.x < balls[0]! - r).length / (await page.evaluate(() => devicePixelRatio));
      expect(seen, 'screen pixels past the place of a sharp ball at 10%').toBeGreaterThan(4);
    }
  }
});

test('the light at the coyote is the same in both layouts, and strong from the value where the line says so', async ({ page }) => {
  await open(page, 'bloom');
  const { W, H, px } = await size(page), { lamp, eye } = scene(W, H, px);
  for (let v = 0; v <= 100; v += 10) {
    await setRange(page, v);
    // Beside the ear, in the empty dark straight below the lamp. Compared by its place, because the ear is near.
    const yellow = await page.locator('.stage canvas').evaluate((el: HTMLCanvasElement, [x, y]) => {
      const [r, , b] = el.getContext('2d')!.getImageData(Math.round(x! * el.width), Math.round(y! * el.height), 1, 1).data;
      return r! - b!;
    }, [(lamp.x - 14) / W, eye / H]);
    const strong = yellow >= 48;
    expect(strong, `${yellow} at ${v}%`).toBe(v >= 80);
    expect((await page.locator('#status').textContent())!.includes('washes over')).toBe(strong);
  }
});

test('the still shows exactly as many sparks as the control says, and most stand alone', async ({ page }) => {
  await page.addInitScript(() => {
    const w = window as any, pen = CanvasRenderingContext2D.prototype, { arc, fill, clearRect } = pen;
    let last: number[] = [];
    w.sparks = [];
    pen.clearRect = function (...a) { w.sparks = []; return clearRect.apply(this, a); };
    pen.arc = function (...a) { last = a.slice(0, 3) as number[]; return arc.apply(this, a); };
    pen.fill = function (...a: any) { if (this.fillStyle === '#ffc629') w.sparks.push(last); return fill.apply(this, a); };
  });
  await open(page, 'particles');
  for (const count of [5, 40, 100, 150]) {
    await setRange(page, count);
    const sparks: [number, number, number][] = await page.evaluate(() => (window as any).sparks);
    expect(sparks).toHaveLength(count);
    const alone = sparks.filter(([x, y, r], i) => sparks.every(([a, b, s], k) => k === i || Math.hypot(x - a, y - b) > r + s)).length;
    expect(alone / count, `${alone} of ${count} touch no other`).toBeGreaterThan(0.7);
  }
});
