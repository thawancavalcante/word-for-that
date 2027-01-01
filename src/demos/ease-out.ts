import { pageValue } from '../lib/prompt';
import { copies, moments } from './lib/animation';
import { box } from './lib/shapes';
import { clamp, GREY, INK, SUN, timeline } from './lib/shared';
import { markedPiece, marker } from './lib/time';
import type { DemoMeta, DemoModule } from './lib/types';

const SLOW = 4; // how many times slower than real life it plays
const LONGEST = 800; // ms, the whole width of the strip of time
const HOLD = 0.12; // seconds the panel stays at the end before the play is over

export const meta: DemoMeta = {
  alt: 'A panel slides across a track. Copies at equal moments are far apart at the start and close together at the end.',
  replay: 'Replay',
};

/** How far the panel is, from 0 to 1, when a part t of the time has passed. */
export const place = (t: number, on: boolean) => (on ? 1 - (1 - t) ** 2 : t);

/** From here on it is slower than a panel that keeps the same speed. */
export const SLOWING_FROM = 0.5;
export const slowing = (t: number, on: boolean) => on && t >= SLOWING_FROM;

/** Length of the strip of time, as a part of the whole width. */
export const stripLength = (ms: number) => ms / LONGEST;

export function easeText(ms: number, on: boolean) {
  const time = pageValue(ms, { unit: 'ms' });
  if (!on) return `Without it, the panel stops suddenly after ${time}. The time between copies is always the same. Shown ${SLOW} times slower.`;
  return `Fast, then slower until it stops, in ${time}. The time between copies is always the same. Shown ${SLOW} times slower.`;
}

export const create: DemoModule['create'] = (canvas, options) =>
  timeline(canvas, options, {
    slow: SLOW,
    length: (ms) => ms / 1000 + HOLD,
    rest: (ms) => ms / 1000,
    say: easeText,
    draw(pen, u, ms, on) {
      const { W, H, small, line, label } = pen;
      const t = clamp(u / (ms / 1000));
      const x0 = 40, wide = W - 80, y = H - 104, low = H - 40;
      const w = small ? 78 : 100, h = small ? 146 : 184;
      const at = (part: number) => x0 + place(part, on) * (wide - w);

      const sheet = (x: number, stroke: string, width: number) => box(pen, { x, y: y - h, w, h }, '#fff', stroke, width, [12, 12, 0, 0]);
      copies(pen, y, t, at, (x, part, now) => {
        const slow = part < 1 && slowing(part, on);
        sheet(x, slow ? SUN : now ? INK : GREY, now ? 2.4 : slow ? 2.6 : 1.6);
      });
      const x = at(t);
      for (const [i, long] of [0.45, 1, 1, 0.7].entries()) {
        const row = y - h + 28 + i * (small ? 26 : 32);
        line([[x + 16, row], [x + 16 + (w - 32) * long, row]], INK, i ? 1.6 : 4);
      }

      if (on) {
        label('fast', x0, y - h - 14);
        if (slowing(t, on)) label('slows down', x0 + wide, y - h - 14, { align: 'right' });
      } else label('same speed', W / 2, y - h - 14, { align: 'center' });

      const long = stripLength(ms) * wide, now = x0 + t * long;
      if (on) markedPiece(pen, x0 + long * SLOWING_FROM, x0 + long, low); // under the line and its marks
      moments(pen, x0, x0 + long, low);
      label(pageValue(ms, { unit: 'ms' }), x0, low - 20);
      marker(pen, now, low);
    },
  });
