import { climb, climbTime, drawFireball, drawHeart, drawSword, SWORDS } from './lib/game-design';
import { box } from './lib/shapes';
import { INK, SUN, timeline } from './lib/shared';
import { readable } from './lib/text';
import type { DemoMeta, DemoModule } from './lib/types';

type Thing = 'small sword' | 'more life' | 'fireballs' | 'big sword';
const THINGS: Thing[] = ['small sword', 'more life', 'fireballs', 'big sword'];
const HOLD = 0.3; // seconds at the end

export const meta: DemoMeta = {
  alt: 'Four levels as stairs. Each level adds one new thing on top of what the coyote already has: a small sword, more life, fireballs and a big sword.',
  replay: 'Replay',
  toggle: 'Progression',
};

/** What he has at a level from 1 to 4. */
export const has = (level: number, on: boolean) => THINGS.slice(0, on ? level : 1);

export const progressText = (on: boolean) => (on
  ? 'The coyote starts with a small sword. Each new level adds one thing, and the coyote keeps the others: more life, fireballs, a big sword.'
  : 'Without it, level 4 is the same as level 1. The coyote still has only the small sword.');

export const create: DemoModule['create'] = (canvas, options) => {
  const end = climbTime(THINGS.length) + HOLD;
  return timeline(canvas, options, {
    slow: 1,
    length: () => end,
    rest: () => end,
    say: (_value, on) => progressText(on),
    draw(pen, u, _value, on) {
      const { c, W, px, small, line, label, hero } = pen;
      const size = readable(px, small ? 14 : 15), unit = size * px;
      const side = small ? 14 : 30, wide = (W - 2 * side) / 4, tall = small ? 54 : 60, floor = small ? 298 : 354, k = small ? 1.1 : 1.45;
      const tops = THINGS.map((_, i) => ({ x: side + (i + 0.5) * wide, y: floor - has(i + 1, on).length * tall }));
      const now = climb(tops, u);
      const draw: Record<Thing, (x: number, y: number) => void> = {
        'small sword': (x, y) => drawSword(c, x - SWORDS[0].long / 2, y, 0, 0, { scale: 1.1 }),
        'more life': (x, y) => drawHeart(c, x, y, tall * 0.26),
        fireballs: (x, y) => drawFireball(c, x + tall * 0.14, y, tall * 0.17),
        'big sword': (x, y) => drawSword(c, x - SWORDS[2].long / 2, y, 0, 2, { scale: 1.1 }),
      };
      tops.slice(0, now.i + 1).forEach(({ x }, i) => {
        has(i + 1, on).forEach((thing, row) => {
          const y = floor - (row + 1) * tall;
          box(pen, { x: x - wide / 2, y, w: wide, h: tall }, row && row === i ? SUN : '#fff', INK, 2.4); // yellow is what is new at this level
          draw[thing](x, y + tall / 2);
        });
        label(`level ${i + 1}`, x, floor + 14 + unit * 0.8, { size, align: 'center' });
      });
      line([[0, floor], [W, floor]], INK, 2);
      hero(now.x, now.y, 0, now.vy, now.on, INK, 0, k);
    },
  });
};
