import { pageValue } from '../lib/prompt';
import { pointer } from './lib/pointer';
import { box, dot, type Box } from './lib/shapes';
import { glide, INK, mix, SUN, timeline, type Pen } from './lib/shared';
import { readable, textWidth } from './lib/text';
import { measure } from './lib/time';
import type { DemoMeta, DemoModule } from './lib/types';
import { greyLines } from './lib/ui';

export const WIDE = 1100; // px, the window at the start: over every value of the control
export const PHONE = 350; // px, the narrow window with the effect off
const PAST = 100; // px, how far the window goes on after the change
const CHANGE = 1.7; // seconds until the layout changes
const END = 3;
const GAP = 8;
const width = (value: number) => pageValue(value, { unit: 'px' });

export const meta: DemoMeta = {
  alt: 'The same page in two windows. The upper window is as wide as the breakpoint and has three columns. The lower one is a little narrower, and the three parts are one under the other.',
  replay: 'Replay',
};

/** How many columns a window has. */
export const columns = (window: number, value: number, on: boolean) => (on && window < value ? 1 : 3);

/** The width of the upper and of the lower window at second u, in px. */
export function widths(u: number, value: number, on: boolean): [number, number] {
  const second = glide(u, CHANGE, 1);
  return on ? [mix(WIDE, value, glide(u, 0.3, CHANGE - 0.4)), mix(value - 1, value - PAST, second)] : [WIDE, mix(WIDE, PHONE, second)];
}

export function breakpointText(value: number, on: boolean) {
  const scale = 'Drawn smaller than real.';
  if (!on) return `Without it, three columns get too thin in a narrow window. ${scale}`;
  if (value <= 500) return `At ${width(value)} there are still three columns, too thin to read. ${scale}`;
  if (value >= 900) return `Below ${width(value)} there is one column, but three would fit. ${scale}`;
  return `From ${width(value)} up, three columns. Below that, one. ${scale}`;
}

/** The three parts of the page inside a window, side by side or one under the other. */
export function parts({ x, y, w, h }: Box, many: number): Box[] {
  const down = many === 3 ? 1 : 3, pw = (w - GAP * (many + 1)) / many, ph = (h - GAP * (down + 1)) / down;
  return [0, 1, 2].map((i) => ({ x: x + GAP + (many === 3 ? i * (pw + GAP) : 0), y: y + GAP + (many === 3 ? 0 : i * (ph + GAP)), w: pw, h: ph }));
}

/** A window with the page in it: three numbered parts, each with its lines of text. */
function drawPage(pen: Pen, at: Box, many: number, size: number) {
  const unit = size * pen.px, bar = 14;
  box(pen, at, '#fff', INK);
  pen.line([[at.x, at.y + bar], [at.x + at.w, at.y + bar]], INK);
  for (const i of [0, 1]) dot(pen, at.x + 9 + i * 9, at.y + bar / 2, 2.4, INK);
  parts({ ...at, y: at.y + bar, h: at.h - bar }, many).forEach((part, i) => {
    const picture = many === 3 ? { ...part, h: unit * 1.4 } : { ...part, w: unit * 1.6 };
    box(pen, picture, '#fff', INK, 1.6);
    pen.label(`${i + 1}`, picture.x + picture.w / 2, picture.y + picture.h / 2 + unit * 0.35, { size, align: 'center' });
    const text = many === 3
      ? { x: part.x, y: part.y + picture.h + 10, w: part.w, h: part.h - picture.h - 12 }
      : { x: part.x + picture.w + 10, y: part.y + part.h / 2 - 9, w: part.w - picture.w - 12, h: 18 };
    greyLines(pen, text, many === 3 ? [1, 0.8, 1, 0.6] : [1, 0.7], 6);
  });
}

export const create: DemoModule['create'] = (canvas, options) =>
  timeline(canvas, options, {
    slow: 1,
    length: () => END,
    rest: () => END,
    say: breakpointText,
    draw(pen, u, value, on) {
      const { c, W, H, px, line, label } = pen;
      const x = pen.small ? 24 : 40, scale = (W - x * 2) / WIDE, size = readable(px, 13, 16);
      const low = H - 22 - px * 15, top = 14, h = (low - 16 - top - 14) / 2, tops = [top, top + h + 14] as const;
      const [upper, lower] = widths(u, value, on), limit = x + value * scale;

      // The limit is behind the windows: it comes into view when a window is narrower.
      if (on) {
        line([[limit, 4], [limit, low]], SUN, 3);
        measure(pen, x, limit, low, SUN, 3);
        label(width(value), (x + limit) / 2, H - 12, { align: 'center' });
      }
      drawPage(pen, { x, y: tops[0], w: upper * scale, h }, columns(upper, value, on), size);
      const shown = glide(u, CHANGE - 0.2, 0.2);
      c.globalAlpha = shown;
      if (shown) drawPage(pen, { x, y: tops[1], w: lower * scale, h }, columns(lower, value, on), size);
      c.globalAlpha = 1;
      // What each window shows, beside it, as soon as it stands still and when there is room for the longer text, so that both have one or none.
      for (const [i, many] of [columns(upper, value, on), columns(lower, value, on)].entries()) {
        const text = many === 1 ? '1 column' : `${many} columns`, left = on ? limit : x + (i ? lower : upper) * scale;
        if (u >= (i ? CHANGE + 1 : CHANGE - 0.1) && left + 28 + textWidth(pen, '3 columns', size) < W - 8) label(text, left + 28, tops[i]! + h / 2 + size * px * 0.35, { size });
      }
      pointer(pen, x + mix(upper, lower, shown) * scale, mix(tops[0], tops[1], shown) + h * 0.55);
    },
  });
