import { pageValue } from '../lib/prompt';
import { pointer } from './lib/pointer';
import { box, dot, markedBox, outline, type Box } from './lib/shapes';
import { clamp, INK, LIGHT_GREY, timeline, type Pen } from './lib/shared';
import { readable, textWidth } from './lib/text';
import { timeStrip } from './lib/time';
import type { DemoMeta, DemoModule } from './lib/types';
import { appWindow, greyLines } from './lib/ui';

const START = 0.5; // seconds until the pointer reaches the first icon
const PASS = 0.3; // seconds it takes to pass an icon
const TARGET = 2; // the icon where it stops
export const LAND = START + TARGET * PASS;
const SPAN = 3.4; // seconds on the strip, the same for every value
const SLOWER = 2;
const NAMES = ['Contrast', 'Share', 'Make a copy', 'Filter'];
const time = (ms: number) => pageValue(ms, { unit: 'ms' });

export const meta: DemoMeta = {
  alt: 'Four icons in a small app window. The mouse pointer rests on one of them, without a click, and a tiny label over it says “Make a copy”.',
  replay: 'Replay',
};

/** The icon under the pointer at second u, or -1. */
export const under = (u: number) => (u < START ? -1 : Math.min(TARGET, Math.floor((u - START) / PASS + 1e-9)));

/** The icon that shows its label at second u, or -1: the pointer has been on it for the whole wait. */
export function labelled(u: number, ms: number, on: boolean) {
  const i = under(u);
  return on && i >= 0 && u - (START + i * PASS) >= ms / 1000 - 1e-9 ? i : -1;
}

export function tooltipText(ms: number, on: boolean) {
  const slow = `Shown ${SLOWER} times slower.`;
  if (!on) return `Without it, you have to guess, or click the icon to find out what it does. ${slow}`;
  if (ms < PASS * 1000) return `The label waits only ${time(ms)}, so it also flashes on every icon you pass. ${slow}`;
  if (ms >= 1000) return `The label only comes after ${time(ms)}. That feels slow. ${slow}`;
  return `Rest on the icon for ${time(ms)} and its label comes, without a click. ${slow}`;
}

/** Four icons that say little without a label. */
function icon(pen: Pen, i: number, { x, y, w }: Box) {
  const { c, line } = pen, m = w / 2, r = w * 0.24, cx = x + m, cy = y + m;
  if (i === 0) {
    dot(pen, cx, cy, r + 1, INK);
    c.beginPath();
    c.arc(cx, cy, r - 1.5, -Math.PI / 2, Math.PI / 2);
    c.fillStyle = '#fff';
    c.fill();
  } else if (i === 1) {
    line([[cx + r, cy - r], [cx - r, cy], [cx + r, cy + r]], INK);
    for (const [a, b] of [[r, -r], [-r, 0], [r, r]] as const) dot(pen, cx + a, cy + b, w * 0.09, INK);
  } else if (i === 2) {
    const side = r * 1.4;
    outline(pen, { x: cx - r, y: cy - r, w: side, h: side });
    box(pen, { x: cx + r - side, y: cy + r - side, w: side, h: side }, '#fff');
    outline(pen, { x: cx + r - side, y: cy + r - side, w: side, h: side });
  } else [1, 0.6, 0.2].forEach((k, j) => line([[cx - r * k, cy + (j - 1) * r * 0.8], [cx + r * k, cy + (j - 1) * r * 0.8]], INK));
}

export const create: DemoModule['create'] = (canvas, options) =>
  timeline(canvas, options, {
    slow: SLOWER,
    length: (ms) => LAND + ms / 1000 + 0.6,
    rest: (ms) => LAND + ms / 1000 + 0.6,
    say: tooltipText,
    draw(pen, u, ms, on) {
      const { H, px, label } = pen;
      const page = appWindow(pen, H - (pen.small ? 92 : 104)), size = readable(px, 16, 20), unit = size * px;
      const side = Math.max(unit * 2.1, 46), step = side + 10;
      const bar = { x: page.x + (page.w - step * 4 + 10) / 2, y: page.y + page.h - side - 24 };
      greyLines(pen, { x: page.x + 20, y: page.y + 18, w: page.w - 40, h: bar.y - page.y - unit * 1.9 - 38 }, pen.small ? [0.7, 0.94] : [0.6, 0.96, 0.88, 0.94]);

      const places = NAMES.map((_, i) => ({ x: bar.x + i * step, y: bar.y, w: side, h: side }));
      places.forEach((at, i) => {
        box(pen, at, i === under(u) ? LIGHT_GREY : '#fff', INK, 2, 6);
        icon(pen, i, at);
      });

      const shown = labelled(u, ms, on), target = places[TARGET]!;
      if (shown >= 0) {
        const w = textWidth(pen, NAMES[shown]!, size) + unit * 1.2, h = unit * 1.8, middle = places[shown]!.x + side / 2;
        markedBox(pen, { x: middle - w / 2, y: bar.y - h - 8, w, h });
        label(NAMES[shown]!, middle, bar.y - 8 - h / 2 + unit * 0.35, { size, align: 'center' });
      }
      if (!on && u > LAND + 0.3) label('?', target.x + side / 2, bar.y - unit * 0.55, { size: size * 1.4, align: 'center' });

      // The pointer passes two icons and stops softly on the third.
      const passing = bar.x + step * ((Math.min(u, LAND) - START) / PASS), stopping = 1 - (1 - clamp((u - LAND) / 0.45)) ** 3;
      pointer(pen, Math.max(page.x + 8, passing) + side * 0.62 * stopping, bar.y + side * 0.62, places.map((at) => ({ ...at, x: at.x - 5, w: step })));

      // Time: the yellow piece is the wait on the icon.
      const x = (s: number) => page.x + (s / SPAN) * page.w, low = H - 32, end = LAND + (on ? ms / 1000 : 0);
      timeStrip(pen, { x0: page.x, x1: page.x + page.w, y: low, from: x(LAND), to: x(end), now: x(u) });
      label(on ? `waits ${time(ms)}` : 'no label comes', on ? x((LAND + end) / 2) : x(LAND + 0.6), low - 20, { align: 'center' });
    },
  });
