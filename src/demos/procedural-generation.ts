import { pointer } from './lib/pointer';
import { box, flag } from './lib/shapes';
import { clamp, glide, GREY, INK, mix, SUN, timeline, type Pen } from './lib/shared';
import { textWidth } from './lib/text';
import type { DemoMeta, DemoModule } from './lib/types';

export const COLUMNS = 12; // squares from the left to the right of a level
const ENDS = 2; // columns at the start and at the end that are always there
export const WIDEST = 2, HIGHEST = 2; // squares: a gap, and the top of a level above its start
const EACH = 0.14; // seconds for one column
const CARRY = 0.55; // seconds in which the person places one square
const PLACED = 6.75; // squares that the person places in the figure: the last one is on its way

export const meta: DemoMeta = {
  alt: 'Two small rules: how wide a gap is and how high a step is. Below, two different levels that were built from these rules, each from the coyote to a flag. Without procedural generation, a person drags one square after the other into the first level, and the second is still empty.',
  replay: 'Build again',
  toggle: 'Procedural generation',
};

/** The same seed always gives the same row of numbers from 0 to 1. */
function chance(seed: number) {
  let s = seed * 224737; // with this number, neighbours among the first 200 levels are never the same
  return () => {
    s = (s * 16807 + 11) % 2147483647;
    return s / 2147483647;
  };
}

/** One level: how high the ground is in each column, or null for a gap. Chance picks, but only from what the rules allow. A level without a gap or without a step is thrown away. */
export function level(seed: number): (number | null)[] {
  const next = chance(seed);
  next(); // the first numbers of two seeds are close to each other
  for (;;) {
    const columns: (number | null)[] = Array(ENDS).fill(0);
    let high = 0;
    while (columns.length < COLUMNS - ENDS) {
      const wide = Math.min(COLUMNS - ENDS - columns.length, next() < 0.5 ? 1 : 2), gap = columns.at(-1) !== null && next() < 0.45;
      if (!gap) high = clamp(high + Math.floor(next() * 3) - 1, 0, HIGHEST);
      columns.push(...Array(wide).fill(gap ? null : high));
    }
    columns.push(...Array(ENDS).fill(high));
    if (columns.includes(null) && columns.some((top) => top)) return columns;
  }
}

const levelText = (on: boolean) => (on
  ? `The same two rules built both levels: a gap is 1 or ${WIDEST} squares wide, and a step is 1 square high. Yellow: placed by the rules.`
  : 'Without it, a person places every square. The next level is the same work again.');

/** The two rules, each as a small drawing with a few words. */
function rules(pen: Pen, x: number, y: number, m: number) {
  const { label, line } = pen;
  const square = (col: number, row = 0) => box(pen, { x: x + col * m, y: y - (row + 1) * m, w: m, h: m }, '#fff', INK, 1.6);
  const words = (text: string, gap: number) => {
    label(text, x, y);
    x += textWidth(pen, text, 15) + gap;
  };
  words('rules', m * 0.9);
  square(0);
  square(3);
  line([[x + m * 1.25, y - m / 2], [x + m * 2.75, y - m / 2]], INK, 2);
  x += m * 4.35;
  words(`gap: 1 or ${WIDEST}`, m * 1.1);
  square(0);
  square(1);
  square(1, 1);
  x += m * 2.35;
  words('step: 1', 0);
}

export const create: DemoModule['create'] = (canvas, options) => {
  let first = 1; // the number of the upper level
  const end = (on: boolean) => (on ? (COLUMNS - 2 * ENDS) * EACH : PLACED * CARRY);
  return timeline(canvas, options, {
    slow: 1,
    length: (_value, on) => end(on) + 0.1,
    rest: (_value, on) => end(on),
    say: (_value, on) => levelText(on),
    start: (_value, on, byClick) => { if (on && byClick) first += 2; }, // two new levels
    draw(pen, u, _value, on) {
      const { W, H, px, small, line, label, hero } = pen;
      const t = small ? 37 : 48, left = (W - COLUMNS * t) / 2, k = t / 44;
      const now = Math.min(u, end(on)), top = Math.max(22 + 15 * px, t + 12), bottoms = [H - 3 * t - 18, H - 6] as const;
      const square = (x: number, y: number, fill: string) => box(pen, { x, y, w: t, h: t }, fill, INK, 1.6);

      if (on) rules(pen, left, top, t * 0.5);
      else label('placed by hand', left, top);

      bottoms.forEach((bottom, i) => {
        const columns = level(on ? first + i : 1), last = columns.at(-1)!;
        const fixed = (x: number) => x < ENDS || x >= COLUMNS - ENDS;
        const squares = columns.flatMap((high, x) => (high === null ? [] : Array.from({ length: high + 1 }, (_, row) => ({ x, row }))));
        const place = ({ x, row }: { x: number; row: number }) => [left + x * t, bottom - (row + 1) * t] as const;
        const free = squares.filter(({ x }) => !fixed(x));
        for (const q of squares) if (fixed(q.x) && (on || !i)) square(...place(q), '#fff');
        if (on || !i) {
          hero(left + t, bottom - t, 0, 0, true, INK, 0, k);
          flag(pen, left + (COLUMNS - 0.7) * t, bottom - (last + 1) * t, t, t * 0.55);
        } else line([[left, bottom], [left + COLUMNS * t, bottom]], GREY, 2, [6, 7]);
        label(on ? `level ${first + i}` : i ? 'level 2: still empty' : 'level 1', left, bottom - t - 47 * k - 8);

        if (on) for (const q of free) { if (q.x < ENDS + now / EACH - 1e-6) square(...place(q), SUN); }
        else if (!i) {
          const done = Math.floor(now / CARRY), part = now / CARRY - done;
          free.slice(0, done).forEach((q) => square(...place(q), '#fff'));
          // The next square hangs at the pointer, on its way down from above.
          const [x, y] = place(free[done]!), way = glide(part, 0, 1);
          const sx = mix(W * 0.62, x, way), sy = mix(18, y, way);
          square(sx, sy, '#fff');
          pointer(pen, sx + t * 0.5, sy + t * 0.5, [{ x: sx, y: sy, w: t, h: t }]);
        }
      });
    },
  });
};
