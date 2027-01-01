import { drawHero, INK, SUN, type HeroPose, type Pen } from './shared';
import { marker } from './time';

/** How far a thing is, from 0 to 1, when a part t of the time has passed. */
export type Place = (t: number) => number;

export const STEPS = 6; // the time between two copies is a sixth of the whole move, unless the figure asks for fewer copies
const parts = (steps: number) => Array.from({ length: steps + 1 }, (_, i) => i / steps);

/** A thing and its copies at equal moments, up to the moment t, on the ground y with a mark under it for each. `thing` draws one, with its left side at x. */
export function copies({ line, ground }: Pen, y: number, t: number, at: Place, thing: (x: number, part: number, now: boolean) => void, steps = STEPS) {
  for (const part of parts(steps).slice(0, -1)) if (part <= t) thing(at(part), part, false);
  thing(at(t), t, true);
  ground(y);
  for (const part of parts(steps)) if (part <= t) line([[at(part), y], [at(part), y + 9]], INK, 2);
}

/** The line of a strip of time, with the same moments as the copies. */
export function moments({ line }: Pen, x0: number, x1: number, y: number, steps = STEPS) {
  line([[x0, y], [x1, y]], INK, 2);
  for (const part of parts(steps)) line([[x0 + part * (x1 - x0), y - 5], [x0 + part * (x1 - x0), y + 5]], INK, 1.6);
}

/** 1 is the speed of a thing that covers the same way in the same time without changing speed. */
export const speedAt = (place: Place, t: number) => (place(t + 1e-4) - place(t - 1e-4)) / 2e-4;

/** The speed over a strip of time, drawn up to the moment t. The height h is a speed of 2. */
export function speedCurve(pen: Pen, { x0, x1, y, h }: { x0: number; x1: number; y: number; h: number }, t: number, place: Place, marked: (t: number) => boolean, steps = STEPS) {
  const { line, label, px } = pen, pieces = 60;
  const point = (k: number): [number, number] => [x0 + k * (x1 - x0), y - (h * speedAt(place, k)) / 2];
  moments(pen, x0, x1, y, steps);
  let piece = [point(0)]; // one line for each colour, so the joints do not show
  for (let i = 0; i < pieces * t; i++) {
    const end = Math.min((i + 1) / pieces, t), yellow = marked((i + 0.5) / pieces);
    piece.push(point(end));
    if (end < t && marked((i + 1.5) / pieces) === yellow) continue;
    line(piece, yellow ? SUN : INK, 3);
    piece = [point(end)];
  }
  marker(pen, x0 + t * (x1 - x0), y);
  label('speed', x0, y - h - 10);
  label('time', x1, y + 20 + 11 * px, { align: 'right' });
}

/** Where a point of the coyote's drawing goes. The feet are at 0, 0, the ears at y = -46, the tail at x = -25 and the nose at x = 24. */
export type Bend = (x: number, y: number) => [number, number];

/** The coyote with some parts moved. `pen.hero` has no loose parts, so the points of its path are moved before they are drawn: the lines keep their width and stay joined. `shut` closes his eye. A big coyote needs a thinner line, so a smaller `width`. */
export function bentHero({ c }: Pen, pose: HeroPose, bend: Bend, color: string, { t = 0, scale = 1, width = 1.8, shut = false } = {}) {
  const path: Partial<CanvasRenderingContext2D> = {
    moveTo: (x, y) => c.moveTo(...bend(x, y)),
    lineTo: (x, y) => c.lineTo(...bend(x, y)),
    quadraticCurveTo: (x1, y1, x, y) => c.quadraticCurveTo(...bend(x1, y1), ...bend(x, y)),
    roundRect(x: number, y: number, w: number, h: number, r?: number | DOMPointInit | Iterable<number | DOMPointInit>) {
      const [x0, y0] = bend(x, y), [x1, y1] = bend(x + w, y + h);
      c.roundRect(x0, y0, x1 - x0, y1 - y0, r);
    },
    arc: (x, y, r, from, to) => (shut ? c.ellipse(...bend(x, y), 2.8, 0.7, 0, from, to) : c.arc(...bend(x, y), r, from, to)),
  };
  const bending = new Proxy(c, {
    get(_, key) {
      const own = path[key as keyof typeof path] ?? c[key as keyof typeof c];
      return typeof own === 'function' ? own.bind(c) : own;
    },
    set: (_, key, to) => Reflect.set(c, key, to, c),
  });
  drawHero(bending, pose, color, { t, scale, width });
}
