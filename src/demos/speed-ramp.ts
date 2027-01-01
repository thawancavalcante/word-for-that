import { pageValue } from '../lib/prompt';
import { dot } from './lib/shapes';
import { glide, GREY, hop, INK, SUN, timeline } from './lib/shared';
import type { DemoMeta, DemoModule } from './lib/types';

export const JUMP = 0.9; // seconds of the whole jump at normal speed
const GAP = 0.06; // seconds between two dots
const CLEAR = 0.11; // no dots in the first and last part of the jump, where he stands
const PIECES = 400;

export const meta: DemoMeta = {
  alt: 'The coyote jumps from left to right, with dots at equal moments along the way. Near the top the dots are close together. A line below shows the speed: normal, slow, normal.',
  replay: 'Replay',
  toggle: 'Speed ramp',
};

/** How much of the slow part has come at this part of the jump: 0 is normal speed, 1 is the slowest. */
const slowness = (part: number) => glide(part, 0.22, 0.2) - glide(part, 0.58, 0.2);

/** The speed at one part of the jump, from 0 to 1. 1 is normal speed. */
export const speedAt = (part: number, value: number, on: boolean) => (on ? 1 - (1 - value / 100) * slowness(part) : 1);

/** How much of the jump is done at second u, from 0 to 1. It adds up the same speed that the line shows. */
export function partAt(u: number, value: number, on: boolean) {
  for (let i = 0; i < PIECES; i++) {
    const takes = JUMP / PIECES / speedAt((i + 0.5) / PIECES, value, on);
    if (u < takes) return (i + u / takes) / PIECES;
    u -= takes;
  }
  return 1;
}

/** Seconds of the whole jump. */
export const lengthOf = (value: number, on: boolean) =>
  Array.from({ length: PIECES }, (_, i) => JUMP / PIECES / speedAt((i + 0.5) / PIECES, value, on)).reduce((a, b) => a + b);

const percent = (value: number) => pageValue(value, { unit: '%' });

const speedRampText = (value: number, on: boolean) =>
  on
    ? `Near the top, the jump slows down to ${percent(value)} of normal speed. Then it speeds up again. The time from dot to dot is always the same.`
    : 'Without it, the whole jump has the same speed, and the best moment is over at once. The time from dot to dot is always the same.';

export const create: DemoModule['create'] = (canvas, options) =>
  timeline(canvas, options, {
    slow: 1,
    length: lengthOf,
    rest: lengthOf,
    say: speedRampText,
    draw(pen, u, value, on) {
      const { W, H, px, small, line, label, hero, ground } = pen;
      const size = small ? 14 : 15, left = 24 + 38 * px, right = W - 40, x = (part: number) => left + part * (right - left);
      const floor = small ? 188 : 232, high = floor - (small ? 72 : 88), scale = small ? 1.1 : 1.4;
      const feet = (part: number) => floor - hop(part) * high;
      const now = partAt(u, value, on);
      const slow = (part: number) => on && slowness(part) > 0;

      ground(floor);
      const him = (part: number, color: string) => {
        const air = part > 0 && part < 1;
        hero(x(part), feet(part), air ? 1 : 0, air ? (part < 0.5 ? -1 : 1) : 0, !air, color, 0, scale);
      };
      for (const part of [0, 0.5]) if (now > part) him(part, GREY);
      for (let s = 0; s <= u + 1e-6; s += GAP) {
        const part = partAt(s, value, on);
        if (part < CLEAR || part > 1 - CLEAR) continue;
        dot(pen, x(part), feet(part) + 9, small ? 4 : 4.5, slow(part) ? SUN : INK);
      }
      him(now, INK);

      const zero = H - 16, full = floor + (small ? 42 : 50), y = (speed: number) => zero - speed * (zero - full);
      line([[left, y(1)], [right, y(1)]], GREY, 1.6, [5, 6]);
      line([[left, zero], [right, zero]], GREY, 1.6);
      const steps = 90, point = (i: number): [number, number] => [x(i / steps), y(speedAt(i / steps, value, on))];
      for (let i = 0; i < steps && i / steps < now; i++) line([point(i), point(i + 1)], slow((i + 0.5) / steps) ? SUN : INK, 3.4);
      const third = (n: number) => full + (n * (zero - full)) / 2 + size * px * 0.35;
      ['100%', 'speed', '0%'].forEach((text, n) => label(text, left - 10, third(n), { size, align: 'right' }));
      if (on && now > 0.5) label(percent(value), x(0.5), value < 50 ? y(value / 100) - 10 : y(value / 100) + 12 + size * px * 0.75, { size, align: 'center' });
    },
  });
