import { dot, ring } from './lib/shapes';
import { GREY, INK, timeline } from './lib/shared';
import { markedPiece } from './lib/time';
import type { DemoMeta, DemoModule } from './lib/types';

export const FRAMES = 4;
const RATE = 24; // frames per second, as in a film

export const meta: DemoMeta = {
  alt: 'A ball crosses the figure, drawn at four frames. In each one the ball is smeared along its path, with soft ends.',
  replay: 'Replay',
};

/** Where the middle of the ball is at the end of each frame. `gap` is the distance it moves in one frame. The path starts one gap before the first. */
export function layout(small: boolean) {
  const W = small ? 460 : 640, r = small ? 15 : 20;
  const start = r + 14, gap = (W - 2 * start) / FRAMES;
  return { r, gap, balls: Array.from({ length: FRAMES }, (_, i) => start + gap * (i + 1)) };
}

/** The distance the middle of the ball moves while the picture is taken, for a ball that ends at x. */
export const exposure = (x: number, gap: number, value: number) => ({ from: x - (gap * value) / 100, to: x });

/**
 * One row of what a camera records of a ball that moves by `moved`, `h` above or below its middle: the average of the ball over the whole way.
 * It grows for `ramp` from its start, stays at `peak`, and fades for `ramp` at its end. `half` is half the width of the ball in this row.
 * A long smear is a thin average, so it is made stronger until its middle is solid.
 */
export function row(h: number, r: number, moved: number) {
  const half = Math.sqrt(Math.max(0, r * r - h * h));
  return { half, ramp: Math.min(moved, 2 * half), peak: Math.min(1, (2 * half) / moved) / Math.min(1, (2 * r) / moved) };
}

export function blurText(value: number, on: boolean) {
  const slow = 'Shown 12 times slower than a film.';
  if (!on) return `Without it, every frame is sharp, so the ball seems to jump from place to place. ${slow}`;
  if (!value) return `At 0%, there is no smear: every frame is sharp, so the ball seems to jump. ${slow}`;
  return `Each ball is smeared over ${value}% of the distance it moves in one frame${value === 100 ? ', with no gaps' : ''}. ${slow}`;
}

export const create: DemoModule['create'] = (canvas, options) =>
  timeline(canvas, options, {
    slow: 12,
    length: () => FRAMES / RATE,
    rest: () => FRAMES / RATE,
    say: blurText,
    draw(pen, u, value, on, moving) {
      const { c, H, px, small, line, label } = pen;
      const { r, gap, balls } = layout(small), y = H * 0.4, blurred = on && value > 0;
      const last = Math.min(FRAMES - 1, Math.floor(u * RATE));
      const smeared = (x: number) => {
        const { from, to } = exposure(x, gap, value), dot = 1 / c.getTransform().d; // rows one dot high, so nothing shows between them
        for (let i = Math.floor((y - r) / dot); i * dot < y + r; i++) {
          const { half, ramp, peak } = row((i + 0.5) * dot - y, r, to - from);
          if (!half) continue;
          const left = from - half, wide = to + half - left, g = c.createLinearGradient(left, 0, left + wide, 0);
          for (const [at, light] of [[0, 0], [ramp / wide, peak], [1 - ramp / wide, peak], [1, 0]] as const) g.addColorStop(at, `rgb(255 198 41/${light.toFixed(4)})`);
          c.fillStyle = g;
          c.fillRect(left, i * dot, wide, dot);
        }
      };

      label('frame', 14, y - r - 18);
      balls.forEach((x, i) => {
        if (i > last) return;
        const earlier = moving && i < last; // only one frame is on the screen at a time
        if (blurred) {
          c.globalCompositeOperation = 'lighter'; // where two soft ends meet, they add up
          c.globalAlpha = earlier ? 0.3 : 1;
          smeared(x);
          c.globalAlpha = 1;
          c.globalCompositeOperation = 'source-over';
        } else dot(pen, x, y, r, earlier ? GREY : INK);
        label(`${i + 1}`, x, y - r - 18, { align: 'center' });
      });
      if (blurred) { // a thin dashed line shows where the ball is at the end of the frame
        balls.forEach((x, i) => { if (moving ? i === last : i <= last) ring(pen, x, y, r, INK, 1, [3, 4]); });
      }
      if (last < 2) return;
      // The distance from frame 2 to frame 3, and how much of it the smear covers.
      const [a, b] = [balls[1]!, balls[2]!], low = H * 0.66;
      line([[a, low], [b, low]], INK);
      if (blurred) {
        const { from, to } = exposure(b, gap, value);
        markedPiece(pen, from, to, low);
      }
      for (const x of [a, b]) {
        line([[x, y + r + 8], [x, low - 14]], GREY, 1.4, [4, 5]);
        line([[x, low - 9], [x, low + 9]], INK);
      }
      label('one frame', (a + b) / 2, low + 14 + 16 * px, { align: 'center' });
    },
  });
