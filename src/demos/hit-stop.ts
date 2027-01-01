import { pageValue } from '../lib/prompt';
import { box, rays } from './lib/shapes';
import { clamp, INK, mix, SUN, timeline } from './lib/shared';
import { timeStrip } from './lib/time';
import type { DemoMeta, DemoModule } from './lib/types';

const HIT = 0.3; // seconds until the hit lands
const STRIDE = 0.04; // seconds the run is ahead when there is a freeze, so the legs are apart in it, as in the approved still

export const meta: DemoMeta = {
  alt: 'The coyote runs into a block. Both freeze for a moment when the hit lands, then the block flies off.',
  replay: 'Replay',
};

/** Scene time for real time u: it stops at the hit for `ms`, then goes on. */
export function sceneTime(u: number, ms: number) {
  const stop = ms / 1000;
  if (u < HIT) return { s: u, frozen: false };
  if (stop > 0 && u <= HIT + stop) return { s: HIT, frozen: true };
  return { s: u - stop, frozen: false };
}

/** The moment shown when still: the middle of the freeze, or the block flying when nothing freezes. */
export const restTime = (value: number, on: boolean) => (on && value > 0 ? HIT + value / 2000 : 0.44);

/** Where the legs are in the run at real time u. It stops during the freeze. */
export function runPhase(u: number, value: number, on: boolean) {
  const ms = on ? value : 0;
  return (sceneTime(u, ms).s + (ms > 0 ? STRIDE : 0)) * 1.4;
}

export const create: DemoModule['create'] = (canvas, options) =>
  timeline(canvas, options, {
    slow: 3,
    length: (ms) => HIT + ms / 1000 + 0.5,
    rest: restTime,
    say(ms, on) {
      if (!on) return 'Without it, the hit lands and the block flies off at once. Shown 3 times slower.';
      if (!ms) return 'At 0 ms nothing freezes: the block flies off at once. Shown 3 times slower.';
      return `Both freeze for ${pageValue(ms, { unit: 'ms' })} when the hit lands. Shown 3 times slower.`;
    },
    draw(pen, u, value, on) {
      const { c, W, H, label, ground, hero } = pen;
      const ms = on ? value : 0;
      const { s, frozen } = sceneTime(u, ms);
      const after = s - HIT; // seconds since the block was let go
      const push = after > 0 ? 1 - Math.exp(-after * 9) : 0;
      const y = H - 104, block = W * 0.6;
      ground(y);
      hero(mix(40, block - 66, clamp(s / HIT) ** 2) + push * 20, y, 300, 0, true, frozen ? SUN : INK, runPhase(u, value, on), 1.7);

      c.save();
      c.translate(block + push * W * 0.24, y - 34 - Math.sin(clamp(after / 0.45) * Math.PI) * 60);
      c.rotate(push * 1.6);
      box(pen, { x: -30, y: -34, w: 60, h: 68 }, '#fff', INK, 2, 12);
      c.restore();

      if (u >= HIT && after < 0.06) {
        rays(pen, block - 32, y - 76, [-2.5, -2.03, -1.56, -1.09, -0.62], 26.1, 58, ms ? SUN : INK, 3);
      }

      // Real time, one second wide, with the freeze marked.
      const x0 = 40, wide = W - 80, low = H - 40;
      const hit = x0 + HIT * wide, stop = (ms / 1000) * wide, now = x0 + Math.min(u, 1) * wide;
      timeStrip(pen, { x0, x1: x0 + wide, y: low, from: hit, to: hit + stop, now });
      label(ms ? `frozen ${pageValue(ms, { unit: 'ms' })}` : 'hit', hit + stop / 2, low - 18, { align: 'center' });
    },
  });
