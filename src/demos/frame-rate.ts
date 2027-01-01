import { pageValue } from '../lib/prompt';
import { dot, ring } from './lib/shapes';
import { GREY, hop, INK, SUN, timeline } from './lib/shared';
import { measure } from './lib/time';
import type { DemoMeta, DemoModule } from './lib/types';

export const FEW = 4; // pictures each second with the effect off
/** Slow enough for a screen that draws only 30 times each second to show all 60 pictures. */
export const SLOW = 3;

export const meta: DemoMeta = {
  alt: 'A ball bounces from left to right in one second. Each picture of that second shows the ball at one place, so there are as many balls as pictures.',
  replay: 'Replay',
};

export const rate = (value: number, on: boolean) => (on ? value : FEW);

/** Which picture is on the screen at second u, from 0. It depends only on the time, never on how often the screen draws. */
export const pictureAt = (u: number, fps: number) => Math.min(fps - 1, Math.floor(u * fps + 1e-6));

/** The second that a picture shows: the middle of its share of time. */
const momentOf = (picture: number, fps: number) => (picture + 0.5) / fps;

/** How high the ball is at second s, from 0 to 1. It falls, and each bounce is lower. */
export function height(s: number) {
  const [from, to, top] = s < 0.28 ? [-0.28, 0.28, 1] : s < 0.72 ? [0.28, 0.72, 0.617] : [0.72, 1.08, 0.413];
  return top * hop((s - from) / (to - from));
}

export function frameRateText(value: number, on: boolean) {
  const fps = rate(value, on), many = `${pageValue(fps, { unit: 'none' })} pictures each second`;
  const end = `Each ball is one picture. Shown ${SLOW} times slower.`;
  if (!on) return `Here there are only ${many}, so the ball skips from place to place. ${end}`;
  const look = fps < 24 ? 'so the ball skips' : fps === 24 ? 'as in films' : fps === 30 ? 'as in many TV shows' : 'so at normal speed the ball moves smoothly';
  return `${many}, ${look}. ${end}`;
}

export const create: DemoModule['create'] = (canvas, options) =>
  timeline(canvas, options, {
    slow: SLOW,
    length: () => 1,
    rest: () => 1,
    say: frameRateText,
    draw(pen, u, value, on) {
      const { W, H, px, small, label, ground } = pen;
      const fps = rate(value, on), last = pictureAt(u, fps), r = small ? 9 : 12, size = small ? 14 : 15;
      const floor = H - 42 - size * px, x = (s: number) => 24 + s * (W - 48);
      ground(floor);
      for (let i = 0; i <= last; i++) {
        const s = momentOf(i, fps), y = floor - r - 1 - height(s) * (floor - 2 * r - 18);
        dot(pen, x(s), y, r, i === last ? INK : on ? SUN : GREY);
        ring(pen, x(s), y, r, INK, 1.4);
      }
      measure(pen, x(0), x(1), floor + 18);
      label('1 second', W / 2, floor + 30 + size * px, { size, align: 'center' });
    },
  });
