import { pointer, pointerAt, pressPoint } from './lib/pointer';
import { box, markedBox } from './lib/shapes';
import { glide, GREY, INK, LIGHT_GREY, timeline } from './lib/shared';
import { readable } from './lib/text';
import type { DemoMeta, DemoModule } from './lib/types';
import { appWindow, button, buttonSize, greyLines, scrollBar } from './lib/ui';

const START = 0.4; // seconds until the page moves
const SCROLL = 1.5; // seconds the page moves
export const REACH = 2.8; // seconds until the pointer is where the menu button was at the start
const END = 3.1;
const ROWS = 14;
export const AWAY = 4.75; // rows the page moves. A row is as high as the bar

export const meta: DemoMeta = {
  alt: 'A long page moves up in a small window. The top bar with the menu button stays in its place, and the rows pass under it.',
  replay: 'Replay',
  toggle: 'Sticky header',
};

/** How many rows the page has moved at second u. */
export const scrolled = (u: number) => AWAY * glide(u, START, SCROLL);

/** How far the bar is above its first place, in rows. */
export const barAway = (u: number, on: boolean) => (on ? 0 : scrolled(u));

export const stickyText = (on: boolean) =>
  on
    ? 'You are far down the page, and the menu is still one click away.'
    : 'Without it, the bar left with the top of the page. To open the menu, you scroll back up.';

export const create: DemoModule['create'] = (canvas, options) =>
  timeline(canvas, options, {
    slow: 1,
    length: () => END,
    rest: () => END,
    say: (_, on) => stickyText(on),
    draw(pen, u, _, on) {
      const { c, H, px, line, label } = pen;
      const page = appWindow(pen, H - 20), size = readable(px), unit = size * px;
      const row = unit * 2 + 18, side = 22, w = page.w - side, left = page.x + 20;
      const menu = { ...buttonSize(pen, 'Menu', size), x: 0, y: page.y + 9 };
      menu.x = page.x + w - 24 - menu.w;

      c.save();
      c.beginPath();
      c.rect(page.x + 1, page.y + 1, page.w - 2, page.h - 2);
      c.clip();
      for (let i = 0; i < ROWS; i++) {
        const middle = page.y + row * (i + 1.5 - scrolled(u));
        if (middle - unit < page.y || middle + unit > page.y + page.h) continue; // the window never cuts a row
        label(`${i + 1}`, left + unit * 0.6, middle + unit * 0.35, { size, align: 'center' });
        greyLines(pen, { x: left + unit * 1.8, y: middle - 11, w: w * (pen.small ? 0.42 : 0.6), h: 22 }, [i % 2 ? 0.8 : 1, i % 3 ? 0.65 : 0.5], 8);
      }
      const y = page.y - barAway(u, on) * row;
      const bar = { x: page.x + 2, y: y + 2, w: w - 3, h: row - 2 };
      if (on) markedBox(pen, bar);
      else {
        box(pen, bar, '#fff');
        line([[page.x, y + row], [page.x + w, y + row]], INK);
      }
      box(pen, { x: left, y: y + row / 2 - 8, w: w * 0.3, h: 16 }, LIGHT_GREY);
      button(pen, 'Menu', size, { ...menu, y: y + 9 }, on && u >= REACH);
      c.restore();

      // The scroll bar: where the page was, and where it is now.
      scrollBar(pen, page, side, 0.62 * (scrolled(u) / AWAY));

      if (!on && u >= REACH) {
        c.setLineDash([5, 5]);
        box(pen, menu, '#fff', GREY, 2, 4);
        c.setLineDash([]);
        label('?', menu.x + menu.w / 2, menu.y + menu.h / 2 + unit * 0.42, { size: size * 1.2, align: 'center' });
      }
      const tip = pointerAt(u, { x: page.x + w * 0.72, y: page.y + page.h * 0.7 }, [{ at: REACH, ...pressPoint(menu) }]);
      pointer(pen, tip.x, tip.y, [{ ...menu, y: y + 9 }]);
    },
  });
