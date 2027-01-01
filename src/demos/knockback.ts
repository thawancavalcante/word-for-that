import { pageValue } from '../lib/prompt';
import { drawEnemy, hitMarks, swordsman } from './lib/game-dev';
import { clamp, GREY, mix, SUN, timeline } from './lib/shared';
import { measure } from './lib/time';
import type { DemoMeta, DemoModule } from './lib/types';

const SLOW = 2; // how many times slower than real life it plays
const HIT = 0.25, PUSH = 0.4; // seconds until the hit lands, and that the push lasts
const REACH = 101; // from the coyote to an enemy that the sword touches, at scale 1
const COPIES = [0, 0.25, 0.5]; // equal parts of the time of the push
const FAR = 100; // px: after a longer push the second hit has to wait
const MAX = 140;

export const meta: DemoMeta = {
  alt: 'The coyote hits an enemy with a sword. The enemy slides away from the coyote, fast at first and then slower. Gray copies show where it was. Without knockback it stays in front of the coyote.',
  replay: 'Replay',
};

/** How much of the push is done, from 0 to 1, at a part of its time. It starts fast and slows down. */
export const pushed = (part: number) => 1 - (1 - clamp(part)) ** 2;

export function knockbackText(px: number, on: boolean) {
  const slow = `Shown ${SLOW} times slower.`, value = pageValue(px, { unit: 'px' });
  if (!on) return `Without it, the hit lands, but the enemy stays right in front of the coyote. ${slow}`;
  if (!px) return `At ${value}, the hit lands, but the enemy does not move. ${slow}`;
  if (px > FAR) return `The hit pushes the enemy ${value} away. That is far: the coyote has to run before the next hit. ${slow}`;
  return `The hit pushes the enemy ${value} away. The push starts fast and stops softly. ${slow}`;
}

/** Where things stand in the figure, in world units. The enemy at the longest push still fits. */
export function layout(W: number, small: boolean, px: number) {
  const k = small ? 1.3 : 1.8, hero = (W - (REACH + 47) * k - MAX * px) / 2 + 25 * k;
  return { k, hero, enemy: hero + REACH * k };
}

export const create: DemoModule['create'] = (canvas, options) =>
  timeline(canvas, options, {
    slow: SLOW,
    length: () => HIT + PUSH + 0.1,
    rest: () => HIT + PUSH + 0.02, // the push is over
    say: knockbackText,
    draw(pen, u, value, on) {
      const { W, H, px, small, label, ground } = pen;
      const { k, hero, enemy } = layout(W, small, px), y = H * 0.64;
      const part = (u - HIT) / PUSH, far = on ? value * px : 0;
      const at = (p: number) => enemy + far * pushed(p);

      ground(y);
      if (far) for (const copy of COPIES) if (part > copy) drawEnemy(pen, at(copy), y, k, 0, false, GREY);
      drawEnemy(pen, at(part), y, k, clamp(part / 0.1), part >= 0);
      if (part >= 0 && !far) hitMarks(pen, at(part), y, k);
      swordsman(pen, hero, y, k, mix(-1.1, 0, clamp((u - HIT + 0.1) / 0.1)));

      if (!far || part <= 0) return;
      const low = y + 26;
      measure(pen, enemy, at(part), low, SUN, 3);
      if (part >= 1) label(`pushed ${pageValue(value, { unit: 'px' })}`, enemy + far / 2, low + 14 + 13 * px, { align: 'center' });
    },
  });
