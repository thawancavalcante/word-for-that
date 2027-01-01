import { timeline } from './lib/shared';
import type { DemoMeta, DemoModule } from './lib/types';
import { DIM, NIGHT, nightHero, PALE } from './lib/visual-effects';

export const meta: DemoMeta = {
  alt: 'A dark room with three high windows. From each window, a beam of light crosses the air down to the floor. The coyote stands in one of them.',
};

type Point = [number, number];

/** The windows on the wall, the bright patches on the floor, and the beams between them. The sun shines from behind the wall, so what comes in higher lands closer to us. */
export function layout(W: number, H: number) {
  const x = 20, y = 20, w = W - 40, h = H - 40, floor = y + h * 0.6, wide = w * 0.075, top = y + h * 0.09, low = y + h * 0.35;
  const land = (px: number, py: number): Point => [px + (floor - py) * 0.85, floor + (floor - py) * 0.65];
  const beams = [0, 1, 2].map((i) => {
    const a = x + w * (0.08 + i * 0.22), b = a + wide;
    return {
      window: { x: a, y: top, w: wide, h: low - top },
      patch: [land(a, low), land(b, low), land(b, top), land(a, top)],
      air: [[a, top], [b, top], land(b, top), land(a, top), land(a, low), [a, low]] as Point[],
    };
  });
  return { room: { x, y, w, h }, floor, beams };
}

/** How much of what is behind it a beam covers, from 0 to 1. `along` is 0 at the window and 1 at the floor. */
export const cover = (value: number, along: number) => (value / 100) ** 0.7 * (0.97 - 0.12 * along);

export function raysText(value: number, on: boolean) {
  const empty = 'you see light on the windows and on the floor, but the air between them looks empty.';
  if (!on) return `Without them, ${empty}`;
  if (!value) return `At 0%, ${empty}`;
  if (value >= 90) return `At ${value}%, the beams are so strong that it is hard to see what is behind them.`;
  return `At ${value}%, the light shows in the dusty air, all the way from the windows to the floor.`;
}

export const create: DemoModule['create'] = (canvas, options) =>
  timeline(canvas, options, {
    slow: 1,
    length: () => 0,
    rest: () => 0,
    say: raysText,
    draw(pen, _, value, on) {
      const { c, W, H, line } = pen, { room, floor, beams } = layout(W, H);
      const fill = (points: Point[], color: string | CanvasGradient) => {
        c.beginPath();
        points.forEach(([x, y]) => c.lineTo(x, y));
        c.closePath();
        c.fillStyle = color;
        c.fill();
      };
      c.beginPath();
      c.rect(room.x, room.y, room.w, room.h);
      c.clip();
      c.fillStyle = NIGHT;
      c.fillRect(0, 0, W, H);
      line([[0, floor], [W, floor]], DIM);
      for (const { window: v, patch } of beams) {
        fill(patch, PALE);
        c.fillStyle = '#f6f6f6';
        c.fillRect(v.x, v.y, v.w, v.h);
        line([[v.x, v.y + v.h / 2], [v.x + v.w, v.y + v.h / 2]], NIGHT, 3);
        line([[v.x + v.w / 2, v.y], [v.x + v.w / 2, v.y + v.h]], NIGHT, 3);
      }
      nightHero(c, room.x + room.w * 0.665, floor + room.h * 0.155, room.h / 120);
      if (!on || !value) return;
      for (const { window: v, air } of beams) {
        const g = c.createLinearGradient(v.x, v.y, air[2]![0], air[2]![1]);
        for (const along of [0, 1]) g.addColorStop(along, `rgb(255 198 41/${cover(value, along)})`);
        fill(air, g);
      }
    },
  });
