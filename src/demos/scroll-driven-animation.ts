import { pageValue } from '../lib/prompt';
import { box, flag } from './lib/shapes';
import { glide, INK, LIGHT_GREY, mix, SUN, timeline } from './lib/shared';
import type { DemoMeta, DemoModule } from './lib/types';
import { appWindow } from './lib/ui';

const MOVE = 1.1, STOP = 0.5; // seconds that the page moves, and that it stands still
export const PLAY = MOVE * 3 + STOP * 2;
const ROWS = 5; // rows of text that fit on the screen
const LINES = ROWS + 10; // rows on the whole page: one more comes in for each 10%
const LONG = [0.9, 0.7, 0.82, 0.5, 0]; // how long each row is, as a part of the page; 0 is the space between two paragraphs

export const meta: DemoMeta = {
  alt: 'A page with a scroll bar. Below the text the coyote walks to a flag. The yellow part of the scroll bar and the yellow way behind the coyote are the same part of the whole.',
  replay: 'Replay',
  toggle: 'Scroll-driven animation',
};

/** How much of the page is scrolled at a moment, from 0 to 1. People scroll down, stop, go halfway back, stop, and go down again. */
export function scrolled(u: number, value: number) {
  const step = MOVE + STOP, down = glide(u, 0, MOVE), back = glide(u, step, MOVE), again = glide(u, step * 2, MOVE);
  return (value / 100) * (down - back / 2 + again / 2);
}

/** How much of his way he has walked, from 0 to 1. */
export const walked = (page: number, on: boolean) => (on ? page : 0);

const scrollText = (value: number, on: boolean) =>
  on
    ? `With ${pageValue(value, { unit: '%' })} of the page scrolled, the coyote has walked ${pageValue(value, { unit: '%' })} of its way. When people scroll back up, it goes back.`
    : `Without it, the coyote still stands at the start when ${pageValue(value, { unit: '%' })} of the page is scrolled.`;

export const create: DemoModule['create'] = (canvas, options) =>
  timeline(canvas, options, {
    slow: 1,
    length: () => PLAY + 0.2,
    rest: () => PLAY,
    say: scrollText,
    draw(pen, u, value, on) {
      const { c, H, small, line, label, px } = pen;
      const page = scrolled(u, value), part = walked(page, on), low = H - 22 - 15 * px;
      const view = appWindow(pen, low), bar = small ? 26 : 30, w = view.w - bar, text = view.h * 0.44, row = text / ROWS;

      c.save();
      c.beginPath();
      c.rect(view.x, view.y + 1, w, text);
      c.clip();
      for (let i = 0; i < LINES; i++) {
        const y = view.y + (i - page * 10) * row + row * 0.5;
        box(pen, { x: view.x + 20, y, w: (w - 40) * LONG[i % LONG.length]!, h: row * 0.42 }, LIGHT_GREY);
      }
      c.restore();

      // The scroll bar: what is above the handle is scrolled.
      const x = view.x + w, handle = (view.h * ROWS) / LINES, top = view.y + page * (view.h - handle);
      if (on) box(pen, { x: x + 1, y: view.y + 1, w: bar - 2, h: top - view.y }, SUN);
      line([[x, view.y], [x, low]], INK);
      box(pen, { x: x + 6, y: top + 5, w: bar - 12, h: handle - 10 }, INK, undefined, 0, 5);

      const ground = low - (small ? 26 : 34), scale = small ? 1.5 : 2, from = view.x + 30 * scale, to = view.x + w - 50 * scale, he = mix(from, to, part);
      line([[view.x, ground], [x, ground]], INK);
      const pole = to + 31 * scale; // a little before his nose, so that he never touches it
      if (part > 0) line([[from, ground], [mix(from, pole, part), ground]], SUN, 5);
      flag(pen, pole, ground, 64 * scale, 18 * scale); // at the end of his way, higher than his ears
      const moves = Math.abs(scrolled(u + 0.01, value) - page) > 1e-4;
      pen.hero(he, ground, on && moves ? 30 : 0, 0, true, INK, part * 6, scale);

      label(`coyote: ${Math.round(part * 100)}%`, view.x, H - 12);
      label(`page: ${Math.round(page * 100)}%`, view.x + view.w, H - 12, { align: 'right' });
    },
  });
