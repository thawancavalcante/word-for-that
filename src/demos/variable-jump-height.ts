import { pageValue } from '../lib/prompt';
import { clearOf, trail } from './lib/game-dev';
import { box } from './lib/shapes';
import { INK, SUN, timeline } from './lib/shared';
import type { DemoMeta, DemoModule } from './lib/types';

const SLOW = 3; // how many times slower than real life it plays
const RISE = 0.16; // seconds that a tap goes up. Heights are in hops: the height of that jump
const HIGH = 300; // ms: a longer hold looks like flying

export const meta: DemoMeta = {
  alt: 'Two jumps side by side. On the left the jump button is tapped, on the right it is held. With variable jump height the tap gives a small hop and the hold a high jump. Without it, both jumps are equally high.',
  replay: 'Replay',
  toggle: 'Variable jump height',
};

/** Height in hops, t seconds after the press: he rises at full speed while the button counts as held, then slows down and falls. */
export function height(t: number, hold: number) {
  if (t <= hold) return (2 * t) / RISE;
  return Math.max(0, (2 * hold) / RISE + 1 - ((t - hold) / RISE - 1) ** 2);
}

/** Seconds from the press to the landing. */
export const inAir = (hold: number) => hold + RISE * (1 + Math.sqrt((2 * hold) / RISE + 1));

/** The highest point of the held jump: the end of the figure. */
export const topAt = (hold: number) => hold + RISE;

/** How long the rise of each jump lasts, in seconds of holding. Without the effect the button makes no difference. */
export const holds = (ms: number, on: boolean) => ({ tap: on ? 0 : ms / 1000, held: ms / 1000 });

export function heightText(ms: number, on: boolean) {
  const slow = `Shown ${SLOW} times slower.`, value = pageValue(ms, { unit: 'ms' });
  if (!on) return `Without it, every jump has the same height, even with a quick tap. ${slow}`;
  if (!ms) return `At ${value}, holding the button adds nothing: both jumps are the same small hop. ${slow}`;
  const times = Number(height(topAt(ms / 1000), ms / 1000).toFixed(1));
  return `When the button is held for ${value}, the coyote jumps ${times} times as high as with a tap.${ms > HIGH ? ' That looks more like flying.' : ''} ${slow}`;
}

export const create: DemoModule['create'] = (canvas, options) =>
  timeline(canvas, options, {
    slow: SLOW,
    length: (ms) => topAt(ms / 1000) + 0.05,
    rest: (ms) => topAt(ms / 1000),
    say: heightText,
    draw(pen, u, ms, on) {
      const { W, H, small, line, label, ground, hero } = pen;
      const y = H - (small ? 92 : 100), low = y + 34, size = small ? 1.2 : 1.5;
      const hop = small ? 29 : 34, speed = small ? 270 : 400; // world units for a hop, and per second to the right
      const { tap, held } = holds(ms, on), now = Math.min(u, topAt(held));
      const jumps = [
        { x0: W * 0.13, rise: tap, pressed: 0, name: 'tap' },
        { x0: W * 0.56, rise: held, pressed: held, name: ms ? `hold ${pageValue(ms, { unit: 'ms' })}` : 'hold' },
      ];

      ground(y);
      for (const { x0, rise, pressed, name } of jumps) {
        const end = Math.min(now, inAir(rise));
        const at = (t: number): [number, number] => [x0 + speed * t, y - hop * height(t, rise)];
        const lit = on ? Math.min(end, pressed) : 0; // the part of the rise that comes from holding
        const [x, feet] = at(end), air = now < inAir(rise);
        trail(pen, at, lit, clearOf(at, lit, end, x, feet, size), INK, [2, 6]);
        trail(pen, at, 0, lit, SUN);
        hero(x, feet, 0, end < topAt(rise) ? -1 : 1, !air, INK, u, size);

        // How long the button is down.
        const to = x0 + Math.min(now, pressed) * (small ? 420 : 560);
        if (to > x0) box(pen, { x: x0, y: low - 9, w: to - x0, h: 18 }, on ? SUN : INK);
        else line([[x0, low - 9], [x0, low + 9]], INK, 5);
        label(name, x0, low + 15 + 15 * pen.px);
      }
    },
  });
