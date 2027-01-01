import { copies, speedCurve, STEPS } from './lib/animation';
import { box } from './lib/shapes';
import { clamp, glide, GREY, INK, SUN, timeline } from './lib/shared';
import { measure } from './lib/time';
import type { DemoMeta, DemoModule } from './lib/types';

const RIDE = 2; // seconds from the first to the last copy
const HOLD = 0.2; // seconds the box stays at the end before the play is over

export const meta: DemoMeta = {
  alt: 'A box slides along the floor. Copies at equal moments are all the same distance apart. Below, a line of its speed is flat.',
  replay: 'Replay',
  toggle: 'Linear',
};

/** How far the box is, from 0 to 1, when a part t of the time has passed. */
export const place = (t: number, on: boolean) => (on ? t : glide(t, 0, 1));

const linearText = (on: boolean) =>
  `${on ? 'The box moves at the same speed all the way.' : 'Without it, the box speeds up and slows down.'} The time between copies is always the same.`;

export const create: DemoModule['create'] = (canvas, options) =>
  timeline(canvas, options, {
    slow: 1,
    length: () => RIDE + HOLD,
    rest: () => RIDE,
    say: (_, on) => linearText(on),
    draw(pen, u, _, on) {
      const { W, H, small, line, label } = pen;
      const t = clamp(u / RIDE), x0 = 40, x1 = W - 40, y = small ? 144 : 184, w = small ? 42 : 60;
      const at = (part: number) => x0 + place(part, on) * (x1 - x0 - w);
      copies(pen, y, t, at, (x, _, now) => {
        box(pen, { x, y: y - w, w, h: w }, '#fff', now ? INK : GREY, now ? 2.4 : 1.6);
        line([[x + w * 0.35, y - w * 0.75], [x + w * 0.65, y - w * 0.75]], now ? INK : GREY, 1.6); // the tape of a parcel
      });

      const above = y - w - 16;
      if (on) {
        for (let i = 1; i <= STEPS && i / STEPS <= t; i++) measure(pen, at((i - 1) / STEPS), at(i / STEPS), above, SUN, 2.4);
        label('always the same distance', x0, above - 20);
      } else for (const [text, x, align] of [['slow', x0, 'left'], ['fast', W / 2, 'center'], ['slow', x1, 'right']] as const) label(text, x, above, { align });
      speedCurve(pen, { x0, x1, y: H - 52, h: small ? 84 : 100 }, t, (part) => place(part, on), () => on);
    },
  });
