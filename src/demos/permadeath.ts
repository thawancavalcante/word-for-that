import { climb, climbTime } from './lib/game-design';
import { box } from './lib/shapes';
import { GREY, INK, SUN, timeline, ZONE } from './lib/shared';
import { readable, textWidth } from './lib/text';
import type { DemoMeta, DemoModule } from './lib/types';

const FIRST = [1, 2, 3, 4]; // levels before he dies
const DEAD = 0.7; // seconds on the ground before the game goes on

export const meta: DemoMeta = {
  alt: 'The coyote climbs to level 4 and dies there. A new coyote starts again at level 1, and the levels of the first one are lost.',
  replay: 'Replay',
  toggle: 'Permadeath',
};

/** The level of each column: up to where he dies, and what comes after. */
export const levels = (on: boolean) => [...FIRST, ...(on ? [1, 2] : [4, 5])];

export const deathText = (on: boolean) => (on
  ? 'The coyote dies at level 4 and is gone, with all that it had. The next coyote starts at level 1.'
  : 'Without it, the coyote dies at level 4 and comes back at level 4. Dying costs nothing.');

export const create: DemoModule['create'] = (canvas, options) => {
  const fall = climbTime(FIRST.length), back = fall + DEAD, end = back + climbTime(2);
  return timeline(canvas, options, {
    slow: 1,
    length: () => end,
    rest: () => end,
    say: (_value, on) => deathText(on),
    draw(pen, u, _value, on) {
      const { c, W, px, small, line, label, hero } = pen;
      const size = readable(px, small ? 14 : 15), unit = size * px;
      const side = small ? 14 : 26, wide = (W - 2 * side) / 6, floor = small ? 296 : 352, step = small ? 38 : 46, k = small ? 1.1 : 1.45;
      const all = levels(on), tops = all.map((level, i) => ({ x: side + (i + 0.5) * wide, y: floor - level * step }));
      const dead = u >= fall, again = u >= back;
      const now = again ? climb(tops.slice(4), u - back) : climb(tops.slice(0, 4), u);
      const reached = again ? now.i + 4 : now.i, left = side + 4 * wide, high = tops[3]!.y;

      if (on && again) { // what the first one had, over the columns of the new one
        const mid = left + wide, right = mid + wide, [one, two] = [tops[4]!.y, tops[5]!.y];
        const lost: [number, number][] = [[left, high], [right, high], [right, two], [mid, two], [mid, one], [left, one], [left, high]];
        c.fillStyle = ZONE;
        c.beginPath();
        for (const [x, y] of lost) c.lineTo(x, y);
        c.fill();
        line(lost, SUN, 3);
        label('lost', left + 10, high + 8 + unit * 0.8, { size });
      }
      all.slice(0, reached + 1).forEach((level, i) => {
        box(pen, { x: side + i * wide, y: tops[i]!.y, w: wide, h: level * step }, '#fff', INK, 2.4);
        const name = `level ${level}`;
        label(textWidth(pen, name, size) < wide - 12 ? name : `${level}`, tops[i]!.x, floor - step / 2 + unit * 0.36, { size, align: 'center' });
      });
      line([[0, floor], [W, floor]], INK, 2);
      if (dead) { // on his back, with a cross above him
        const { x, y } = tops[3]!, r = small ? 8 : 11, over = y - 54 * k - r;
        c.save();
        c.translate(x + 12 * k, y - 37 * k);
        c.rotate((-140 * Math.PI) / 180);
        hero(0, 0, 0, 0, true, GREY, 0, k);
        c.restore();
        line([[x - r, over - r], [x + r, over + r]], INK, 3);
        line([[x - r, over + r], [x + r, over - r]], INK, 3);
      }
      if (!dead || again) hero(now.x, now.y, 0, now.vy, now.on, INK, 0, k);
      const under = floor + 14 + unit * 0.8;
      label(textWidth(pen, 'the first coyote', size) < 4 * wide ? 'the first coyote' : 'the first', side, under, { size });
      if (again) label(on ? 'a new one' : 'the same one', left, under, { size });
    },
  });
};
