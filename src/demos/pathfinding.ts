import { arrow } from './lib/arrow';
import { drawEnemy } from './lib/game-dev';
import { GREY, INK, LIGHT_GREY, mix, SUN, timeline } from './lib/shared';
import type { DemoMeta, DemoModule } from './lib/types';

/** The place, seen from above: # is a wall, E is where the enemy starts, C is the coyote. */
export const GRID = [
  '...#.......',
  '...#.......',
  '...#...#...',
  '.E.#...#.C.',
  '...#...#...',
  '.......#...',
  '.......#...',
];
type Square = readonly [number, number];

const find = (letter: string): Square => {
  const y = GRID.findIndex((row) => row.includes(letter));
  return [GRID[y]!.indexOf(letter), y];
};
export const START = find('E'), GOAL = find('C');
const free = ([x, y]: Square) => (GRID[y]?.[x] ?? '#') !== '#';
const SIDES: Square[] = [[0, -1], [-1, 0], [0, 1], [1, 0]];

/** A shortest route from the enemy to the coyote, from square to square, never across a corner. The search spreads from the coyote, one step at a time, so every square knows how far it is from him. */
export function shortest(): Square[] {
  const far = new Map([[`${GOAL}`, 0]]), queue: Square[] = [GOAL];
  for (const [x, y] of queue) {
    for (const [dx, dy] of SIDES) {
      const next: Square = [x + dx, y + dy];
      if (!free(next) || far.has(`${next}`)) continue;
      far.set(`${next}`, far.get(`${[x, y]}`)! + 1);
      queue.push(next);
    }
  }
  const route = [START];
  let way: Square = SIDES[2]!;
  while (`${route.at(-1)}` !== `${GOAL}`) {
    const [x, y] = route.at(-1)!, closer = ([dx, dy]: Square) => far.get(`${[x + dx, y + dy]}`) === far.get(`${[x, y]}`)! - 1;
    way = closer(way) ? way : SIDES.find(closer)!; // it goes straight on while that is just as short
    route.push([x + way[0], y + way[1]]);
  }
  return route;
}

/** Without the effect he walks straight to the coyote, until the first wall. */
export function straight(): Square[] {
  const route = [START];
  for (let x = START[0] + 1; free([x, START[1]]); x++) route.push([x, START[1]]);
  return route;
}

const ROUTE = shortest(), STUCK = straight();
const SHOW = 0.9, STEP = 0.16; // seconds until the whole route is there, and for each step of the enemy
const WALKED = 6; // steps that the figure shows, so that most of the route stays free to see

export const meta: DemoMeta = {
  alt: 'A grid with two walls, seen from above. An enemy is on the left and the coyote on the right. With pathfinding, a yellow route goes around both walls to the coyote. Without it, the enemy walks straight on and gets stuck at the first wall.',
  replay: 'Replay',
  toggle: 'Pathfinding',
};

export const pathText = (on: boolean) => (on
  ? `The enemy goes around the walls. The route has ${ROUTE.length - 1} steps from square to square, and no route is shorter.`
  : 'Without it, the enemy walks straight towards the coyote and gets stuck at the first wall.');

/** The place on a route after some steps, also between two squares. */
export function along(route: Square[], steps: number): Square {
  const n = Math.min(Math.floor(steps), route.length - 1), from = route[n]!, to = route[n + 1] ?? from;
  return [mix(from[0], to[0], steps - n), mix(from[1], to[1], steps - n)];
}

export const create: DemoModule['create'] = (canvas, options) => {
  const end = (on: boolean) => (on ? SHOW + WALKED * STEP : 0.2 + (STUCK.length - 1) * STEP * 2.5) + 0.05;
  return timeline(canvas, options, {
    slow: 1,
    length: (_value, on) => end(on) + 0.25,
    rest: (_value, on) => end(on),
    say: (_value, on) => pathText(on),
    draw(pen, u, _value, on) {
      const { c, W, H, line, hero } = pen;
      const wide = GRID[0]!.length, tall = GRID.length, t = Math.floor(Math.min((W - 16) / wide, (H - 16) / tall));
      const left = (W - wide * t) / 2, top = (H - tall * t) / 2, k = t / 54;
      const middle = ([x, y]: Square): [number, number] => [left + (x + 0.5) * t, top + (y + 0.5) * t];
      const stand = ([x, y]: Square): [number, number] => [left + (x + 0.5) * t, top + (y + 0.86) * t];

      for (let x = 0; x <= wide; x++) line([[left + x * t, top], [left + x * t, top + tall * t]], LIGHT_GREY, 1.2);
      for (let y = 0; y <= tall; y++) line([[left, top + y * t], [left + wide * t, top + y * t]], LIGHT_GREY, 1.2);
      c.fillStyle = INK;
      GRID.forEach((row, y) => [...row].forEach((letter, x) => { if (letter === '#') c.fillRect(left + x * t, top + y * t, t + 0.5, t + 0.5); }));

      hero(...stand(GOAL), 0, 0, true, INK, 0, k);
      const now = Math.min(u, end(on));
      if (on) {
        // The route ends at the edge of his square, so the arrow does not cover him.
        const whole = ROUTE.length - 1.68, drawn = Math.min(1, now / SHOW) * whole;
        const points = [...ROUTE.slice(0, Math.floor(drawn) + 1).map(middle), middle(along(ROUTE, drawn))];
        if (drawn > 0.2) arrow(pen, points, SUN, { width: 5, from: middle(along(ROUTE, Math.max(0, drawn - 0.5))) });
      }
      const steps = on ? Math.min(WALKED, Math.max(0, (now - SHOW) / STEP)) : Math.min(STUCK.length - 1, Math.max(0, (now - 0.2) / STEP / 2.5));
      const place = along(on ? ROUTE : STUCK, steps), [ex, ey] = stand(place);
      if (steps > 0.7) drawEnemy(pen, ...stand(START), k, 0, false, GREY);
      const stuck = !on && steps === STUCK.length - 1;
      drawEnemy(pen, stuck ? ex + 0.08 * t : ex, ey, k); // against the wall
    },
  });
};
