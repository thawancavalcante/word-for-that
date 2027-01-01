import { drawCoin } from './lib/game-design';
import { box, dot } from './lib/shapes';
import { GREY, INK, mix, NARROW, SUN, timeline, type Pen } from './lib/shared';
import { readable } from './lib/text';
import type { DemoMeta, DemoModule } from './lib/types';

type Point = [number, number];
const PAUSE = 0.45, WALK = 3.6; // seconds at each stop, and for the whole way with the door

export const meta: DemoMeta = {
  alt: 'A map with three rooms. The coyote finds a closed door, gets the key in another room, comes back and opens the door to the treasure.',
  replay: 'Replay',
  toggle: 'Gating',
};

const gatingText = (on: boolean) => (on
  ? '1: the door is closed. 2: the key is in another room. 3: the coyote comes back, and the key opens the door.'
  : 'Without it, the way is open from the start. The coyote walks straight to the treasure and never sees the room above.');

/** Walls, door and way of the map, in world units. */
export function map(small: boolean) {
  return small
    ? { x0: 12, y0: 12, x1: 448, y1: 328, wall: 290, floor: 164, gap: [158, 272] as const, door: [196, 290] as const, key: [78, 62] as Point, start: [56, 296] as Point, stop: [246, 243] as Point, lane: 186, back: 116, end: [370, 243] as Point }
    : { x0: 22, y0: 22, x1: 618, y1: 378, wall: 402, floor: 196, gap: [238, 382] as const, door: [232, 344] as const, key: [104, 82] as Point, start: [82, 336] as Point, stop: [350, 288] as Point, lane: 274, back: 142, end: [506, 288] as Point };
}

/** The parts of his way. He stops at the end of each one: at the closed door, at the key, at the door again. */
export function way(small: boolean, on: boolean): Point[][] {
  const { start, stop, key, lane, back, end } = map(small);
  const first: Point[] = [start, [stop[0], start[1]], stop];
  if (!on) return [[...first, end]];
  return [first, [stop, [stop[0], key[1]], key], [key, [key[0], back], [lane, back], [lane, stop[1]], stop], [stop, end]];
}

const long = (points: Point[]) => points.slice(1).reduce((sum, [x, y], i) => sum + Math.hypot(x - points[i]![0], y - points[i]![1]), 0);

/** The points already walked after `d` units. */
function walked(points: Point[], d: number): Point[] {
  const done = [points[0]!];
  for (const to of points.slice(1)) {
    const from = done.at(-1)!, piece = Math.hypot(to[0] - from[0], to[1] - from[1]);
    if (d < piece) return [...done, [mix(from[0], to[0], d / piece), mix(from[1], to[1], d / piece)]];
    done.push(to);
    d -= piece;
  }
  return done;
}

const speed = (small: boolean) => way(small, true).reduce((sum, part) => sum + long(part), 0) / WALK;
export const tripTime = (small: boolean, on: boolean) => way(small, on).reduce((sum, part) => sum + long(part) / speed(small) + PAUSE, 0);

/** Where he is at second u: the way behind him, and how many parts are finished. */
export function trip(u: number, small: boolean, on: boolean) {
  const path: Point[] = [];
  let done = 0;
  for (const part of way(small, on)) {
    const time = long(part) / speed(small);
    path.push(...walked(part, Math.max(0, u) * speed(small)));
    if (u < time) break;
    done++;
    u -= time + PAUSE;
    if (u < 0) break;
  }
  return { path, done };
}

function drawKey({ c }: Pen, x: number, y: number, fill: string, color = INK) {
  c.save();
  c.translate(x, y);
  c.fillStyle = fill;
  c.strokeStyle = color;
  c.lineWidth = 2;
  c.lineJoin = 'round';
  c.beginPath(); // the bar with two teeth
  for (const [px, py] of [[-2, -3], [24, -3], [24, 9], [18, 9], [18, 3], [14, 3], [14, 8], [8, 8], [8, 3], [-2, 3]] as const) c.lineTo(px, py);
  c.closePath();
  c.fill();
  c.stroke();
  c.beginPath(); // the ring
  c.arc(-10, 0, 10, 0, 7);
  c.moveTo(-6.5, 0);
  c.arc(-10, 0, 3.5, 0, Math.PI * 2);
  c.fill('evenodd');
  c.stroke();
  c.restore();
}

export const create: DemoModule['create'] = (canvas, options) => {
  const narrow = () => options.stage.clientWidth < NARROW;
  const time = (_value: number, on: boolean) => tripTime(narrow(), on);
  return timeline(canvas, options, {
    slow: 1,
    length: time,
    rest: time,
    say: (_value, on) => gatingText(on),
    draw(pen, u, _value, on) {
      const { c, px, small, line, label, hero } = pen;
      const size = readable(px, small ? 14 : 15), unit = size * px, k = small ? 1.05 : 1.35;
      const m = map(small), { path, done } = trip(u, small, on), [x, y] = path.at(-1)!;
      const open = done > 2, thick = small ? 12 : 14, tall = m.door[1] - m.door[0];

      for (const wall of [
        [[m.x0, m.y0], [m.x1, m.y0], [m.x1, m.y1], [m.x0, m.y1], [m.x0, m.y0]],
        [[m.x0, m.floor], [m.gap[0], m.floor]], [[m.gap[1], m.floor], [m.wall, m.floor]],
        [[m.wall, m.y0], [m.wall, m.door[0]]], [[m.wall, m.door[1]], [m.wall, m.y1]],
      ] as Point[][]) line(wall, INK, 4);
      const coin = small ? 11 : 14, [ex, ey] = [m.x1 - coin * 3, m.y1 - coin * 1.8];
      for (const [cx, cy] of [[-1.1, 0], [1.1, 0], [0, -1.9]] as const) drawCoin(c, ex + cx * coin, ey + cy * coin, coin);

      line(path, INK, 2, [2, 7]);
      if (on) {
        // The door turns around its upper end.
        c.save();
        c.translate(m.wall, m.door[0]);
        if (open) c.rotate(-Math.PI / 2);
        box(pen, { x: -thick / 2, y: 0, w: thick, h: tall }, SUN, INK, 2.4);
        dot(pen, 0, tall * 0.72, 3, INK);
        c.restore();
      }
      const carried = on && done > 1;
      drawKey(pen, m.key[0] - 36, m.key[1], on && !carried ? SUN : '#fff', carried ? GREY : INK);
      const badge = (n: string, bx: number, by: number) => {
        dot(pen, bx, by, unit * 0.78, INK);
        dot(pen, bx, by, unit * 0.78 - 2.4, '#fff');
        label(n, bx, by + unit * 0.36, { size, align: 'center' });
      };
      if (on && done > 0) badge('1', m.stop[0], m.start[1]);
      if (carried && x > m.key[0] + 60) badge('2', m.key[0], (m.key[1] + m.back) / 2);
      if (on && done > 3) badge('3', m.wall + unit * 0.78 + 7, m.stop[1]);

      // He looks where he goes.
      const before = path.findLast(([px]) => Math.abs(px - x) > 1), dir = before && before[0] > x ? -1 : 1;
      c.save();
      c.translate(x, y + 20 * k);
      c.scale(dir, 1);
      hero(0, 0, 0, 0, true, INK, 0, k);
      if (carried) drawKey(pen, 24 * k + 16, -27 * k, SUN);
      c.restore();
      if (!on) line([[m.wall, m.door[0]], [m.wall, m.door[1]]], GREY, 2, [3, 8]);
    },
  });
};
