import { pageValue } from '../lib/prompt';
import { arrow } from './lib/arrow';
import { clamp, GREY, hop, INK, mix, SUN, timeline } from './lib/shared';
import { timeStrip } from './lib/time';
import type { DemoMeta, DemoModule } from './lib/types';

const SLOW = 2; // how many times slower than real life it plays
const STILL = 9; // a time above 5 means the still, with the crouch and the jump together
const AFTER = 0.15; // seconds he stands after landing
const RISE = 0.05; // seconds to stretch his legs again when he leaves the ground

export const LEAD = 0.3; // seconds he stands before anything happens
export const AIR = 0.5; // seconds in the air

/** Seconds from the start until he stands again. */
export const playLength = (value: number, on: boolean) => LEAD + (on ? value / 1000 : 0) + AIR + AFTER;

const STRIP = playLength(600, true); // seconds in the whole width of the strip: the longest play

/** A moment on the strip of time, as a part of its width. */
export const onStrip = (seconds: number) => seconds / STRIP;

/** Where the crouch starts and ends on the strip. */
export const crouchBlock = (value: number) => ({ from: onStrip(LEAD), to: onStrip(LEAD + value / 1000) });

export const meta: DemoMeta = {
  alt: 'The coyote crouches, then shoots up. The time it crouches is marked on a strip of time.',
  replay: 'Replay',
};

/** Where he is u seconds after the start: how deep the crouch is and how high the jump, both from 0 to 1. */
export function pose(u: number, value: number, on: boolean) {
  const wait = on ? value / 1000 : 0;
  const crouched = u - LEAD, up = crouched - wait; // seconds since each one began
  if (up >= 0) {
    const k = clamp(up / AIR);
    return { crouching: false, depth: on ? 1 - clamp(up / RISE) : 0, height: hop(k), rising: k < 0.5, air: k > 0 && k < 1 };
  }
  // He goes down in the first 40% of the crouch, then holds it.
  const depth = crouched > 0 ? 1 - (1 - clamp(crouched / (wait * 0.4))) ** 2 : 0;
  return { crouching: crouched >= 0, depth, height: 0, rising: false, air: false };
}

export function anticipationText(value: number, on: boolean) {
  if (!on) return `Without it, the coyote goes up from standing, with no warning. Shown ${SLOW} times slower.`;
  return `The coyote crouches for ${pageValue(value, { unit: 'ms' })}, then shoots up. Shown ${SLOW} times slower.`;
}

export const create: DemoModule['create'] = (canvas, options) =>
  timeline(canvas, options, {
    slow: SLOW,
    length: playLength,
    rest: () => STILL,
    say: anticipationText,
    draw(pen, u, value, on) {
      const { c, W, H, small, label, ground, hero } = pen;
      const still = u > 5, block = crouchBlock(on ? value : 0);
      const y = H - 104, low = H - 40, x = W / 2, top = small ? 144 : 160;
      const size = small ? 1.7 : 2, standing = 46 * size, crouched = 32 * size; // from the ground to the tips of his ears
      const coyote = (depth: number, height: number, color: string, air = false, rising = false) => {
        c.save();
        c.beginPath();
        c.rect(0, 0, W, y);
        c.clip(); // his legs fold out of sight behind the ground, so his head keeps its shape
        c.translate(x, y - height * top);
        c.scale(1 + depth * 0.1, 1 - depth * 0.2);
        hero(0, depth * 6 * size, 0, rising ? -1 : 1, !air, color, 0, size);
        c.restore();
      };

      ground(y);
      if (still) {
        coyote(0, 1, GREY, true, true);
        coyote(on ? 1 : 0, 0, on ? SUN : INK);
        const head = y - (on ? crouched : standing), to = y - top + 8;
        arrow(pen, [[x, head - 10], [x, to]], INK, { dash: [2, 6] });
        if (on) { // the small move the other way
          const back = x - 19 * size, tip = y - crouched + 4;
          arrow(pen, [[back, y - standing - 6], [back, tip]], SUN);
        }
        label(on ? 'then up' : 'up', x + 34 * size, y - top - 17 * size);
        label(on ? 'first down' : 'no warning', x + 34 * size, y - (on ? 12 : 17) * size);
      } else {
        const now = pose(u, value, on);
        coyote(now.depth, now.height, now.crouching ? SUN : INK, now.air, now.rising);
      }

      // Real time, with the crouch marked.
      const x0 = 40, at = (part: number) => mix(x0, W - x0, part);
      const begin = at(block.from), end = at(block.to), now = at(onStrip(u));
      timeStrip(pen, { x0, x1: W - x0, y: low, from: begin, to: end, now });
      label(on ? `crouch ${pageValue(value, { unit: 'ms' })}` : 'jump', (begin + end) / 2, low - 20, { align: 'center' });
    },
  });
