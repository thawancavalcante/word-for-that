import { pageValue } from '../lib/prompt';
import { arrow } from './lib/arrow';
import { box, dot, markedBox, type Box } from './lib/shapes';
import { clamp, GREY, INK, LIGHT_GREY, SUN, timeline, type Pen } from './lib/shared';
import { fitted } from './lib/text';
import type { DemoMeta, DemoModule } from './lib/types';

export const ITEMS = 200; // the whole list
export const FITS = 6; // items that fit on the screen of the app
const COLUMNS = 10, PAGE = 2; // items side by side in the drawing of the whole list, and the page that the still shows
const BEFORE = 0.8, ALL = 2, AFTER = 0.8; // seconds: page 1 is shown, all items come, how long the end is shown

export const meta: DemoMeta = {
  alt: 'An app and a list of 200 items. The app shows page 2, with buttons for the previous page, for pages 1, 2 and 3, and for the next page. Only the items of that page are marked in the list and come to the app.',
  toggle: 'Pagination',
  replay: 'Replay',
};

const count = (n: number) => pageValue(n, { unit: 'none' });
export const pages = (size: number) => Math.ceil(ITEMS / size);

/** The first and the last item that the app gets: those of one page, or the whole list. */
export const gets = (size: number, on: boolean, page = PAGE): [number, number] =>
  on ? [(page - 1) * size + 1, Math.min(page * size, ITEMS)] : [1, ITEMS];

export function pageText(size: number, on: boolean) {
  const [from, to] = gets(size, on);
  return `${on
    ? `The app gets only ${count(size)} of the ${count(ITEMS)} items at a time. Here it gets page ${PAGE}, items ${count(from)} to ${count(to)}.`
    : `Without it, the app gets all ${count(ITEMS)} items at once, although only ${FITS} fit on the screen.`} Shown slower than real life.`;
}

/** The app: the first items of what it got, how far the rest goes (the bar on the right), and the buttons of the pages. */
function app(pen: Pen, at: Box, high: number, shown: [number, number] | undefined, page: number | undefined, last: number) {
  const { small, px, line, label } = pen, size = small ? 13 : 15, bar = 22, foot = at.y + bar + FITS * high, drop = size * px * 0.35;
  box(pen, at, '#fff', INK);
  line([[at.x, at.y + bar], [at.x + at.w, at.y + bar]], INK);
  for (const i of [0, 1]) dot(pen, at.x + 14 + i * 14, at.y + bar / 2, 3.5, INK);
  if (shown) {
    const [from, to] = shown, got = to - from + 1, start = at.x + 18 + 31 * px;
    for (let i = 0; i < Math.min(FITS, got); i++) {
      const y = at.y + bar + (i + 0.5) * high;
      label(count(from + i), at.x + 12, y + drop, { size });
      box(pen, { x: start, y: y - 5, w: at.x + at.w - 26 - start, h: 10 }, LIGHT_GREY);
    }
    if (got > FITS) box(pen, { x: at.x + at.w - 13, y: at.y + bar + 6, w: 6, h: Math.max(14, (FITS * high - 12) * FITS / got) }, GREY);
  }
  line([[at.x, foot], [at.x + at.w, foot]], INK);
  const side = Math.max(small ? 27 : 30, size * px * 1.25), y = (foot + at.y + at.h) / 2;
  if (page === undefined) {
    const text = shown ? `${count(ITEMS - FITS)} more below` : 'loading';
    return label(text, at.x + at.w / 2, y + drop, { size: fitted(pen, text, size, at.w - 16), align: 'center' });
  }
  // Previous, the numbers, next. An arrow is gray when there is no page on that side.
  const numbers = Math.min(3, last), gap = small ? 4 : 6, more = last > 3 ? 12 * px + gap : 0; // `more` is the place of the dots
  let x = at.x + (at.w - (numbers + 2) * side - (numbers + 1) * gap - more) / 2;
  for (let i = 0; i <= numbers + 1; i++) {
    const button = { x, y: y - side / 2, w: side, h: side }, middle = x + side / 2, way = i === 0 ? -1 : 1, r = side * 0.2;
    if (i === page) markedBox(pen, button); else box(pen, button, '#fff', INK, 1.6);
    if (i >= 1 && i <= numbers) label(`${i}`, middle, y + drop, { size, align: 'center' });
    else line([[middle - way * r * 0.6, y - r], [middle + way * r * 0.6, y], [middle - way * r * 0.6, y + r]], page + way < 1 || page + way > last ? GREY : INK, 2.4);
    x += side + gap;
    if (more && i === numbers) {
      label('…', x + (more - gap) / 2, y + drop, { size, align: 'center' });
      x += more;
    }
  }
}

export const create: DemoModule['create'] = (canvas, options) => {
  const loads = (size: number, on: boolean) => 0.2 + ((on ? size : ITEMS) / ITEMS) * ALL; // more items take longer
  const begins = (on: boolean) => (on ? BEFORE : 0);
  const length = (size: number, on: boolean) => begins(on) + loads(size, on) + AFTER;
  return timeline(canvas, options, {
    slow: 1,
    length,
    rest: length,
    say: pageText,
    draw(pen, u, size, on) {
      const { W, px, small, label } = pen, side = small ? 14 : 28, high = small ? 27 : 36, wide = small ? 182 : 250;
      const screen: Box = { x: side, y: small ? 14 : 24, w: small ? 188 : 224, h: 22 + FITS * high + (small ? 40 : 50) };
      const list: Box = { x: W - side - wide, y: screen.y, w: wide, h: screen.h };
      const page = u < begins(on) ? 1 : PAGE, [from, to] = gets(size, on, page);
      const part = page === 1 && on ? 1 : clamp((u - begins(on)) / loads(size, on));
      const sent = from - 1 + Math.round(part * (to - from + 1)), w = list.w / COLUMNS, h = list.h / (ITEMS / COLUMNS);

      for (let i = 0; i < ITEMS; i++) {
        const at = { x: list.x + (i % COLUMNS) * w + 2, y: list.y + Math.floor(i / COLUMNS) * h + 2, w: w - 4, h: h - 4 };
        box(pen, at, i >= sent ? '#fff' : on && i >= from - 1 ? SUN : GREY, INK, 1);
      }
      app(pen, screen, high, part === 1 ? [from, to] : undefined, on ? page : undefined, pages(size));
      const right = list.x - 10, left = screen.x + screen.w + 10, y = screen.y + screen.h / 2;
      if (part > 0.05 && u >= begins(on)) arrow(pen, [[right, y], [right + (left - right) * part, y]], on ? SUN : INK, { width: 4, head: 14 });
      const words = screen.y + screen.h + 24 * px;
      label(on ? `page ${page} of ${count(pages(size))}` : 'no pages', screen.x, words);
      label(`the list: ${count(ITEMS)} items`, list.x, words, { size: fitted(pen, `the list: ${count(ITEMS)} items`, 15, wide) });
    },
  });
};
