import { pageValue } from '../lib/prompt';
import { arrow } from './lib/arrow';
import { clickMark, pointer, pointerAt, pressPoint } from './lib/pointer';
import { box, markedBox, type Box } from './lib/shapes';
import { clamp, glide, INK, LIGHT_GREY, mix, SUN, timeline } from './lib/shared';
import { readable } from './lib/text';
import type { DemoMeta, DemoModule } from './lib/types';
import { appWindow, checkRow, closeMark, dim, gone } from './lib/ui';

export const OPEN = 1; // seconds until the button is clicked
const SLIDE = 0.6; // seconds the panel takes to come in
export const TICK = 2.7; // seconds until a filter is ticked
const END = 3;
const percent = (value: number) => pageValue(value, { unit: '%' });

export const meta: DemoMeta = {
  alt: 'A page with pictures in a small app window. A click on the filter button brings a panel from the right edge, as tall as the page. The page behind goes dark and keeps its place.',
  replay: 'Replay',
};

/** How much of the panel is in view at second u: 0 is behind the edge, 1 is in its place. */
export const slid = (u: number, on: boolean) => (on ? glide(u, OPEN, SLIDE) : 0);

/** The panel on the right edge of the page, from top to bottom. */
export const panelPlace = (page: Box, value: number, k: number): Box => {
  const w = (page.w * value) / 100;
  return { x: page.x + page.w - w * k, y: page.y, w, h: page.h };
};

export function drawerText(value: number, on: boolean) {
  if (!on) return 'Without it, the filters open on another page, and you lose the list you were looking at.';
  const covers = `The panel slides in and covers ${percent(value)} of the page`;
  if (value < 30) return `${covers}. That is too narrow to read much in it.`;
  if (value > 60) return `${covers}. You hardly see the list behind it.`;
  return `${covers}. The list behind it waits in the same place.`;
}

export const create: DemoModule['create'] = (canvas, options) =>
  timeline(canvas, options, {
    slow: 1,
    length: () => END,
    rest: () => END,
    say: drawerText,
    draw(pen, u, value, on) {
      const { c, H, px, line, label } = pen;
      const page = appWindow(pen, H - 46 - px * 15), unit = readable(px) * px, right = page.x + page.w, bottom = page.y + page.h;
      const filter = { x: page.x + 16, y: page.y + 12, w: unit * 2, h: unit * 2 }, top = filter.y + filter.h + 14;
      const rows = (at: Box, tick: boolean) => {
        const high = Math.max(unit * 1.9, 38), many = Math.floor(at.h / high);
        return Array.from({ length: many }, (_, i) => checkRow(pen, { x: at.x, y: at.y + i * high, w: mix(unit * 1.6, at.w, [0.9, 0.7, 1][i % 3]!), h: high }, unit, tick && i === 1))[1]!;
      };
      c.save();
      c.beginPath();
      c.rect(page.x + 1, page.y + 1, page.w - 2, page.h - 2);
      c.clip();

      // The page: a button and six pictures.
      const middle = filter.y + unit;
      box(pen, filter, u >= OPEN ? LIGHT_GREY : '#fff', INK, 2, 5);
      [0.55, 0.35, 0.12].forEach((k, i) => line([[filter.x + unit * (1 - k), middle + (i - 1) * unit * 0.42], [filter.x + unit * (1 + k), middle + (i - 1) * unit * 0.42]], INK));
      box(pen, { x: filter.x + filter.w + 16, y: middle - 7, w: page.w * 0.3, h: 14 }, LIGHT_GREY);
      const w = (page.w - 32 - 28) / 3, h = (bottom - top - 14 - 14) / 2;
      for (let i = 0; i < 6; i++) box(pen, { x: page.x + 16 + (i % 3) * (w + 14), y: top + Math.floor(i / 3) * (h + 14), w, h }, LIGHT_GREY);

      // Another page in its place: a way back and the filters.
      const lost = on ? 0 : clamp((u - OPEN - 0.3) / 0.25);
      if (lost) {
        c.globalAlpha = lost;
        box(pen, page, '#fff');
        arrow(pen, [[filter.x + unit * 1.7, middle], [filter.x + unit * 0.3, middle]], INK);
        rows({ x: page.x + 20, y: top - 8, w: page.w * 0.6, h: Math.max(unit * 1.9, 38) * 2 }, false);
        const from = top + Math.max(unit * 1.9, 38) * 2;
        gone(pen, { x: page.x + 20, y: from, w: page.w - 40, h: bottom - from - 14 }, 'no list', readable(px) * 1.2);
        c.globalAlpha = 1;
      }

      const k = slid(u, on), panel = panelPlace(page, value, k), place = panelPlace(page, value, 1);
      const inside = { x: panel.x + 14, y: top - 8, w: panel.w - 30, h: page.h - filter.h - 26 };
      let square = { x: 0, y: 0, w: unit, h: unit };
      if (k) {
        c.globalAlpha = k;
        dim(pen, page);
        c.globalAlpha = 1;
        pointer(pen, pressPoint(filter).x, pressPoint(filter).y, [filter], 0.45 * k);
        markedBox(pen, { ...panel, y: page.y + 2, w: panel.w - 2, h: page.h - 4 });
        closeMark(pen, panel.x + panel.w - 16, middle, unit * 0.6);
        square = { ...square, ...rows(inside, u >= TICK) };
      }
      c.restore();

      // The way it came, and how wide it is.
      if (k > 0.1) {
        arrow(pen, [[right - 2, bottom + 14], [panel.x + 2, bottom + 14]], SUN, { width: 3 });
        if (k === 1) label(percent(value), place.x + place.w / 2, H - 18, { align: 'center' });
      }
      if (u >= OPEN && u < OPEN + 0.3) clickMark(pen, filter);
      const stops = [{ at: OPEN - 0.1, ...pressPoint(filter) }, { at: TICK - 0.1, x: place.x + 14 + square.w + 6, y: square.y + square.h * 0.6 }]; // beside the square, so that the tick stays in view
      const at = pointerAt(u, { x: page.x + page.w * 0.35, y: page.y + page.h * 0.7 }, on && k ? stops : stops.slice(0, 1));
      pointer(pen, at.x, at.y, [lost < 1 && filter, k === 1 && { ...square, w: inside.w }]);
    },
  });
