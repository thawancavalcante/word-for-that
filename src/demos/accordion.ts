import { arrow } from './lib/arrow';
import { clickMark, pointer, pointerAt, pressPoint } from './lib/pointer';
import { markedBox, type Box } from './lib/shapes';
import { glide, INK, timeline, type Pen } from './lib/shared';
import { readable } from './lib/text';
import type { DemoMeta, DemoModule } from './lib/types';
import { appWindow, greyLines, scrollBar } from './lib/ui';

export const CLICK = 1; // seconds until the title is clicked
const OPENS = 0.5; // seconds the text takes to open
const END = 2.2;
const TITLES = ['Price', 'Delivery', 'Returns', 'Contact'];
export const WANTED = 1; // the title that the person looks for

export const meta: DemoMeta = {
  alt: 'Four titles in a small app window: Price, Delivery, Returns and Contact. A click on Delivery opens its text under it, and the two titles below move down.',
  replay: 'Replay',
  toggle: 'Accordion',
};

/** The top of each title and the text that is open under the wanted one, at second u. The list fills the page when that text is open. */
export function rows(page: Box, high: number, u: number) {
  const text = (page.h - high * TITLES.length) * glide(u, CLICK, OPENS);
  return { text, tops: TITLES.map((_, i) => page.y + i * high + (i > WANTED ? text : 0)) };
}

/** Without the accordion: how far the page has moved, in heights of the page. The text of each title is one page long. */
export const scrolled = (u: number) => 0.6 * glide(u, 0.4, 1.4);

export const accordionText = (on: boolean) =>
  on
    ? 'You click Delivery, and its text opens under it. The titles below move down.'
    : 'Without it, all the text is open, and you scroll through it to find Delivery.';

/** The small arrow of a title: down when it is closed, up when it is open. */
function chevron({ line }: Pen, x: number, y: number, open: boolean) {
  const k = open ? -4 : 4;
  line([[x - 8, y - k], [x, y + k], [x + 8, y - k]], INK, 2.4);
}

export const create: DemoModule['create'] = (canvas, options) =>
  timeline(canvas, options, {
    slow: 1,
    length: () => END,
    rest: () => END,
    say: (_, on) => accordionText(on),
    draw(pen, u, _, on) {
      const { H, px, line, label } = pen;
      const page = appWindow(pen, H - 20), size = readable(px, 15), unit = size * px, high = Math.max(unit * 1.8, 42);
      const x = page.x + 20, side = 22;
      const title = (i: number, y: number) => label(TITLES[i]!, x, y + high / 2 + unit * 0.35, { size });
      const start = { x: page.x + page.w * 0.5, y: page.y + page.h * 0.86 };

      if (!on) {
        const w = page.w - side - 40, top = page.y - scrolled(u) * page.h, step = 22;
        for (let i = 0; i < TITLES.length; i++) {
          const y = top + i * page.h;
          if (y > page.y - 6 && y + high < page.y + page.h) title(i, y);
          for (let j = 0; high + j * step < page.h - 16; j++) {
            const at = y + high + j * step; // the window never cuts a line
            if (at > page.y + 8 && at + 10 < page.y + page.h - 6) greyLines(pen, { x, y: at, w, h: 10 }, [[1, 0.93, 0.97, 0.6][j % 4]!]);
          }
        }
        scrollBar(pen, page, side, 0.75 * scrolled(u));
        pointer(pen, start.x, start.y);
        return;
      }

      const { text, tops } = rows(page, high, u), right = page.x + page.w - 20;
      const wanted = { x: page.x, y: tops[WANTED]!, w: right - 24 - page.x, h: high }; // the pointer stays beside the small arrow
      TITLES.forEach((_, i) => {
        const y = tops[i]!, low = y + high;
        title(i, y);
        chevron(pen, right - 10, y + high / 2, i === WANTED && u >= CLICK);
        if (i > WANTED && text > 40) arrow(pen, [[page.x + page.w * 0.6, y + high * 0.2], [page.x + page.w * 0.6, y + high * 0.8]], INK);
        line([[page.x, low], [page.x + page.w, low]], INK);
      });
      if (text > 4) {
        const panel = { x: page.x + 2, y: tops[WANTED]! + high + 1, w: page.w - 4, h: text - 2 };
        markedBox(pen, panel);
        const many = Math.floor((panel.h - 20) / 20);
        for (let j = 0; j < many; j++) greyLines(pen, { x, y: panel.y + 14 + j * 20, w: page.w - 90, h: 10 }, [[1, 0.9, 0.96, 0.5][j % 4]!]);
      }
      if (u >= CLICK && u < CLICK + 0.25) clickMark(pen, wanted);
      const tip = pointerAt(u, start, [{ at: CLICK - 0.1, ...pressPoint(wanted) }]);
      pointer(pen, tip.x, tip.y, tops.map((y) => ({ x: page.x, y, w: page.w, h: high })));
    },
  });
