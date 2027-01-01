import { pageValue } from '../lib/prompt';
import { drawEnemy } from './lib/game-dev';
import { dot } from './lib/shapes';
import { INK, mix, SUN, timeline, ZONE } from './lib/shared';
import { measure } from './lib/time';
import { textWidth } from './lib/text';
import type { DemoMeta, DemoModule } from './lib/types';

const WALK = 1.3; // seconds until the guard notices him, or until he stands in front of the guard
const AFTER = 0.5; // seconds that the end stays
export const HALF = 0.5; // half of the angle of the cone, in radians
const FARTHEST = 200; // px: the longest reach
const EYES = { x: -9, y: 14 }, NOSE = { x: 25, y: 27 }; // of the guard and the coyote, at scale 1

export const meta: DemoMeta = {
  alt: 'The coyote walks towards a guard. A yellow area in the shape of a cone starts at the eyes of the guard. As soon as the nose of the coyote is inside it, the guard notices the coyote. A longer reach makes the area longer. Without a vision cone, the coyote stands right in front of the guard, and nothing happens.',
  replay: 'Replay',
  toggle: 'Vision cone',
};

/** Where the coyote stands when his nose enters the cone. The eyes are at 0, and the cone goes to the left. */
export function noticedAt(reach: number, k: number) {
  return -Math.sqrt(reach ** 2 - ((NOSE.y - EYES.y) * k) ** 2) - NOSE.x * k; // his nose is higher than the eyes of the guard
}

export function visionText(px: number, on: boolean) {
  if (!on) return 'Without it, the guard never notices the coyote, not even right in front of his eyes.';
  return `The yellow area reaches ${pageValue(px, { unit: 'px' })}. As soon as the coyote touches it, the guard notices the coyote. Outside it, the coyote is safe.`;
}

export const create: DemoModule['create'] = (canvas, options) =>
  timeline(canvas, options, {
    slow: 1,
    length: () => WALK + AFTER,
    rest: () => WALK,
    say: visionText,
    draw(pen, u, value, on) {
      const { c, W, H, px, small, line, label, ground, hero } = pen;
      const k = small ? 1.25 : 1.5, y = H * 0.7, guard = (W + FARTHEST * px + (25 + NOSE.x - EYES.x - 22) * k) / 2; // with the longest reach, all of it is in the middle
      const ex = guard + EYES.x * k, ey = y - EYES.y * k, reach = value * px;
      const stop = on ? ex + noticedAt(reach, k) : guard - 54 * k, part = Math.min(1, u / WALK);
      const noticed = on && part === 1;

      if (on) {
        const edge = Array.from({ length: 21 }, (_, i): [number, number] => {
          const a = mix(-HALF, HALF, i / 20);
          return [ex - Math.cos(a) * reach, ey + Math.sin(a) * reach];
        });
        c.save();
        c.beginPath();
        c.rect(0, 0, W, y); // it ends at the ground
        c.clip();
        c.beginPath();
        for (const [a, b] of [[ex, ey], ...edge] as const) c.lineTo(a, b);
        c.closePath();
        c.fillStyle = ZONE;
        c.fill();
        line([[ex, ey], ...edge, [ex, ey]], SUN, 2.6);
        c.restore();
      }
      ground(y);
      drawEnemy(pen, guard, y, k);
      const x = mix(-30 * k, stop, part);
      hero(x, y, part < 1 ? 200 : 0, 0, true, INK, u, k);

      const above = y - 50 * k;
      if (noticed) { // the sign of a guard who has noticed something
        line([[guard, above], [guard, above - 20 * k]], INK, 5);
        dot(pen, guard, above + 8 * k, 2.6 * k, INK);
      }
      const words = on ? 'notices it' : 'notices nothing', room = W - 12 - textWidth(pen, words, 15) / 2;
      if (part === 1) label(words, Math.min(guard, room), above - (on ? 20 * k + 12 : 10), { align: 'center' });
      if (!on) return;
      const low = y + 24;
      measure(pen, ex - reach, ex, low, SUN, 3);
      label(pageValue(value, { unit: 'px' }), ex - reach / 2, low + 14 + 13 * px, { align: 'center' });
    },
  });
