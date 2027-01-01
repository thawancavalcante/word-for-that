import { clickMark, pointer, pointerAt, pressPoint } from './lib/pointer';
import { box, outline, ring, type Box } from './lib/shapes';
import { clamp, glide, INK, mix, SUN, timeline, ZONE, type Pen } from './lib/shared';
import { readable, textWidth } from './lib/text';
import type { DemoMeta, DemoModule } from './lib/types';
import { appWindow } from './lib/ui';

const KINDS = ['Cups', 'Books', 'Balls'];
/** What is in the list: each number is a place in KINDS. */
export const THINGS = [0, 1, 2, 1, 0, 2, 2, 1, 0];
export const CLICK = 1.2; // seconds until Cups is clicked
const MOVE = 0.6; // seconds the cups take to their new places
const END = 2.6;
const COLUMNS = 3;

export const meta: DemoMeta = {
  alt: 'Three small round buttons over a list of cups, books and balls: Cups, Books, Balls. Cups is highlighted and has a check mark. Of the 9 things in the list, only the 3 cups are left.',
  replay: 'Replay',
  toggle: 'Chip',
};

/** The places in the list of the things that stay when `kind` is on. */
export const matches = (kind: number) => THINGS.flatMap((k, i) => (k === kind ? [i] : []));

export const chipText = (on: boolean) =>
  on
    ? `Click Cups, and only the ${matches(0).length} cups stay. Click it again, and all ${THINGS.length} things come back.`
    : `Without it, all ${THINGS.length} things stay in the list, and you look for the ${matches(0).length} cups yourself.`;

/** The middle of cell i in a grid of three columns and three rows. */
export const cell = (area: Box, i: number) => ({
  x: area.x + (area.w / COLUMNS) * ((i % COLUMNS) + 0.5),
  y: area.y + (area.h / COLUMNS) * (Math.floor(i / COLUMNS) + 0.5),
});

/** A cup, a book or a ball, about `s` wide, with its middle at x, y. */
function thing(pen: Pen, kind: number, x: number, y: number, s: number) {
  const { c, line } = pen, h = s / 2;
  if (kind === 0) {
    ring(pen, x + h * 0.55, y, h * 0.42, INK);
    box(pen, { x: x - h, y: y - h * 0.8, w: s * 0.75, h: s * 0.8 }, '#fff', INK, 2, [0, 0, h * 0.5, h * 0.5]);
  } else if (kind === 1) {
    outline(pen, { x: x - h * 0.75, y: y - h, w: s * 0.75, h: s });
    line([[x - h * 0.4, y - h], [x - h * 0.4, y + h]], INK);
    line([[x, y - h * 0.45], [x + h * 0.45, y - h * 0.45]], INK);
  } else {
    ring(pen, x, y, h * 0.9, INK);
    c.save();
    c.beginPath();
    c.arc(x, y, h * 0.9, 0, 7);
    c.clip();
    for (const side of [-1, 1]) ring(pen, x + side * h * 1.3, y, h * 0.9, INK);
    c.restore();
  }
}

export const create: DemoModule['create'] = (canvas, options) =>
  timeline(canvas, options, {
    slow: 1,
    length: () => END,
    rest: () => END,
    say: (_, on) => chipText(on),
    draw(pen, u, _, on) {
      const { c, H, px, line, label } = pen, page = appWindow(pen, H - 20), size = readable(px, 14, 20), unit = size * px;
      const tall = unit * 1.8, top = page.y + 16, bottom = page.y + page.h - 10, chosen = on && u >= CLICK;
      let left = page.x + 16;
      const chips = KINDS.map((name) => {
        const at = { x: left, y: top, w: textWidth(pen, name, size) + unit * 2.3, h: tall };
        left += at.w + 10;
        return at;
      });
      if (on) {
        KINDS.forEach((name, i) => {
          const at = chips[i]!, marked = chosen && i === 0, middle = top + tall / 2, x = at.x + unit * 0.6;
          if (marked) {
            box(pen, at, ZONE, SUN, 4, tall / 2);
            line([[x, middle], [x + unit * 0.25, middle + unit * 0.25], [x + unit * 0.7, middle - unit * 0.3]], INK, 2.4);
          } else box(pen, at, '#fff', INK, 2, tall / 2);
          label(name, at.x + at.w / 2 + (marked ? unit * 0.55 : 0), middle + unit * 0.35, { size, align: 'center' });
        });
        if (chosen && u < CLICK + 0.3) clickMark(pen, chips[0]!);
      }

      // The list. Without the chips it has the whole page.
      const from = on ? top + tall + 26 : page.y + 10, area = { x: page.x + 10, y: from, w: page.w - 20, h: bottom - from };
      const side = Math.min(area.h / COLUMNS - 16, 62), stay = matches(0), gone = chosen ? clamp((u - CLICK) / 0.25) : 0;
      THINGS.forEach((kind, i) => {
        const now = cell(area, i), place = stay.indexOf(i);
        if (place < 0) c.globalAlpha = 1 - gone;
        else if (chosen) {
          const goal = cell(area, place), k = glide(u, CLICK + 0.2, MOVE);
          now.x = mix(now.x, goal.x, k);
          now.y = mix(now.y, goal.y, k);
        }
        thing(pen, kind, now.x, now.y, side);
        c.globalAlpha = 1;
      });
      if (on) {
        c.globalAlpha = clamp((u - CLICK - 0.2 - MOVE) / 0.2);
        label(`${stay.length} of ${THINGS.length} things`, page.x + page.w / 2, cell(area, 4).y + unit * 0.35, { size: size * 1.2, align: 'center' });
        c.globalAlpha = 1;
      }

      const spots = stay.map((i, n) => ({ at: 0.9 + n * 0.8, x: cell(area, i).x + side * 0.45, y: cell(area, i).y + side * 0.1 }));
      const tip = pointerAt(u, { x: page.x + page.w * 0.34, y: page.y + page.h * 0.55 }, on ? [{ at: CLICK - 0.1, ...pressPoint(chips[0]!) }] : spots);
      pointer(pen, tip.x, tip.y, on ? chips : []);
    },
  });
