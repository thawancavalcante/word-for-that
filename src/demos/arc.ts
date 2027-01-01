import { pageValue } from '../lib/prompt';
import { clamp, GREY, hop, INK, mix, SUN, timeline } from './lib/shared';
import type { DemoMeta, DemoModule } from './lib/types';

const CROSS = 0.7; // seconds to get to the other side
const HOLD = 0.2; // seconds he stands there before the play is over
const COPIES = [0, 1 / 3, 2 / 3]; // moments that stay in the picture

export const meta: DemoMeta = {
  alt: 'The coyote gets from one ledge to another over a gap. A yellow curve shows the way of its ears. A dashed line below it is the straight way.',
  replay: 'Replay',
  toggle: 'Arc',
};

/** How far he is above the straight line when a part t of the way is done: 1 is the middle of the curve. */
export const bend = (t: number, on: boolean) => (on ? hop(t) : 0);

const arcText = (value: number, on: boolean) =>
  on ? `The coyote crosses the gap along a curve. The middle of the curve is ${pageValue(value, { unit: 'px' })} above the dashed straight line.`
    : 'Without it, the coyote crosses the gap in a straight line, like a box on a rail.';

export const create: DemoModule['create'] = (canvas, options) =>
  timeline(canvas, options, {
    slow: 1,
    length: () => CROSS + HOLD,
    rest: () => CROSS,
    say: arcText,
    draw(pen, u, value, on) {
      const { W, H, px, small, line, label, hero } = pen;
      const y = H - (small ? 42 : 80), size = small ? 1.15 : 1.6, side = small ? 52 : 84, high = value * px;
      const t = clamp(u / CROSS), ears = y - 46 * size - 3;
      const at = (k: number): [number, number] => [mix(side, W - side, k), ears - high * bend(k, on)]; // the way of his ears
      const coyote = (k: number, color: string) => {
        const air = on && k > 0 && k < 1, [x, top] = at(k);
        hero(x - 4 * size, y + top - ears, 0, k < 0.5 ? -1 : 0, !air, color, 0, size);
      };

      const edge = side + 32 * size;
      line([[0, y], [edge, y], [edge, H]], INK);
      line([[W, y], [W - edge, y], [W - edge, H]], INK);
      if (on) line([at(0), [at(1)[0], ears]], GREY, 2, [7, 7]);
      for (const k of COPIES) if (k < t) coyote(k, GREY);
      line(Array.from({ length: 41 }, (_, i) => at((i / 40) * t)), on ? SUN : INK, on ? 4 : 2);
      if (on && t > 0.5) {
        const [x, top] = at(0.5);
        line([[x, top + 6], [x, ears - 2]], INK, 2);
        for (const end of [top + 6, ears - 2]) line([[x - 6, end], [x + 6, end]], INK, 2);
        label(pageValue(value, { unit: 'px' }), x, top - 12, { align: 'center' });
      }
      coyote(t, INK);
    },
  });
