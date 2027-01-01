import { pageValue } from '../lib/prompt';
import { drawSword } from './lib/game-design';
import { GREY, INK, SUN, timeline, type Pen } from './lib/shared';
import { fitted, readable } from './lib/text';
import { marker, measure } from './lib/time';
import type { DemoMeta, DemoModule } from './lib/types';

export const DRINK = 5, LASTS = 10; // seconds: when he drinks, and how long it works (the prompt has the same 10 s)
const SPAN = 20, END = 18; // seconds on the strip, and the still
const FASTER = 5;

export const meta: DemoMeta = {
  alt: 'The coyote walks to a drink. For 10 seconds its sword and the line of its strength are bigger, and then both go back to normal.',
  replay: 'Replay',
};

/** How strong he is at second u: 1 is normal. */
export const strength = (u: number, value: number, on: boolean) =>
  on && u >= DRINK && u < DRINK + LASTS ? 1 + value / 100 : 1;

export function buffText(value: number, on: boolean) {
  const faster = `Shown ${FASTER} times faster.`, same = 'the drink changes nothing, and the coyote hits as hard as before.';
  if (!on) return `Without it, ${same} ${faster}`;
  if (!value) return `At 0% ${same} ${faster}`;
  return `The drink makes the coyote ${pageValue(value, { unit: '%' })} stronger for ${LASTS} s. Then it is back to normal. ${faster}`;
}

function drink({ c }: Pen, x: number, floor: number, k: number, color: string) {
  c.save();
  c.translate(x, floor);
  c.scale(k, k);
  c.strokeStyle = c.fillStyle = color;
  c.lineWidth = 1.8;
  c.lineJoin = 'round';
  c.beginPath(); // bottle
  for (const [px, py] of [[-4, -26], [-4, -18], [-10, -10], [-10, -1], [10, -1], [10, -10], [4, -18], [4, -26]] as const) c.lineTo(px, py);
  c.closePath();
  c.stroke();
  c.fillRect(-10, -9, 20, 8);
  c.fillRect(-6, -29, 12, 4);
  c.restore();
}

export const create: DemoModule['create'] = (canvas, options) =>
  timeline(canvas, options, {
    slow: 1 / FASTER,
    length: () => END,
    rest: () => END,
    say: buffText,
    draw(pen, u, value, on) {
      const { c, W, px, small, line, label, hero } = pen;
      const size = readable(px, small ? 14 : 15), unit = size * px;
      const x = (s: number) => (small ? 14 : 24) + (s / SPAN) * (W - (small ? 28 : 48));
      const floor = small ? 112 : 148, k = small ? 1.2 : 1.6;
      const coyote = (s: number, color: string) => {
        drawSword(c, x(s) + (2 + 10 * strength(s, value, on)) * k, floor - 17 * k, -0.45, 0, { scale: k * strength(s, value, on), color });
        hero(x(s), floor, s === u && u < END ? 200 : 0, 0, true, color, u / FASTER, k);
      };
      drink(pen, x(DRINK), floor, k, u < DRINK ? INK : GREY);
      line([[0, floor], [W, floor]], INK, 2);
      // Copies of him from before the drink and from the middle of it, once he is past them.
      if (u > 6) coyote(2, GREY);
      if (u > 16) coyote(10, INK);
      coyote(u, INK);

      // His strength over the same seconds. The yellow piece is what the drink adds.
      const axis = small ? 280 : 340, normal = small ? 56 : 72;
      const y = (times: number) => axis - normal * times;
      const top = y(strength(DRINK, value, on)), end = Math.min(u, DRINK + LASTS), extra = on && value > 0 && u > DRINK;
      if (extra) {
        c.fillStyle = SUN;
        c.fillRect(x(DRINK), top, x(end) - x(DRINK), y(1) - top);
        line([[x(DRINK), y(1)], [x(end), y(1)]], INK, 2, [2, 6]);
        label(`+${pageValue(value, { unit: '%' })}`, x(DRINK), top - 9, { size });
      }
      const past = [0, DRINK, DRINK, DRINK + LASTS, DRINK + LASTS, SPAN].map((s, i) => [x(Math.min(s, u)), i === 2 || i === 3 ? top : y(1)] as [number, number]);
      if (extra) line(past.slice(0, u < DRINK + LASTS ? 4 : 6), INK, 3);
      else line([[x(0), y(1)], [x(u), y(1)]], INK, 3);
      line([[x(0), axis], [x(SPAN), axis]], INK, 2);
      marker(pen, x(u), axis);
      label('strength', x(0), y(1) - 10, { size: fitted(pen, 'strength', size, x(DRINK) - x(0) - 14) });
      if (extra && u >= DRINK + LASTS) {
        measure(pen, x(DRINK), x(DRINK + LASTS), axis + 18);
        label(`${LASTS} s`, x(DRINK + LASTS / 2), axis + 30 + unit * 0.8, { size, align: 'center' });
      }
    },
  });
