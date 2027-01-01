import { pageValue } from '../lib/prompt';
import { bentHero, type Bend } from './lib/animation';
import { dot } from './lib/shapes';
import { clamp, INK, mix, SUN, timeline, ZONE } from './lib/shared';
import type { DemoMeta, DemoModule } from './lib/types';

const BREATH = 2; // seconds to breathe out and in again
export const WHOLE = BREATH * 2;
const BLINK = 1.8; // the moment he shuts his eye
const SHUT = 0.16; // seconds it stays shut
export const TOO_MUCH = 14; // px: from here he looks out of breath

export const meta: DemoMeta = {
  alt: 'The coyote stands and waits. Its chest, head and ears go up and down a little as it breathes. A yellow wave beside its nose shows this movement over time, with a mark where it blinks.',
  replay: 'Replay',
  toggle: 'Idle animation',
};

/** How far he has breathed in, from 0 to 1. */
export const breath = (u: number, on: boolean) => (on ? (1 + Math.cos((u / BREATH) * 2 * Math.PI)) / 2 : 0);

export const shut = (u: number, on: boolean) => on && u >= BLINK && u < BLINK + SHUT;

/** The chest gets taller and lifts the head. The legs and the belly stay where they are. */
export const lift = (by: number): Bend => (x, y) => [x, y - by * (x > -5 && y < -20 ? 1 : clamp((-9 - y) / 17))];

export function idleText(value: number, on: boolean) {
  if (!on) return 'Nobody presses a key. Without it, no part of the coyote moves, as if it were a photo.';
  return `Nobody presses a key. The coyote breathes: its head goes up and down by ${pageValue(value, { unit: 'px' })}. ${value >= TOO_MUCH ? 'That is too much: it looks out of breath.' : 'It also blinks once.'}`;
}

export const create: DemoModule['create'] = (canvas, options) =>
  timeline(canvas, options, {
    slow: 1,
    length: () => WHOLE,
    rest: () => WHOLE,
    say: idleText,
    draw(pen, u, value, on) {
      const { c, W, H, px, small, line, label, ground } = pen;
      const y = H - 44, size = small ? 3.7 : 4.6, x = small ? 104 : 140, far = value * px;
      const low = y - 28 * size, x0 = x + 28 * size, x1 = W - 34; // low: the top of his nose when he has breathed out
      const at = (s: number): [number, number] => [mix(x0, x1, s / WHOLE), low - far * breath(s, on)];

      if (on) {
        c.fillStyle = ZONE; // between the lowest and the highest place of his nose
        c.fillRect(x0, low - far, x1 - x0, far);
        const [bx] = at(BLINK);
        line([[bx, low + 8], [bx, low + 20]], INK, 2);
        label('blink', bx, low + 26 + 11 * px, { align: 'center' });
        label(pageValue(value, { unit: 'px' }), x1, low - far - 12, { align: 'right' });
      } else label('nothing moves', (x0 + x1) / 2, low - 14, { align: 'center' });
      label('time', x1, low + 26 + 11 * px, { align: 'right' });
      line(Array.from({ length: 81 }, (_, i) => at((i / 80) * u)), on ? SUN : INK, 2.4);
      if (pen.moving) dot(pen, ...at(u), 5, INK);

      bentHero(pen, { x, y, vx: 0, vy: 0, on: true }, lift((far * breath(u, on)) / size), INK, { scale: size, width: 1.4, shut: shut(u, on) });
      ground(y);
    },
  });
