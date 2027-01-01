import { box, dot, ring } from './lib/shapes';
import { clamp, GREY, hop, INK, SUN, timeline, ZONE } from './lib/shared';
import { readable } from './lib/text';
import type { DemoMeta, DemoModule } from './lib/types';

const JUMP = 0.8; // seconds for one jump
export const PLAY = 5.5 * JUMP; // it ends in the middle of a jump
const LONG = 50, SHORT = 10; // minutes on the clocks: when it is just right, and when it is not

export const meta: DemoMeta = {
  alt: 'Three walls: one too low, one just right, one too high. At the right one the coyote goes on jumping for 50 minutes on the clock. At the others it stops after 10.',
  replay: 'Replay',
  toggle: 'Flow',
};

/** The walls, as a part of how high he can jump. */
export const WALLS = [
  { name: 'too easy', high: 0.2, right: false },
  { name: 'just right', high: 0.85, right: true },
  { name: 'too hard', high: 1.75, right: false },
];
export const shown = (on: boolean) => WALLS.filter((wall) => on || !wall.right);

/** Minutes on the clock of a wall at second u. The clock stops when he does. */
export const minutes = (u: number, right: boolean) => Math.min((u / PLAY) * LONG, right ? LONG : SHORT);

export const flowText = (on: boolean) => (on
  ? `At the wall that is just right, ${LONG} minutes go by and the coyote does not notice. At the others it stops after ${SHORT}. The clocks are sped up.`
  : `Without it, the walls are too low or too high for the coyote. It stops after ${SHORT} minutes. The clocks are sped up.`);

/** His jump number `n` at a wall: `side` goes from -1 (left of it) to 1, `up` from 0 to 1. */
export function jump(u: number, high: number, right: boolean) {
  const n = Math.floor(u / JUMP + 1e-6), way = u / JUMP - n;
  if (!right && n > 0) return { side: high > 1 ? -1 : 1, up: 0, dir: high > 1 ? -1 : 1, rising: false };
  const dir = n % 2 ? -1 : 1, up = hop(way);
  if (high > 1) return { side: -1 + 0.5 * Math.sin(Math.PI * way), up, dir, rising: way < 0.5 }; // against the wall and back
  return { side: dir * (2 * way - 1), up, dir, rising: way <= 0.5 + 1e-6 };
}

export const create: DemoModule['create'] = (canvas, options) => {
  const length = (_value: number, on: boolean) => (on ? PLAY : (SHORT / LONG) * PLAY + 0.4);
  return timeline(canvas, options, {
    slow: 1,
    length,
    rest: length,
    say: (_value, on) => flowText(on),
    draw(pen, u, _value, on) {
      const { c, W, H, px, small, line, label, hero } = pen;
      const size = readable(px, small ? 14 : 15), unit = size * px, k = small ? 1.05 : 1.45;
      const floor = H - 24 - unit, tall = 54 * k, reach = small ? 46 : 64, r = small ? 30 : 38, clock = r + 14;
      const walls = shown(on), wide = W / walls.length;
      walls.forEach(({ name, high, right }, i) => {
        const x = (i + 0.5) * wide, now = minutes(u, right);
        if (right) {
          c.fillStyle = ZONE;
          c.fillRect(x - wide / 2, 0, wide, H);
        }
        // The clock: how long he has played.
        const angle = (now / 60) * 2 * Math.PI - Math.PI / 2;
        dot(pen, x, clock, r, '#fff');
        c.fillStyle = right ? SUN : GREY;
        c.beginPath();
        c.moveTo(x, clock);
        c.arc(x, clock, r, -Math.PI / 2, angle);
        c.fill();
        ring(pen, x, clock, r, INK, 2.4);
        line([[x, clock - r * 0.8], [x, clock], [x + Math.cos(angle) * r * 0.8, clock + Math.sin(angle) * r * 0.8]], INK, 2.4);
        label(`${Math.round(now)} min`, x, clock + r + 6 + unit * 0.8, { size, align: 'center' });

        box(pen, { x: x - 6, y: floor - high * tall, w: 12, h: high * tall }, '#fff', INK, 2.4);
        const { side, up, dir, rising } = jump(u, high, right);
        c.save();
        c.translate(x + side * reach, floor - clamp(up) * tall);
        c.scale(dir, 1);
        hero(0, 0, 0, rising ? -1 : 1, up < 0.01, INK, 0, k);
        c.restore();
        label(name, x, floor + 12 + unit * 0.8, { size, align: 'center' });
      });
      line([[0, floor], [W, floor]], INK, 2);
    },
  });
};
