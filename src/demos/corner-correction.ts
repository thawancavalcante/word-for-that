import { pageValue } from '../lib/prompt';
import { clearOf, trail } from './lib/game-dev';
import { box } from './lib/shapes';
import { clamp, GREY, INK, mix, SUN, timeline } from './lib/shared';
import type { DemoMeta, DemoModule } from './lib/types';

const SLOW = 2; // how many times slower than real life it plays
const UP = 0.4, NUDGE = 0.08, OVER = 0.3; // seconds to the top of the jump, for the move to the side, and from the top to the landing
const END = UP + NUDGE + OVER;
export const CLIP = 10; // px: how much of him is under the block
const LONG = 24; // px: with more, even a clear hit does not stop him

// Lengths are px of the page, like the control.
export const SCALES = { small: 1.4, big: 1.8 }; // of the coyote
/** At this scale: from his middle to the tip of his nose, and how high his head is where the corner touches it. */
export const body = (scale: number) => ({ nose: 25 * scale, head: 34 * scale - (11 * scale - CLIP) * 0.6 }); // his forehead goes down by 0.6 for each step to the front
export const THICK = 18; // the block
const SIDE = 66; // how far from the corner he lands on the block

export const meta: DemoMeta = {
  alt: 'The coyote jumps up beside a block, and the front of its head hits the corner. With corner correction it moves a little to the side, goes on and lands on the block. Without that, it falls back to the ground.',
  replay: 'Replay',
};

export const passes = (px: number, on: boolean) => on && px >= CLIP;

export function cornerText(px: number, on: boolean) {
  const slow = `Shown ${SLOW} times slower.`, value = pageValue(px, { unit: 'px' }), clip = `${pageValue(CLIP, { unit: 'px' })} of the head`;
  if (!on) return `Without it, ${clip} under the block are enough to stop the jump, and the coyote falls. ${slow}`;
  if (!passes(px, on)) return `Only ${clip} hit the block, but ${value} is the limit: the coyote falls. ${slow}`;
  if (px > LONG) return `The limit is ${value}: that is a lot. Even a clear hit would not stop the coyote. ${slow}`;
  return `Only ${clip} hit the block. The limit is ${value}, so the game moves the coyote aside and the jump goes on. ${slow}`;
}

/** Where his feet are at a moment: x from the corner of the block, and how high over the ground. `top` is how high the block is. */
export function jump(t: number, top: number, past: boolean, scale: number) {
  const { nose, head } = body(scale), start = CLIP - nose, hit = top - THICK - head;
  const high = hit + 46 * scale + 8; // his feet go over the ears of the grey copy
  const at = UP * (1 - Math.sqrt(1 - hit / high)); // when his head touches the corner
  if (t <= at) return { x: start, y: high * (1 - (1 - t / UP) ** 2), hit: false, air: t > 0, rising: true };
  if (!past) {
    const k = clamp((t - at) / OVER);
    return { x: start - 53 * scale * k, y: hit * (1 - k ** 2), hit: true, air: k < 1, rising: false };
  }
  const x = start - CLIP * clamp((t - at) / NUDGE), rise = Math.max(at, t - NUDGE); // he waits at the corner while he moves aside
  if (rise < UP) return { x, y: high * (1 - (1 - rise / UP) ** 2), hit: true, air: true, rising: true };
  const k = clamp((rise - UP) / OVER);
  return { x: mix(x, SIDE, k), y: mix(high, top, k ** 2), hit: true, air: k < 1, rising: false };
}

export const create: DemoModule['create'] = (canvas, options) =>
  timeline(canvas, options, {
    slow: SLOW,
    length: () => END + 0.1,
    rest: () => END,
    say: cornerText,
    draw(pen, u, value, on) {
      const { W, H, px, small, label, ground, hero } = pen;
      const now = Math.min(u, END), past = passes(value, on), scale = small ? SCALES.small : SCALES.big, k = scale * px;
      const floor = H * 0.87, corner = W * (small ? 0.52 : 0.46), top = (H * 0.44) / px;
      const feet = (t: number): [number, number] => {
        const { x, y } = jump(t, top, past, scale);
        return [corner + x * px, floor - y * px];
      };
      const block = { x: corner, y: floor - top * px, w: W - corner + 5, h: THICK * px }; // it goes on beside the figure

      box(pen, block, '#fff');
      if (on && value) box(pen, { ...block, w: value * px }, SUN);
      box(pen, block, 'transparent', INK, 2.4);
      if (on && value) label(`limit ${pageValue(value, { unit: 'px' })}`, corner + 18 * px, block.y + block.h + 18 * px);
      ground(floor);

      // His way, and a grey copy where his head touched the corner.
      const [x, y] = feet(now), pose = jump(now, top, past, scale), until = clearOf(feet, 0, now, x, y, k);
      const step = 1 / 480, count = Math.ceil(now / step);
      const first = Array.from({ length: count }, (_, i) => i * step).find((t) => jump(t, top, past, scale).hit);
      trail(pen, feet, 0, until, INK, [2, 6]);
      if (first !== undefined) {
        const [cx, cy] = feet(first - step);
        if (Math.hypot(x - cx, y - cy) > 30 * px) hero(cx, cy, 0, -1, false, GREY, 0, k);
        if (past) trail(pen, feet, first, Math.min(now, first + NUDGE), SUN);
      }
      hero(x, y, 0, pose.rising ? -1 : 1, !pose.air, INK, u, k);
    },
  });
