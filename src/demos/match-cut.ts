import { dot, ring, type Box } from './lib/shapes';
import { clamp, GREY, INK, mix, SUN, timeline, type Pen } from './lib/shared';
import type { DemoMeta, DemoModule } from './lib/types';
import { frame } from './lib/video';

export const RISE = 1.1; // seconds until the cut
const NIGHT = 1.3; // seconds of shot two
const SHAPE = 1.1; // width of a frame for a height of 1
const LIGHT = '#f4f4f4';

/** A circle inside a frame: the place from 0 to 1, the radius as a part of the width. */
interface Round { x: number; y: number; r: number }

const START: Round = { x: 0.5, y: 0.72, r: 0.15 };
/** The last frame of shot one. */
export const BALL: Round = { x: 0.63, y: 0.34, r: 0.15 };

export const meta: DemoMeta = {
  alt: 'Two frames side by side. A ball in the air ends shot 1. Shot 2 starts with the moon, in the same place and at the same size.',
  replay: 'Replay',
  toggle: 'Match cut',
};

/** The moon in the first frame of shot two. */
export const moon = (on: boolean): Round => (on ? BALL : { x: 0.18, y: 0.2, r: 0.06 });

/** The ball at second u of shot one: thrown up, slower and slower, and at the top when the cut comes. */
export function ballAt(u: number): Round {
  const k = clamp(u / RISE);
  return { x: mix(START.x, BALL.x, k), y: mix(START.y, BALL.y, 1 - (1 - k) ** 2), r: BALL.r };
}

export const matchCutText = (on: boolean) =>
  on
    ? 'The moon starts exactly where the ball was, at the same size, so the eye stays in one place.'
    : 'Without it, the moon is small and in another place, so the eye has to look for it.';

/** The circle in world units. */
const put = (b: Box, { x, y, r }: Round) => ({ x: b.x + x * b.w, y: b.y + y * b.h, r: r * b.w });

/** Shot one, by day: he has thrown a ball. */
function day(pen: Pen, box: Box, u: number) {
  const { c, line, hero } = pen, floor = box.y + box.h * 0.92, ball = put(box, ballAt(u));
  frame(pen, box, () => {
    line([[box.x, floor], [box.x + box.w, floor]], INK, 2);
    hero(box.x + box.w * 0.26, floor, 0, 0, true, INK, 0, box.h / 165);
    const path = Array.from({ length: 21 }, (_, i) => put(box, ballAt((u * i) / 20))).filter((p) => p.y > ball.y + ball.r + 6);
    if (path.length > 1) line(path.map((p) => [p.x, p.y] as [number, number]), INK, 1.8, [2, 7]);
    dot(pen, ball.x, ball.y, ball.r, '#fff');
    ring(pen, ball.x, ball.y, ball.r, INK, 2.4);
    // The seams of the ball.
    c.save();
    c.beginPath();
    c.arc(ball.x, ball.y, ball.r, 0, 7);
    c.clip();
    c.translate(ball.x, ball.y);
    c.rotate(0.5 + u * 0.8);
    c.strokeStyle = INK;
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(-ball.r, 0); c.lineTo(ball.r, 0);
    c.moveTo(0, -ball.r); c.lineTo(0, ball.r);
    for (const side of [-ball.r, ball.r]) { c.moveTo(side * 0.8, -ball.r); c.quadraticCurveTo(side * 0.1, 0, side * 0.8, ball.r); }
    c.stroke();
    c.restore();
  });
}

const STARS = [[0.1, 0.42], [0.2, 0.08], [0.3, 0.3], [0.38, 0.12], [0.4, 0.56], [0.86, 0.1], [0.92, 0.4], [0.84, 0.58], [0.16, 0.62], [0.6, 0.62]] as const;

/** Shot two, by night: the moon over the hills. */
function night(pen: Pen, box: Box, at: Round) {
  const { c } = pen, m = put(box, at);
  frame(pen, box, () => {
    for (const [x, y] of STARS) {
      const s = put(box, { x, y, r: 0.006 });
      if (Math.hypot(s.x - m.x, s.y - m.y) >= m.r + 8) dot(pen, s.x, s.y, s.r, LIGHT);
    }
    dot(pen, m.x, m.y, m.r, LIGHT);
    for (const [x, y, r] of [[-0.35, -0.3, 0.22], [0.3, 0.05, 0.28], [-0.2, 0.45, 0.16]] as const) dot(pen, m.x + x * m.r, m.y + y * m.r, r * m.r, '#c9c9c9');
    const hill = (y: number) => box.y + y * box.h;
    c.beginPath();
    c.moveTo(box.x - 4, hill(0.84));
    c.quadraticCurveTo(box.x + box.w * 0.28, hill(0.62), box.x + box.w * 0.6, hill(0.86));
    c.quadraticCurveTo(box.x + box.w * 0.8, hill(0.72), box.x + box.w + 4, hill(0.8));
    c.lineTo(box.x + box.w + 4, hill(1.1));
    c.lineTo(box.x - 4, hill(1.1));
    c.closePath();
    c.fillStyle = '#3a3a3a';
    c.fill();
    c.strokeStyle = LIGHT;
    c.lineWidth = 2;
    c.stroke();
  }, INK);
}

export const create: DemoModule['create'] = (canvas, options) =>
  timeline(canvas, options, {
    slow: 1,
    length: () => RISE + NIGHT,
    rest: () => RISE,
    say: (_, on) => matchCutText(on),
    draw(pen, u, _, on, moving) {
      const { W, H, px, small, line, label } = pen;
      const size = small ? 14 : 15, second = moon(on);
      if (moving) { // one frame, as on a screen
        const h = H - 24 - 24 * px, box = { x: (W - h * SHAPE) / 2, y: 12, w: h * SHAPE, h };
        if (u < RISE) day(pen, box, u);
        else {
          night(pen, box, second);
          const at = put(box, second);
          if (on) ring(pen, at.x, at.y, at.r, SUN, 5);
        }
        return label(u < RISE ? 'shot 1' : 'shot 2', W / 2, 12 + h + 8 + size * px, { size, align: 'center' });
      }

      const w = (W - 24 - (small ? 16 : 24)) / 2, h = w / SHAPE;
      const y = (H - h) / 2, first = { x: 12, y, w, h }, next = { x: W - 12 - w, y, w, h };
      day(pen, first, RISE);
      night(pen, next, second);
      label('end of shot 1', first.x + w / 2, y + h + 8 + size * px, { size, align: 'center' });
      label('start of shot 2', next.x + w / 2, y + h + 8 + size * px, { size, align: 'center' });
      label(on ? 'same place, same size' : 'another place, another size', W / 2, y - 12, { size, align: 'center' });
      const a = put(first, BALL), b = put(next, BALL);
      if (!on) return ring(pen, b.x, b.y, b.r, GREY, 2.4, [5, 6]); // where the eye still is
      for (const side of [-1, 1]) line([[a.x, a.y + side * a.r], [b.x, b.y + side * b.r]], SUN, 2);
      for (const at of [a, b]) ring(pen, at.x, at.y, at.r, SUN, 5);
    },
  });
