import { pageValue } from '../lib/prompt';
import { GREY, INK, timeline } from './lib/shared';
import { markedPiece } from './lib/time';
import type { DemoMeta, DemoModule } from './lib/types';

const SLOW = 2; // how many times slower than real life it plays
const END = 1; // seconds that they run
const EVERY = 0.1; // seconds from mark to mark
const LONG = 400; // ms: more than this feels heavy

export const meta: DemoMeta = {
  alt: 'Two coyotes start to run together. The upper one is at full speed at once. The lower one speeds up first, so the marks of its way start close together and it stays a little behind. Without acceleration, both run side by side.',
  replay: 'Replay',
  toggle: 'Acceleration',
};

/** How far he is after t seconds, when he needs `ms` to reach full speed. 1 is the way of one second at full speed. */
export function way(t: number, ms: number) {
  const ramp = ms / 1000;
  return t < ramp ? t ** 2 / (2 * ramp) : t - ramp / 2;
}

export function accelerationText(ms: number, on: boolean) {
  const value = pageValue(ms, { unit: 'ms' }), end = `One mark every ${EVERY * 1000} ms. Shown ${SLOW} times slower.`;
  if (!on) return `Without it, both coyotes go from zero to full speed at once, like machines. ${end}`;
  if (!ms) return `At ${value}, both coyotes are at full speed at once, like machines. ${end}`;
  return `The lower coyote reaches full speed after ${value}.${ms > LONG ? ' That is long: it feels heavy.' : ''} ${end}`;
}

export const create: DemoModule['create'] = (canvas, options) =>
  timeline(canvas, options, {
    slow: SLOW,
    length: () => END + 0.1,
    rest: () => END,
    say: accelerationText,
    draw(pen, u, value, on) {
      const { W, H, px, small, line, label, ground, hero } = pen;
      const now = Math.min(u, END), ms = on ? value : 0, k = small ? 1.2 : 1.6;
      const start = 32 * k, x = (t: number, ramp: number) => start + way(t, ramp) * (W - 62 * k);
      const lane = (y: number, ramp: number, color: string) => {
        ground(y);
        for (let i = 0; i * EVERY <= now + 1e-6; i++) line([[x(i * EVERY, ramp), y], [x(i * EVERY, ramp), y + 9]], INK, 2);
        label(ramp ? 'speeds up first' : 'full speed at once', 12, y - 47 * k - 8);
        hero(x(now, ramp), y, 300, 0, true, color, u, k);
      };
      lane(H * 0.33, 0, GREY);
      const low = H * 0.76;
      lane(low, ms, INK);
      if (!ms) return;
      // Where he is still speeding up.
      markedPiece(pen, start, x(Math.min(now, ms / 1000), ms), low + 24);
      label(`${pageValue(ms, { unit: 'ms' })} to full speed`, start, low + 38 + 13 * px);
    },
  });
