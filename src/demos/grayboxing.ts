import { arrow } from './lib/arrow';
import { clearOf, drawPiece, trail } from './lib/game-dev';
import { box, ring, type Box } from './lib/shapes';
import { clamp, glide, hop, INK, LIGHT_GREY, mix, SUN, timeline, type Pen } from './lib/shared';
import type { DemoMeta, DemoModule } from './lib/types';

// Places and sizes are in squares of the level. Heights are over the ground.
const COLUMNS = 16;
export const LEVEL = { edge: 4, right: 11, step: 14 }; // where the ground ends, where it starts again, and a step on it
export const BLOCK = { first: 8, moved: 6, wide: 2 }; // the block in the gap, before and after the test
export const PIT = 3; // how deep he falls
const STAND = 2, JUMP = 3.4, HIGH = 1.2; // where he stands, where he jumps, and how high
const RUN = 0.2, AIR = 0.45; // seconds
const MOVE = { at: 0.2, long: 0.5 }, TEST = 0.8, ART = { at: 1.6, long: 0.7 }; // the block moves, he tries the jump, the art appears
const END = { on: ART.at + ART.long, off: 0.2 + RUN + AIR };

export const meta: DemoMeta = {
  alt: 'Above, a level of plain gray blocks: one block moves closer, and the coyote can jump to it. Below, the same level with grass, bricks and a tree. Without grayboxing there is only the finished art, and the coyote falls, because the jump is too wide.',
  replay: 'Replay',
  toggle: 'Grayboxing',
};

const grayboxText = (on: boolean) => (on
  ? 'The test showed that the jump was too wide, so the yellow block moved closer. The art is made only after that.'
  : 'Without it, the art is made first. Then the jump turns out to be too wide, and a part of the art has to be made again.');

/** Where his feet are, some seconds after he starts to run. He reaches the moved block, or falls in front of the first one. */
export function tryJump(t: number, reaches: boolean): [number, number] {
  const x = mix(STAND, JUMP, clamp(t / RUN)), k = clamp((t - RUN) / AIR);
  if (reaches) return [mix(x, BLOCK.moved + BLOCK.wide / 2, k), HIGH * hop(k)];
  const up = 2 * HIGH + 2 * Math.sqrt(HIGH * (HIGH + PIT)); // the same height, but the fall goes on to the bottom
  return [mix(x, BLOCK.first - 1.4, k), up * k - (up + PIT) * k * k];
}

/** The level: the top of its ground is at y, and the ground is `deep` squares deep. `at` is the place of the block in the gap. */
function level(pen: Pen, y: number, deep: number, at: number, art: boolean, moved: boolean) {
  const { c, W, line } = pen, t = W / COLUMNS, { edge, right, step } = LEVEL;
  const area = (x: number, high: number, w: number, h: number): Box => ({ x: x * t, y: y - high * t, w: w * t, h: h * t });
  const parts = [
    { at: area(0, 0, edge, deep), top: 'G' }, { at: area(right, 0, COLUMNS - right, deep), top: 'G' },
    { at: area(step, 1, COLUMNS - step, 1), top: 'B' }, { at: area(at, 0, BLOCK.wide, 1), top: 'B' },
  ] as const;
  parts.forEach((part, i) => {
    box(pen, part.at, art ? '#fff' : moved && i === 3 ? SUN : LIGHT_GREY, INK, 2.2);
    if (art) for (let a = 0; a < part.at.w / t - 0.01; a++) for (let b = 0; b < part.at.h / t - 0.01; b++) {
      drawPiece(pen, b ? 'D' : part.top, { x: part.at.x + a * t, y: part.at.y + b * t, w: t, h: t });
    }
  });
  if (!art) return;
  const tree = 12.4 * t;
  line([[tree, y], [tree, y - 0.9 * t]], INK, 4);
  for (const [w, high] of [[0.9, 0.7], [0.65, 1.4]] as const) {
    const points: [number, number][] = [[tree - w * t, y - high * t], [tree, y - (high + 1.1) * t], [tree + w * t, y - high * t], [tree - w * t, y - high * t]];
    c.fillStyle = '#fff';
    c.beginPath();
    points.forEach(([a, b]) => c.lineTo(a, b));
    c.fill();
    line(points, INK);
  }
  ring(pen, 9.4 * t, y - 2.1 * t, 0.42 * t, INK); // the sun
}

export const create: DemoModule['create'] = (canvas, options) =>
  timeline(canvas, options, {
    slow: 1,
    length: (_, on) => (on ? END.on : END.off) + 0.2,
    rest: (_, on) => (on ? END.on : END.off),
    say: (_, on) => grayboxText(on),
    draw(pen, u, _, on) {
      const { c, W, H, px, label, line, hero } = pen, t = W / COLUMNS, k = 0.029 * t;
      const coyote = (y: number, from: number) => {
        const place = (s: number): [number, number] => { const [x, high] = tryJump(s, on); return [x * t, y - high * t]; };
        const s = clamp(u - from, 0, RUN + AIR), [x, feet] = place(s), air = s > RUN && s < RUN + AIR;
        trail(pen, place, RUN, clearOf(place, RUN, s, x, feet, k), INK, [2, 6]);
        hero(x, feet, s > 0 && s < RUN ? 300 : 0, s < RUN + AIR / 2 ? -1 : 1, !air, INK, u, k);
      };
      if (!on) {
        const y = H * 0.5;
        level(pen, y, PIT, BLOCK.first, true, false);
        line([[LEVEL.edge * t, y + PIT * t], [LEVEL.right * t, y + PIT * t]], INK);
        label('the art first', 12, y - 2.6 * t);
        coyote(y, 0.2);
        return;
      }
      const high = H / 2, y = high - 1.15 * t, name = 8 + 13 * px;
      const slide = glide(u, MOVE.at, MOVE.long), old = BLOCK.first * t;
      if (slide > 0) line([[old, y], [old + 2 * t, y], [old + 2 * t, y + t], [old, y + t], [old, y]], INK, 1.8, [3, 6]); // where the block was
      if (slide === 1) arrow(pen, [[old + 1.6 * t, y + t / 2], [old + 0.4 * t, y + t / 2]], INK);
      level(pen, y, 1, mix(BLOCK.first, BLOCK.moved, slide), false, slide > 0);
      label('1. test with plain blocks', 12, name);
      coyote(y, TEST);

      const drawn = clamp((u - ART.at) / ART.long), low = y + high - 4;
      if (!drawn) return;
      c.save();
      c.beginPath();
      c.rect(0, high, W * drawn, high);
      c.clip();
      level(pen, low, 1, BLOCK.moved, true, false);
      hero((BLOCK.moved + 1) * t, low, 0, 0, true, INK, 0, k);
      c.restore();
      label('2. then make the art', 12, high + name);
    },
  });
