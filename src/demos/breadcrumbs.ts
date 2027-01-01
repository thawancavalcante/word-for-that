import { clickMark, pointer, pointerAt, pressPoint } from './lib/pointer';
import { box, markedBox } from './lib/shapes';
import { INK, LIGHT_GREY, timeline } from './lib/shared';
import { readable, textWidth } from './lib/text';
import type { DemoMeta, DemoModule } from './lib/types';
import { appWindow, gone } from './lib/ui';

export const CLICKS = [0.9, 2]; // seconds until each click, one level deeper each time
export const REACH = 3; // seconds until the pointer is where the trail is, or should be
const END = 3.2;
export const LEVELS = ['Home', 'Shoes', 'Boots'];
/** What each page offers. The next level is one of them. */
export const INSIDE = [['Hats', 'Shoes', 'Bags'], ['Boots', 'Sandals', 'Slippers'], ['', '', '']];

export const meta: DemoMeta = {
  alt: 'Pages of a shop in a small app window. The visit goes from Home to Shoes and then to Boots. At the top, a row of links grows: Home, Shoes, Boots. The first two are links, and the pointer goes to Shoes.',
  replay: 'Replay',
  toggle: 'Breadcrumbs',
};

/** How deep the page is at second u: 0 is the home page. */
export const depth = (u: number) => CLICKS.filter((at) => u >= at).length;

export const breadcrumbsText = (on: boolean) =>
  on
    ? 'This page, Boots, is inside Shoes. Click a name in the trail to go up to that page.'
    : 'Without it, the page does not show what it is part of, and you see no way to go up.';

export const create: DemoModule['create'] = (canvas, options) =>
  timeline(canvas, options, {
    slow: 1,
    length: () => END,
    rest: () => END,
    say: (_, on) => breadcrumbsText(on),
    draw(pen, u, _, on) {
      const { H, px, line, label } = pen;
      const page = appWindow(pen, H - 20), size = readable(px), unit = size * px, x = page.x + 18, w = page.w - 36, now = depth(u);

      // The trail: one name for each level, with a small arrow between them.
      const gap = unit * 1.5, widths = LEVELS.map((name) => textWidth(pen, name, size));
      const names = LEVELS.map((_, i) => ({ x: x + unit * 0.7 + widths.slice(0, i).reduce((sum, a) => sum + a + gap, 0), y: page.y + 14, w: widths[i]!, h: unit * 2 }));
      const last = names[now]!, trail = { x, y: last.y, w: last.x + last.w + unit * 0.7 - x, h: last.h }, base = trail.y + unit * 1.35;
      if (on) {
        markedBox(pen, trail);
        names.slice(0, now + 1).forEach((at, i) => {
          label(LEVELS[i]!, at.x, base, { size });
          if (i === now) return;
          line([[at.x, base + 5], [at.x + at.w, base + 5]], INK, 1.6);
          const tip = at.x + at.w + gap / 2 + 4, middle = trail.y + trail.h / 2;
          line([[tip - 6, middle - 7], [tip, middle], [tip - 6, middle + 7]], INK);
        });
      } else if (u >= REACH) gone(pen, trail, '?', size * 1.2);

      // The page: its name and what is inside.
      const big = size * 1.4, title = trail.y + trail.h + big * px * 1.35;
      label(LEVELS[now]!, x, title, { size: big });
      const wide = (w - 28) / 3, top = title + unit * 0.8, labelled = now < 2, bottom = page.y + page.h - (labelled ? unit * 1.7 : 18);
      const cards = INSIDE[now]!.map((name, i) => ({ name, x: x + i * (wide + 14), y: top, w: wide, h: bottom - top }));
      for (const card of cards) {
        box(pen, card, LIGHT_GREY);
        label(card.name, card.x + wide / 2, bottom + unit * 1.1, { size, align: 'center' });
      }

      const press = (level: number) => pressPoint({ x: x + INSIDE[level]!.indexOf(LEVELS[level + 1]!) * (wide + 14), y: top, w: wide * 0.75, h: (page.y + page.h - top) * 0.6 });
      const stops = [{ at: CLICKS[0]! - 0.1, ...press(0) }, { at: CLICKS[1]! - 0.1, ...press(1) }, { at: REACH, x: names[1]!.x + names[1]!.w * 0.7, y: base + 8 }];
      const tip = pointerAt(u, { x: page.x + page.w * 0.3, y: page.y + page.h * 0.8 }, stops);
      if (CLICKS.some((at) => u >= at - 0.05 && u < at + 0.2)) clickMark(pen, { x: tip.x - 20, y: tip.y - 20, w: 30, h: 26 });
      pointer(pen, tip.x, tip.y, [...(labelled ? cards : []), ...(on ? names.slice(0, now) : [])]);
    },
  });
