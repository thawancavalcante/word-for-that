import { arrow } from './lib/arrow';
import { bomb } from './lib/bomb';
import { drawFireball, drawSword } from './lib/game-design';
import { box } from './lib/shapes';
import { clamp, INK, mix, SUN, timeline } from './lib/shared';
import { readable } from './lib/text';
import type { DemoMeta, DemoModule } from './lib/types';

const WEAPONS = 3, EACH = 3; // sword, fireball and bomb, and the players who start with each one
export const BEST = 1; // the fireball, in the middle
const WAIT = 0.4, GAP = 0.25, HOP = 0.5, HOLD = 0.4; // seconds

export const meta: DemoMeta = {
  alt: 'Three weapons with their players above them. The fireball beats the sword and the bomb, so all nine players end up at the fireball.',
  replay: 'Replay',
  toggle: 'Dominant strategy',
};

/** Which weapon beats which. Without a dominant one, they go around in a circle. */
export const beats = (on: boolean): [number, number][] => (on ? [[BEST, 0], [BEST, 2]] : [[0, 1], [1, 2], [2, 0]]);

interface Player { from: number; to: number; seat: number; newSeat: number; start: number }
/** Where each player starts and ends. With a dominant weapon all go there. Without it, one of each three tries the next weapon. */
export function players(on: boolean): Player[] {
  let turn = 0;
  return Array.from({ length: WEAPONS * EACH }, (_, i) => {
    const from = i % WEAPONS, seat = Math.floor(i / WEAPONS), stay = { from, to: from, seat, newSeat: seat, start: Infinity };
    if (on ? from === BEST : seat < EACH - 1) return stay;
    const start = WAIT + turn * GAP;
    return { ...stay, to: on ? BEST : (from + 1) % WEAPONS, newSeat: on ? EACH + turn++ : seat, start: on ? start : WAIT + turn++ * GAP };
  });
}

/** Players at each weapon at second u. */
export const picks = (u: number, on: boolean) => Array.from({ length: WEAPONS }, (_, weapon) =>
  players(on).filter(({ from, to, start }) => (u < start + HOP / 2 ? from : to) === weapon).length);

export const strategyText = (on: boolean) => (on
  ? 'The fireball beats both of the others, so all 9 players pick it. Nobody uses the sword or the bomb.'
  : 'Without it, each weapon beats one and loses to one. All of them are used, by 3 players each.');

export const create: DemoModule['create'] = (canvas, options) => {
  const length = (_value: number, on: boolean) => WAIT + (on ? 5 : 2) * GAP + HOP + HOLD;
  return timeline(canvas, options, {
    slow: 1,
    length,
    rest: length,
    say: (_value, on) => strategyText(on),
    draw(pen, u, _value, on) {
      const { c, W, H, px, small, label, hero } = pen;
      const size = readable(px, small ? 14 : 15), unit = size * px, k = small ? 0.8 : 1.12;
      const side = small ? 52 : 72, mid = H - 42 - unit - side / 2, top = mid - side / 2, wide = W / WEAPONS;
      const x = (weapon: number) => (weapon + 0.5) * wide;
      const spot = (weapon: number, seat: number) => ({ x: x(weapon) + ((seat % EACH) - 1) * 52 * k, y: top - 8 - Math.floor(seat / EACH) * 48 * k });

      for (const [winner, loser] of beats(on)) {
        const color = on ? SUN : INK, width = on ? 3 : 2, dir = Math.sign(loser - winner);
        if (Math.abs(loser - winner) === 1) {
          const from = x(winner) + dir * (side / 2 + 8), to = x(loser) - dir * (side / 2 + 8);
          arrow(pen, [[from, mid], [to, mid]], color, { width });
          label('beats', (from + to) / 2 - dir * 5 * px, mid - 12, { size: small ? 13 : size, align: 'center' }); // beside the head of the arrow
        } else {
          const low = H - 16, under = mid + side / 2 + 8;
          arrow(pen, [[x(winner), under], [x(winner), low], [x(loser), low], [x(loser), under]], color, { width });
          label('beats', W / 2, low - 10, { size, align: 'center' });
        }
      }
      for (let weapon = 0; weapon < WEAPONS; weapon++) {
        const best = on && weapon === BEST;
        box(pen, { x: x(weapon) - side / 2, y: top, w: side, h: side }, best ? SUN : '#fff', INK, best ? 4 : 2.4, 12);
      }
      const half = side * 0.24;
      drawSword(c, x(0) - half, mid + half, -Math.PI / 4, 1, { scale: side / 66 });
      drawFireball(c, x(1) + side * 0.12, mid, side * 0.17);
      c.save();
      c.translate(x(2) - side * 0.05, mid + side * 0.36);
      c.scale(side / 96, side / 96);
      bomb(pen, 0, 0);
      c.restore();

      // At the top, where nobody jumps through them.
      picks(u, on).forEach((n, weapon) => label(n === 1 ? '1 player' : `${n} players`, x(weapon), 10 + unit * 0.8, { size, align: 'center' }));
      for (const { from, to, seat, newSeat, start } of players(on)) {
        const way = clamp((u - start) / HOP), a = spot(from, seat), b = spot(to, newSeat);
        const air = way > 0 && way < 1;
        hero(mix(a.x, b.x, way), mix(a.y, b.y, way) - Math.sin(Math.PI * way) * 50 * k, 0, way < 0.5 ? -1 : 1, !air, INK, 0, k);
      }
    },
  });
};
