import { pageValue } from '../lib/prompt';
import { drawEnemy, HILT, hitMarks, HOLD, swordsman } from './lib/game-dev';
import { SWORDS } from './lib/game-design';
import { box, outline } from './lib/shapes';
import { clamp, INK, mix, SUN, timeline, ZONE } from './lib/shared';
import type { DemoMeta, DemoModule } from './lib/types';

// Lengths are in units of the coyote at scale 1.
const SLOW = 2; // how many times slower than real life it plays
const BLADE = SWORDS[2];
const START = 28, ENEMY = 194;
const EDGE = ENEMY - 26; // where the hurtbox starts
const DEEP = 14; // how far into the hurtbox the sword goes when nothing stops it
const DOWN = 0.15, RUN = 0.25, SPEED = 280; // seconds until the sword comes down and until he runs, and units per second
const HURT = 0.12; // seconds to see the hit

export const meta: DemoMeta = {
  alt: 'The coyote attacks an enemy with a sword. A yellow box around the blade is the hitbox, a dashed box around the enemy is the hurtbox. The enemy is hurt only when the two boxes touch.',
  replay: 'Replay',
};

/** Where the attack ends: at the first touch of the two boxes, or with the sword deep in the enemy when they never touch. */
export function attack(size: number, on: boolean) {
  const touch = EDGE - HILT - (BLADE.long * size) / 100, last = EDGE + DEEP - HILT - BLADE.long;
  const hit = on && touch <= last;
  const x = hit ? touch : last;
  return { hit, x, gap: Math.round(EDGE - (x + HILT + BLADE.long)), end: RUN + (x - START) / SPEED + HURT }; // gap: from the tip of the sword to the hurtbox
}

export function hitboxText(size: number, on: boolean) {
  const slow = `Shown ${SLOW} times slower.`, value = pageValue(size, { unit: '%' });
  if (!on) return `Without it, the sword is only a picture: it goes into the enemy and nothing happens. ${slow}`;
  const { hit, gap } = attack(size, on);
  if (!hit) return `At ${value}, the sword goes into the enemy, but the hitbox does not reach the hurtbox: no hit. ${slow}`;
  if (gap > 20) return `At ${value}, the enemy is hurt while the sword is still far away. That feels unfair. ${slow}`;
  return `At ${value}, the boxes touch ${gap > 0 ? 'a little before the sword arrives' : gap < 0 ? 'when the sword is a little way in' : 'just as the sword arrives'}: the hit counts. ${slow}`;
}

export const create: DemoModule['create'] = (canvas, options) =>
  timeline(canvas, options, {
    slow: SLOW,
    length: (size, on) => attack(size, on).end + 0.15,
    rest: (size, on) => attack(size, on).end,
    say: hitboxText,
    draw(pen, u, size, on) {
      const { H, small, line, label, ground } = pen;
      const { hit, x: stop, end } = attack(size, on);
      const now = Math.min(u, end), k = small ? 2 : 2.8, y = H - (small ? 90 : 100);
      const x = Math.min(START + Math.max(0, now - RUN) * SPEED, stop), running = now > RUN && x < stop;
      const hurt = hit ? clamp((now - end + HURT) / 0.06) : 0;

      ground(y);
      drawEnemy(pen, ENEMY * k, y, k, hurt, hurt > 0);
      if (hurt === 1) hitMarks(pen, ENEMY * k, y, k);
      const left = EDGE * k, right = (2 * ENEMY - EDGE) * k, top = y - 40 * k;
      line([[left, y], [left, top], [right, top], [right, y]], INK, 2, [5, 6]);
      label('hurtbox', ENEMY * k, top - 10, { align: 'center' });

      const angle = mix(-0.75, 0, clamp((now - DOWN) / (RUN - DOWN)));
      swordsman(pen, x * k, y, k, angle, running ? SPEED : 0, u);
      if (!on || now < RUN) return; // the hitbox is there only during the attack
      const w = (BLADE.long * size * k) / 100, h = (BLADE.wide * size * k) / 100;
      const area = { x: (x + HILT) * k, y: y - HOLD * k - h / 2, w, h };
      box(pen, area, ZONE);
      outline(pen, area, SUN, 2);
      const lx = area.x + w * 0.75, ly = y - 60 * k;
      line([[lx, ly + 7], [lx, area.y - 5]], INK, 1.4);
      label('hitbox', lx, ly, { align: 'center' });
    },
  });
