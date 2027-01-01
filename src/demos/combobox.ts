import { arrow } from './lib/arrow';
import { clickMark, pointer, pointerAt } from './lib/pointer';
import { box, markedBox, outline } from './lib/shapes';
import { glide, GREY, INK, LIGHT_GREY, SUN, timeline } from './lib/shared';
import { fitted, readable, textWidth } from './lib/text';
import type { DemoMeta, DemoModule } from './lib/types';
import { appWindow, scrollBar } from './lib/ui';

export const COUNTRIES = ['Argentina', 'Brazil', 'Canada', 'Chile', 'Cuba', 'Denmark', 'Egypt', 'France', 'Ghana', 'Greece', 'India', 'Italy', 'Japan', 'Kenya', 'Mexico', 'Nepal', 'Norway', 'Panama', 'Peru', 'Poland', 'Portugal', 'Spain', 'Sweden', 'Turkey'];
export const WANTED = 'Portugal';
export const KEYS = [1.3, 2.2]; // seconds at which P and o are typed
export const ROWS = 5; // rows the plain menu shows at once
export const DOWN = 17; // rows the plain menu moves, until Portugal is in view
const OPEN = 0.7; // seconds until the field is clicked
const SCROLL = { at: 1.5, seconds: 1.7 };
const END = 4.2;

export const meta: DemoMeta = {
  alt: 'A field with the letters Po. Under it, a short list with two countries, Poland and Portugal. An arrow shows that the list got shorter: it had four countries after the first letter.',
  replay: 'Replay',
  toggle: 'Combobox',
};

/** What is in the field at second u. */
export const typed = (u: number) => WANTED.slice(0, KEYS.filter((at) => u >= at).length);

/** The countries that start with the text. With no text, the list is closed. */
export const found = (text: string) => (text ? COUNTRIES.filter((name) => name.startsWith(text)) : []);

/** How many rows the plain menu has moved at second u. */
export const scrolledRows = (u: number) => DOWN * glide(u, SCROLL.at, SCROLL.seconds);

const [BEFORE, AFTER] = KEYS.map((at) => found(typed(at)).length) as [number, number];

export const comboboxText = (on: boolean) =>
  on
    ? `Type P, and you see ${BEFORE} countries. Type Po, and only ${AFTER} are left. Then pick one.`
    : `Without it, you open a menu of ${COUNTRIES.length} countries and scroll down until you find ${WANTED}.`;

export const create: DemoModule['create'] = (canvas, options) =>
  timeline(canvas, options, {
    slow: 1,
    length: () => END,
    rest: () => END,
    say: (_, on) => comboboxText(on),
    draw(pen, u, _, on) {
      const { c, H, px, line, label } = pen, page = appWindow(pen, H - 20), size = readable(px, 14, 20), unit = size * px;
      const field = { x: page.x + 18, y: page.y + 16, w: page.w * 0.64, h: unit * 1.9 }, left = field.x + unit * 0.7, text = on ? typed(u) : '';
      const top = field.y + field.h + 8, row = (page.y + page.h - 14 - top) / ROWS, write = (words: string, y: number) => label(words, left, y + unit * 0.35, { size });
      const middle = field.y + field.h / 2, list = { ...field, y: top }, open = u >= OPEN;
      box(pen, field, '#fff', INK, 2, 4);
      let goal = { x: field.x + field.w - unit * 1.6, y: 0 };

      if (on) {
        write(text, middle);
        const caret = left + textWidth(pen, text, size) + 4;
        if (open) line([[caret, middle - unit * 0.6], [caret, middle + unit * 0.6]], INK);
        const names = found(text), long = list.y + BEFORE * row, short = list.y + AFTER * row;
        goal.y = list.y + row * (found('Po').indexOf(WANTED) + 0.55);
        if (names.length === AFTER) {
          c.setLineDash([6, 6]);
          box(pen, { ...list, h: BEFORE * row }, '#fff', GREY);
          c.setLineDash([]);
        }
        if (names.length) {
          markedBox(pen, { ...list, h: names.length * row });
          const over = u >= END - 0.5;
          names.forEach((name, i) => {
            const y = list.y + (i + 0.5) * row;
            if (over && name === WANTED) box(pen, { x: list.x + 5, y: y - row / 2 + 5, w: list.w - 10, h: row - 10 }, LIGHT_GREY);
            write(name, y);
            line([[left, y + unit * 0.55], [left + textWidth(pen, text, size), y + unit * 0.55]], INK); // the letters that match
          });
        }
        // How much shorter the second letter made the list.
        if (names.length === AFTER) {
          const x = list.x + list.w + 18, room = page.x + page.w - x - 22;
          arrow(pen, [[x, long], [x, short + 2]], SUN, { width: 3 });
          const words = `${BEFORE} to ${AFTER}`;
          label(words, x + 16, (long + short) / 2 + unit * 0.35, { size: fitted(pen, words, size * 1.2, room) });
        }
      } else {
        const moved = scrolledRows(u), side = 26, x = field.x + field.w - unit, k = unit * 0.3;
        write('Country', middle);
        line([[x - k, middle - k / 2], [x, middle + k / 2], [x + k, middle - k / 2]], INK);
        if (open) {
          const menu = { ...list, h: ROWS * row };
          c.save();
          c.beginPath();
          c.rect(menu.x, menu.y, menu.w, menu.h);
          c.clip();
          for (let i = Math.floor(moved); i < Math.min(COUNTRIES.length, moved + ROWS); i++) write(COUNTRIES[i]!, menu.y + (i - moved + 0.5) * row);
          c.restore();
          outline(pen, menu);
          scrollBar(pen, menu, side, moved / (COUNTRIES.length - ROWS));
        }
      }

      const click = { x: field.x + field.w * 0.55, y: middle + 4 };
      if (open && u < OPEN + 0.3) clickMark(pen, { ...field, w: field.w * 0.55 + 10 });
      const stops = [{ at: OPEN - 0.1, ...click }];
      if (on) stops.push({ at: END - 0.3, ...goal });
      else {
        const thumb = (k: number) => top + 28 + (ROWS * row - 56) * k, x = field.x + field.w - 12, part = scrolledRows(u) / (COUNTRIES.length - ROWS);
        stops.push({ at: SCROLL.at - 0.05, x, y: thumb(part) });
        stops.push({ at: END - 0.1, x: field.x + field.w - 26 - unit * 1.1, y: top + row * (COUNTRIES.indexOf(WANTED) - DOWN + 0.5) });
      }
      // The field takes text, so only the one that opens a menu is a button. The scroll bar is no option either.
      const options = open && { ...list, w: list.w - (on ? 0 : 26), h: (on ? found(text).length : ROWS) * row };
      const tip = pointerAt(u, { x: page.x + page.w * 0.8, y: page.y + page.h * 0.7 }, stops);
      pointer(pen, tip.x, tip.y, [!on && field, options]);
    },
  });
