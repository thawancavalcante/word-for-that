import { pageValue } from '../lib/prompt';
import { GREY, INK, SUN, timeline } from './lib/shared';
import type { DemoMeta, DemoModule } from './lib/types';

const SLOW = 10; // how many times slower than real life it plays
export const RUN = 0.2; // seconds that the coyotes run
export const RATES = { slow: 30, fast: 60 }; // frames per second of the two computers

export const meta: DemoMeta = {
  alt: 'The same run on two computers. The slow one shows 30 frames a second, the fast one 60. With delta time, the slow computer makes few long steps and the fast one many short steps, and both coyotes are at the same place. Without it, all steps are equally long, and the coyote on the slow computer is only halfway.',
  replay: 'Replay',
  toggle: 'Delta time',
};

/** How many frames a computer has shown after t seconds. */
export const frames = (t: number, rate: number) => Math.floor(Math.min(t, RUN) * rate + 1e-6);
/** How long one step is. 1 is the whole way. With delta time it grows with the time since the last frame. Without it, it is always the step that is right for the fast computer. */
export const step = (rate: number, on: boolean) => 1 / RUN / (on ? rate : RATES.fast);

export const deltaText = (on: boolean) => `${on
  ? 'On both computers, the coyote gets equally far: few long steps or many short ones. 1,000 ms is one second.'
  : 'Without it, all steps are equally long. On the slow computer, half the frames mean half the way.'} Shown ${SLOW} times slower.`;

export const create: DemoModule['create'] = (canvas, options) =>
  timeline(canvas, options, {
    slow: SLOW,
    length: () => RUN + 0.02,
    rest: () => RUN,
    say: (_value, on) => deltaText(on),
    draw(pen, u, _value, on) {
      const { W, H, px, small, line, label, ground, hero } = pen;
      const k = small ? 1.1 : 1.45, start = 32 * k, wide = W - 66 * k;
      const lanes = [{ name: 'slow', y: H * 0.34 }, { name: 'fast', y: H * 0.83 }] as const;

      // The place where both should be at the end.
      line([[start + wide, lanes[0].y - 52 * k], [start + wide, lanes[1].y]], GREY, 2, [6, 7]);
      for (const { name, y } of lanes) {
        const rate = RATES[name], n = frames(u, rate), long = step(rate, on) * wide;
        ground(y);
        for (let i = 0; i < n; i++) { // one curve below the ground for each step
          line(Array.from({ length: 13 }, (_, j): [number, number] => [start + (i + j / 12) * long, y + 4 + Math.sin((j / 12) * Math.PI) * 12]), on ? SUN : INK, 2.6);
        }
        hero(start + n * long, y, 300, 0, true, INK, n % 2 ? 0.12 : 0.06, k);
        label(`${name}${small ? '' : ' computer'}: ${rate} frames a second`, 12, y - 47 * k - 8);
        const low = y + 22 + 14 * px;
        label(on ? `delta time: ${pageValue(Math.round(1000 / rate), { unit: 'ms' })}` : 'the same step in every frame', start, low);
      }
    },
  });
