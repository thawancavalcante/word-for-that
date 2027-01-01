import { pageValue } from '../lib/prompt';
import { arrow } from './lib/arrow';
import { box, dot } from './lib/shapes';
import { clamp, GREY, INK, SUN, timeline } from './lib/shared';
import type { DemoMeta, DemoModule } from './lib/types';

type Point = [number, number];

const DRAW = 2; // seconds that the line needs for the whole outline
const HOLD = 0.4; // seconds of the whole outline before the play is over
const FRESH = 20; // length of the yellow piece behind the tip, in the units of the coyote
/** The four moments of the figure, as a part of the time. */
export const MOMENTS = [0, 0.4, 0.65, 1];

export const meta: DemoMeta = {
  alt: 'The same place at four moments. At 0 s it is empty. Then a line draws the head of the coyote, and a yellow arrow shows where it goes on. Later half of the coyote is drawn. At 2 s the outline is complete.',
  replay: 'Replay',
  toggle: 'Line drawing',
};

const bow = ([x0, y0]: Point, [x1, y1]: Point, [x2, y2]: Point): Point[] =>
  Array.from({ length: 9 }, (_, i) => i / 8).map((t) => [(1 - t) ** 2 * x0 + 2 * t * (1 - t) * x1 + t * t * x2, (1 - t) ** 2 * y0 + 2 * t * (1 - t) * y1 + t * t * y2]);
const corner = (x: number, y: number, from: number): Point[] =>
  Array.from({ length: 7 }, (_, i) => from - (i / 6) * (Math.PI / 2)).map((a) => [x + 8 * Math.cos(a), y + 8 * Math.sin(a)]);

/** What can be seen of `drawHero`, in the order of a pen: head, body, tail and two legs. The pen leaves the paper between two strokes. */
export const STROKES: Point[][] = [
  [[-1, -31], [0, -46], [7, -38], [9, -46], [14, -34], [24, -28], ...bow([24, -28], [25, -23], [19, -23]), [5, -21], ...bow([5, -21], [-3, -23], [-1, -31])],
  [[-1.2, -26], ...corner(-4, -18, -Math.PI / 2), ...corner(-4, -17, Math.PI), ...corner(4, -17, Math.PI / 2), [12, -22]],
  [...bow([-12, -20.3], [-20, -20.5], [-25, -27]), ...bow([-25, -27], [-23.5, -14], [-11.3, -13.8])],
  [[-6, -9], [-7, -0.9]],
  [[6, -9], [6, -0.9]],
];
const reach = ([x0, y0]: Point, [x1, y1]: Point) => Math.hypot(x1 - x0, y1 - y0);
const long = (points: Point[]) => points.slice(1).reduce((sum, p, i) => sum + reach(points[i]!, p), 0);
export const LENGTH = STROKES.reduce((sum, stroke) => sum + long(stroke), 0);

/** The pieces of the outline between two lengths, measured from where the pen starts. */
export function piece(from: number, to: number): Point[][] {
  const found: Point[][] = [];
  let past = 0;
  for (const stroke of STROKES) {
    const points: Point[] = [];
    stroke.slice(1).forEach((b, i) => {
      const a = stroke[i]!, step = reach(a, b), k0 = clamp((from - past) / step), k1 = clamp((to - past) / step);
      past += step;
      if (!step || k1 <= k0) return;
      const at = (k: number): Point => [a[0] + k * (b[0] - a[0]), a[1] + k * (b[1] - a[1])];
      if (!points.length) points.push(at(k0));
      points.push(at(k1));
    });
    if (points.length) found.push(points);
  }
  return found;
}

/** How much of the outline is there, from 0 to 1, when a part t of the time has passed. */
export const drawn = (t: number, on: boolean) => (on ? clamp(t) : t < 0.5 ? 0 : 1);

/** The name of a moment: its second, and whether the place is still empty then. */
export const momentText = (moment: number, on: boolean) => `${pageValue(moment * DRAW, { unit: 's' })}${drawn(moment, on) ? '' : ': empty'}`;

const lineText = (on: boolean) =>
  on
    ? `The line follows the outline and is complete after ${DRAW} s. What is drawn stays.`
    : 'Without it, the place is empty, and then the whole outline is suddenly there.';

export const create: DemoModule['create'] = (canvas, options) =>
  timeline(canvas, options, {
    slow: 1,
    length: () => DRAW + HOLD,
    rest: () => DRAW,
    say: (_, on) => lineText(on),
    draw(pen, u, _, on) {
      const { c, W, H, small, line, label, px } = pen;
      const side = small ? 12 : 20, under = 12 + 15 * px, wide = (W - side * 3) / 2, tall = (H - side - under * 2 - 16) / 2;
      const scale = (tall - 20) / 48, width = small ? 3 : 4;
      MOMENTS.forEach((moment, i) => {
        const at = { x: side + (i % 2) * (wide + side), y: side + Math.floor(i / 2) * (tall + under + 8), w: wide, h: tall };
        const k = drawn(Math.min(u / DRAW, moment), on), tip = k * LENGTH, fresh = on && k < 1 ? FRESH : 0;
        const place = (points: Point[]) => points.map(([x, y]): Point => [at.x + wide / 2 + x * scale, at.y + tall - 9 + y * scale]);
        c.setLineDash([6, 6]); // the place that is kept for the picture
        box(pen, at, '#fff', GREY, 1.4);
        c.setLineDash([]);
        for (const points of piece(0, tip - fresh)) line(place(points), INK, 3.4);
        const yellow = piece(Math.max(0, tip - fresh), fresh ? tip : 0).map(place);
        const waits = u / DRAW >= moment; // while the line moves, a head would turn at every corner
        yellow.forEach((points, n) => (waits && n === yellow.length - 1 ? arrow(pen, points, SUN, { width }) : line(points, SUN, width)));
        if (k === 1) dot(pen, ...place([[11, -31]])[0]!, 2 * scale, INK);
        label(momentText(moment, on), at.x + wide / 2, at.y + tall + 8 + 11 * px, { align: 'center' });
      });
    },
  });
