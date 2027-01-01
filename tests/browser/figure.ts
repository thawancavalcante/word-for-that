import type { Page } from '@playwright/test';

export const setRange = (page: Page, value: number) =>
  page.locator('#value').evaluate((el: HTMLInputElement, v) => { el.value = String(v); el.dispatchEvent(new Event('input', { bubbles: true })); }, value);

/** Every pixel of the figure. Compare to a boolean, because a failed comparison would print it all. */
export const picture = (page: Page) => page.locator('.stage canvas').evaluate((el: HTMLCanvasElement) => el.toDataURL());

/** Frames with a yellow pixel, from now until the replay ends. When nothing plays, that is one frame. */
export const yellowFrames = (page: Page) => page.evaluate(async () => {
  const canvas = document.querySelector<HTMLCanvasElement>('.stage canvas')!;
  const stage = document.querySelector<HTMLElement>('.stage')!;
  let frames = 0, yellow = 0;
  do {
    const { data } = canvas.getContext('2d')!.getImageData(0, 0, canvas.width, canvas.height);
    frames++;
    for (let i = 0; i < data.length; i += 4) {
      if (data[i + 3]! > 20 && data[i]! - data[i + 2]! > 40) { yellow++; break; } // everything else is grey
    }
    await new Promise(requestAnimationFrame);
  } while ('playing' in stage.dataset);
  return { frames, yellow };
});
