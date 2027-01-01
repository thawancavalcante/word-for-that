import { pageValue } from '../lib/prompt';
import { arrow } from './lib/arrow';
import { box } from './lib/shapes';
import { clamp, INK, mix, SUN, timeline, type Pen } from './lib/shared';
import type { DemoMeta, DemoModule } from './lib/types';

const SWING = 0.7; // seconds of one swing down and up, if nothing slowed it
export const WHOLE = SWING * 4; // seconds in the whole width of the curve
const FALL = 0.4; // seconds of the move without the spring
const PULL = (2 * Math.PI) / SWING;
const SEEN = 0.012; // a pass smaller than this part of the way is thinner than the line, so nobody can see it

export const meta: DemoMeta = {
  alt: 'A box hangs from a spring. The pull takes it past its place, back and past it again, each time less, until it rests. A curve beside it shows where it was at each moment, with a number at each time it goes past.',
  replay: 'Replay',
  toggle: 'Spring',
};

/** How much the swinging is slowed. With a bounce of 100% nothing slows it and it never rests. */
const slowed = (bounce: number) => 1 - bounce / 100;

/** Where the box is, u seconds after it is let go. 0 is the start, 1 is its place. */
export function place(u: number, bounce: number, on: boolean) {
  if (!on) return clamp(u / FALL);
  const d = slowed(bounce), k = Math.sqrt(1 - d * d), angle = PULL * k * u;
  return 1 - Math.exp(-d * PULL * u) * (Math.cos(angle) + (d / k) * Math.sin(angle));
}

/** The first moment in which it is at its place. */
export function arrival(bounce: number) {
  const d = slowed(bounce);
  return (Math.PI - Math.acos(d)) / (PULL * Math.sqrt(1 - d * d));
}

/** How many times it goes past its place, to one side or the other, as far as can be seen. */
export function passes(bounce: number) {
  const d = slowed(bounce), less = Math.exp((-Math.PI * d) / Math.sqrt(1 - d * d)); // each pass is this part of the one before
  return Math.floor(Math.log(SEEN) / Math.log(less));
}

/** The moment in which a pass is the farthest from its place. The first pass is 1. */
export const farthestAt = (pass: number, bounce: number) => (pass * SWING) / 2 / Math.sqrt(1 - slowed(bounce) ** 2);

export function springText(bounce: number, on: boolean) {
  if (!on) return 'Without it, the box moves at one speed to its place and stops dead.';
  const n = passes(bounce), start = `With a bounce of ${pageValue(bounce, { unit: '%' })}, the box goes past its place`;
  return n === 1 ? `${start} once, comes back and rests.` : `${start} ${n} times, each time less, until it rests.`;
}

function coil({ line }: Pen, x: number, from: number, to: number) {
  const turns = 12, zigzag = Array.from({ length: turns }, (_, i): [number, number] => [x + (i % 2 ? 11 : -11), mix(from + 6, to - 6, (i + 0.5) / turns)]);
  line([[x, from], [x, from + 6], ...zigzag, [x, to - 6], [x, to]], INK, 1.8);
}

export const create: DemoModule['create'] = (canvas, options) =>
  timeline(canvas, options, {
    slow: 1,
    length: () => WHOLE + 0.1,
    rest: () => WHOLE,
    say: springText,
    draw(pen, u, bounce, on) {
      const { W, H, small, line, label, px } = pen;
      const roof = small ? 16 : 22, size = small ? 44 : 58, x = small ? 72 : 100;
      const start = roof + size * 1.2, home = small ? 224 : 268;
      const x0 = small ? 130 : 180, x1 = W - 40, low = H - 24;
      const height = (s: number) => mix(start, home, place(s, bounce, on));
      const t = Math.min(u, WHOLE), now = height(t);

      line([[x - 40, home], [x1, home]], INK, 1.6, [3, 7]);
      label('its place', x1, home - 20, { align: 'right' });

      // The curve: black on the way to its place, yellow from there on.
      const swings = on ? arrival(bounce) : WHOLE;
      const curve = (from: number, to: number, color: string) => {
        if (to <= from) return;
        const points = Math.ceil((to - from) * 60);
        line(Array.from({ length: points + 1 }, (_, i): [number, number] => {
          const s = mix(from, to, i / points);
          return [mix(x0, x1, s / WHOLE), height(s)];
        }), color, 3);
      };
      curve(swings, t, SUN);
      curve(0, Math.min(t, swings), INK);
      if (on) for (let pass = 1; pass <= passes(bounce); pass++) { // below the line, then above it, and so on
        const s = farthestAt(pass, bounce), below = pass % 2 === 1;
        if (t >= s) label(`${pass}`, mix(x0, x1, s / WHOLE), height(s) + (below ? 9 + 11 * px : -11), { align: 'center' });
      }
      arrow(pen, [[x0, low], [x1, low]], INK);
      label('time', x1, low - 20, { align: 'right' });

      line([[x - 34, roof], [x + 34, roof]], INK, 4);
      if (on) coil(pen, x, roof, now - size / 2);
      else line([[x, roof], [x, now - size / 2]], INK, 1.8);
      box(pen, { x: x - size / 2, y: now - size / 2, w: size, h: size }, '#fff', INK, 2.4);
    },
  });
