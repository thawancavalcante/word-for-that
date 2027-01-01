import { pageValue } from '../lib/prompt';
import { pointer } from './lib/pointer';
import { box, markedBox, outline } from './lib/shapes';
import { GREY, INK, LIGHT_GREY, timeline } from './lib/shared';
import { fitted, readable } from './lib/text';
import type { DemoMeta, DemoModule } from './lib/types';
import { appWindow, button, buttonSize, greyLines, turningCircle } from './lib/ui';

export const FIRST = 10; // items in the list at the start
export const VIEW = 5; // rows in the window
export const SEEN = 23; // the last item in the window at the end
const AHEAD = 4; // the next load starts when so many items are left
const LOAD = 0.5; // seconds a load takes
const SPEED = 6; // rows per second
const START = 0.4;
const STEP = 0.01;
const MOST = 40; // items in the longest list the control gives
const items = (n: number) => pageValue(n, { unit: 'none' });

export const meta: DemoMeta = {
  alt: 'A list moves up in a small app window. Beside it, the whole list is drawn small, with a frame around the rows in the window. New items join the end of the list before the frame gets there.',
  replay: 'Replay',
  toggle: 'Infinite scroll',
};

/** The list at second u: the last row in the window, the items loaded, the loads so far, whether the reader had to wait, and the second at which all this stops. */
export function listAt(u: number, n: number, on: boolean) {
  const goal = on ? SEEN : FIRST + 1; // without it, the row after the last item is a button
  let last = VIEW, loaded = FIRST, loads = 0, due = 0, waited = false, t = START;
  for (; t < u && (last < goal || due); t += STEP) {
    if (on && !due && last >= loaded - AHEAD) due = t + LOAD;
    if (due && t >= due) {
      loaded += n;
      loads++;
      due = 0;
    }
    last = Math.min(last + SPEED * STEP, loaded + 1, goal);
    waited ||= on && last === loaded + 1;
  }
  return { last, loaded, loads, waited, t };
}

/** The rows the window shows, first and last, when its lower edge is at `last`. The list counts from 0. A row that is only partly in view counts too. */
export const rowsInView = (last: number) => [Math.floor(last - VIEW + 1e-6), Math.ceil(last - 1e-6) - 1] as const;

const end = (n: number, on: boolean) => listAt(60, n, on).t + 0.5;

export function infiniteText(n: number, on: boolean) {
  if (!on) return `Without it, the list stops at item ${FIRST}. To see more, you have to ask for the next page.`;
  const { loaded, loads, waited } = listAt(60, n, true), times = loads === 1 ? 'once' : `${loads} times`;
  if (waited) return `Only ${items(n)} items come each time. The list loaded ${times}, and you still had to wait.`;
  if (n > 22) return `${items(n)} items come at once, and ${loaded - SEEN} of them are still below the screen. You may never see them.`;
  return `${items(n)} more items come each time, before you reach the last one. Here the list loaded ${times}.`;
}

export const create: DemoModule['create'] = (canvas, options) =>
  timeline(canvas, options, {
    slow: 1,
    length: end,
    rest: end,
    say: infiniteText,
    draw(pen, u, n, on) {
      const { c, W, H, px, line, label } = pen, { last, loaded, loads } = listAt(u, n, on);
      const page = appWindow({ ...pen, W: W * 0.7 }, H - 20), size = readable(px), unit = size * px, row = page.h / VIEW;
      const next = buttonSize(pen, 'Next page', size);
      const more = { ...next, x: page.x + (page.w - next.w) / 2, y: page.y + page.h - (row + next.h) / 2 };

      // The window cuts the rows at its edges while the list moves. The items that came later are yellow.
      const [first, final] = rowsInView(last);
      c.save();
      c.beginPath();
      c.rect(page.x + 1, page.y + 1, page.w - 2, page.h - 2);
      c.clip();
      for (let i = first; i <= Math.min(final, loaded); i++) {
        const y = page.y + row * (i - last + VIEW);
        const at = { x: page.x + 8, y: y + 5, w: page.w - 16, h: row - 10 }, middle = y + row / 2;
        if (i === loaded) {
          if (on) turningCircle(pen, page.x + page.w / 2, middle, row * 0.24, u, INK);
          else button(pen, 'Next page', size, { ...more, y: middle - next.h / 2 }, false);
          continue;
        }
        if (i >= FIRST) markedBox(pen, at);
        label(`${i + 1}`, at.x + unit, middle + unit * 0.35, { size, align: 'center' });
        greyLines(pen, { x: at.x + unit * 2.2, y: middle - 10, w: at.w - unit * 2.2 - 14, h: 20 }, [i % 2 ? 0.8 : 1, i % 3 ? 0.6 : 0.45], 7);
      }
      c.restore();

      // The whole list, small, with one yellow block for each load.
      const right = page.x + page.w, x = right + 34, w = W - x - (pen.small ? 14 : 34), top = 20, step = (H - top - px * 15 - 34) / MOST;
      for (let k = 0; k < loads; k++) markedBox(pen, { x, y: top + (FIRST + k * n) * step + 1, w, h: n * step - 2 }, 1.6);
      for (let i = 0; i < loaded; i++) box(pen, { x: x + 6, y: top + (i + 0.28) * step, w: w - 12, h: step * 0.45 }, i < FIRST ? LIGHT_GREY : GREY);
      const frame = { x: x - 6, y: top + (last - VIEW) * step, w: w + 12, h: VIEW * step };
      line([[frame.x, frame.y], [right, page.y]], GREY, 1.4);
      line([[frame.x, frame.y + frame.h], [right, page.y + page.h]], GREY, 1.4);
      outline(pen, frame, INK, 2.4);
      const words = `${loaded} items`;
      label(words, x + w / 2, top + Math.max(loaded, last) * step + px * 15 + 6, { size: fitted(pen, words, 15, w), align: 'center' });

      if (!on && last === FIRST + 1) pointer(pen, more.x + more.w - 8, more.y + more.h * 0.55, [more]);
    },
  });
