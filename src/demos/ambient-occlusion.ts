import { arrow } from './lib/arrow';
import type { Box } from './lib/shapes';
import { INK, SUN, timeline } from './lib/shared';
import type { DemoMeta, DemoModule } from './lib/types';
import { frame } from './lib/video';

export const meta: DemoMeta = {
  alt: 'The corner of a room with three boxes. A soft shadow lies where the walls meet, where the boxes touch the floor and the walls, and where one box stands on another. Arrows point to three of these places.',
};

type Point = [number, number];
type Spot = [x: number, y: number, z: number];

/** The room is 100 high. x goes along the right wall, y along the left wall, z up. All three are 0 where the walls and the floor meet. */
const FAR = 400, REACH = 15; // how far walls and floor go on, and how far the shadow reaches
export const BOXES = [
  { x: 24, y: 0, z: 0, w: 34, d: 30, h: 30 },
  { x: 32, y: 0, z: 30, w: 18, d: 17, h: 16 }, // stands on the first
  { x: 10, y: 38, z: 0, w: 20, d: 20, h: 20 },
];

/** A spot of the room in the figure. */
export const place = (at: Box, [x, y, z]: Spot): Point =>
  [at.x + at.w / 2 + (((x - y) * 0.866) / 100) * at.h, at.y + at.h * (0.5 + ((x + y) * 0.5 - z) / 100)];

/** How much light is lost `away` from the place where two things touch, from 0 to 1. */
export const shade = (value: number, away: number) => (value / 100) * 0.8 * Math.max(0, 1 - away / REACH) ** 2;

export function occlusionText(value: number, on: boolean) {
  const flat = 'corners are as bright as open places, so it is hard to tell if the boxes touch the floor.';
  if (!on) return `Without it, ${flat}`;
  if (!value) return `At 0%, ${flat}`;
  if (value >= 80) return `At ${value}%, the shadow is so strong that the corners look dirty.`;
  return `A soft shadow at ${value}% strength lies where things touch, so you see that no box floats.`;
}

/** A flat side of something: its corner, its two directions, its size, and the areas on its level where something touches it. */
interface Side { from: Spot; u: Spot; v: Spot; w: number; h: number; touch: Box[] }

const X: Spot = [1, 0, 0], Y: Spot = [0, 1, 0], Z: Spot = [0, 0, 1];
const before: Box = { x: -FAR, y: -FAR, w: FAR, h: 3 * FAR }, below: Box = { x: -FAR, y: -FAR, w: 3 * FAR, h: FAR };

/** Every side that the camera sees, from back to front. */
export const SIDES: Side[] = [
  { from: [0, 0, 0], u: X, v: Y, w: FAR, h: FAR, touch: [before, below, ...BOXES.filter((b) => !b.z).map((b) => ({ x: b.x, y: b.y, w: b.w, h: b.d }))] },
  { from: [0, 0, 0], u: X, v: Z, w: FAR, h: FAR, touch: [before, below, ...BOXES.filter((b) => !b.y).map((b) => ({ x: b.x, y: b.z, w: b.w, h: b.h }))] },
  { from: [0, 0, 0], u: Y, v: Z, w: FAR, h: FAR, touch: [before, below] },
  ...BOXES.flatMap(({ x, y, z, w, d, h }): Side[] => {
    const wall = y ? [] : [before], onTop = BOXES.filter((b) => b.z === z + h && b.x >= x && b.x < x + w);
    return [
      { from: [x, y, z + h], u: X, v: Y, w, h: d, touch: [...(y ? [] : [below]), ...onTop.map((b) => ({ x: b.x - x, y: b.y - y, w: b.w, h: b.d }))] },
      { from: [x, y + d, z], u: X, v: Z, w, h, touch: [below] },
      { from: [x + w, y, z], u: Y, v: Z, w: d, h, touch: [below, ...wall] },
    ];
  }),
];

const STEPS = 40;
/** Places that the arrows point to, and where the arrows start, in parts of the height from the middle of the room. */
const ARROWS: [Point, Point][] = [[[-0.3, 0.1], [-0.04, 0.2]], [[-0.62, 0.95], [-0.38, 0.885]], [[0.64, 0.95], [0.41, 0.875]]];

export const create: DemoModule['create'] = (canvas, options) =>
  timeline(canvas, options, {
    slow: 1,
    length: () => 0,
    rest: () => 0,
    say: occlusionText,
    draw(pen, _, value, on) {
      const { c, W, H, line } = pen, at = { x: 20, y: 20, w: W - 40, h: H - 40 }, strength = on ? value : 0;
      frame(pen, at, () => {
        const [ox, oy] = place(at, [0, 0, 0]);
        for (const { from, u, v, w, h, touch } of SIDES) {
          const [x, y] = place(at, from), [ux, uy] = place(at, u), [vx, vy] = place(at, v);
          c.save();
          c.transform(ux - ox, uy - oy, vx - ox, vy - oy, x, y); // now the side is a flat sheet
          c.beginPath(); c.rect(0, 0, w, h); c.clip();
          c.fillStyle = '#fff'; c.fillRect(0, 0, w, h);
          for (const t of strength ? touch : []) {
            // Layers from the widest to the smallest, each one a little darker.
            for (let i = STEPS, light = 1; i >= 0; i--) {
              const away = (i / STEPS) * REACH, next = 1 - shade(strength, away);
              c.fillStyle = `rgb(0 0 0/${(1 - next / light).toFixed(5)})`;
              c.beginPath(); c.roundRect(t.x - away, t.y - away, t.w + 2 * away, t.h + 2 * away, away); c.fill();
              light = next;
            }
          }
          c.restore();
          const corner = (a: number, b: number) => place(at, from.map((n, i) => n + a * u[i]! + b * v[i]!) as Spot);
          line([corner(0, 0), corner(w, 0), corner(w, h), corner(0, h), corner(0, 0)], INK);
        }
        if (!strength) return;
        for (const points of ARROWS) arrow(pen, points.map(([x, y]): Point => [at.x + at.w / 2 + x * at.h, at.y + y * at.h]), SUN, { width: 4, head: 11 });
      });
    },
  });
