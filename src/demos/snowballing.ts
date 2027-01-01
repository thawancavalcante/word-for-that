import { pageValue } from '../lib/prompt';
import { drawCoin, drawSword } from './lib/game-design';
import { box, outline } from './lib/shapes';
import { glide, INK, SUN, timeline, ZONE } from './lib/shared';
import { textWidth } from './lib/text';
import type { DemoMeta, DemoModule } from './lib/types';

export const ROUNDS = 4, PAY = 10, LEAD = 10; // rounds, coins for a round with the first sword, and the lead at the start
const EACH = 0.8, GROW = 0.45, WAIT = 0.4, HOLD = 0.3; // seconds: a round, its blocks growing, before the first round, at the end

export const meta: DemoMeta = {
  alt: 'Two players on towers, one block for each round of coins, at the start and after 4 rounds. The one with a small lead gets a bigger block in each round, so the lead, in yellow, grows.',
  replay: 'Replay',
  toggle: 'Snowballing',
};

/** What the leader has: the lead at the start, then one block for each round. Each block is bigger than the last by the chosen part. */
export const blocks = (value: number, on: boolean) =>
  [LEAD, ...Array.from({ length: ROUNDS }, (_, i) => PAY * (1 + (on ? value / 100 : 0)) ** (i + 1))];
const sum = (list: number[]) => list.reduce((a, b) => a + b, 0);
/** How many coins the leader is ahead after some rounds. The other one gets the same pay in every round. */
export const lead = (rounds: number, value: number, on: boolean) => sum(blocks(value, on).slice(0, rounds + 1)) - rounds * PAY;

export function snowballText(value: number, on: boolean) {
  const percent = pageValue(value, { unit: '%' });
  if (!on || !value) return `${on ? `At ${percent}` : 'Without it,'} both earn the same in every round. After ${ROUNDS} rounds, the leader is still only ${LEAD} coins ahead.`;
  return `The leader buys a better sword in each round, and it earns ${percent} more coins than the last one. The lead grows from ${LEAD} coins to ${Math.round(lead(ROUNDS, value, on))}.`;
}

export const create: DemoModule['create'] = (canvas, options) => {
  const length = () => WAIT + ROUNDS * EACH + HOLD;
  return timeline(canvas, options, {
    slow: 1,
    length,
    rest: length,
    say: snowballText,
    draw(pen, u, value, on) {
      const { c, W, H, px, small, line, label, hero } = pen;
      const size = small ? 14 : 15, unit = size * px, k = small ? 1.05 : 1.4, active = on && value > 0;
      const names = H - 10, counts = names - unit * 1.2, floor = counts - unit - 6;
      const coin = (floor - 46 * k - 8) / sum(blocks(50, true)); // the highest tower still has room for him
      const wide = small ? 66 : 88, middle = W * 0.4;
      line([[0, floor], [W, floor]], INK);

      /** Two players after some rounds. `part` is how much of the last block is there: it grows under him. */
      const pair = (x: number, rounds: number, part: number, name: string) => {
        const now = (list: number[]) => list.map((coins, i) => (rounds && i === list.length - 1 ? coins * part : coins));
        const mine = now(blocks(value, on).slice(0, rounds + 1)), other = now(Array<number>(rounds).fill(PAY));
        const ahead = x + wide + (small ? 8 : 14), more = Math.round(sum(mine)) - Math.round(sum(other));
        const high = floor - sum(mine) * coin, low = floor - sum(other) * coin;
        if (active) box(pen, { x: ahead, y: high, w: wide, h: low - high }, ZONE);
        for (const [left, list, sword] of [[x, other, 0.7], [ahead, mine, 0.7 + (more - LEAD) / 110]] as const) {
          let y = floor;
          for (const coins of list) {
            y -= coins * coin;
            outline(pen, { x: left, y, w: wide, h: coins * coin });
          }
          const at = left + wide * 0.42;
          drawSword(c, at + 15 * k, y - 13 * k, -0.4, 0, { scale: k * sword });
          hero(at, y, 0, 0, true, INK, 0, k);
          const text = `${Math.round(sum(list))}`, r = unit * 0.42, start = left + (wide - textWidth(pen, text, size) - r * 2 - 5) / 2;
          drawCoin(c, start + r, counts - unit * 0.36, r);
          label(text, start + r * 2 + 5, counts, { size });
        }
        // How much higher the tower of the leader is.
        const edge = ahead + wide + 10;
        line([[edge, high], [edge, low]], active ? SUN : INK, active ? 4 : 2);
        label(`+${more}`, edge + 9, Math.min((high + low) / 2 + unit * 0.36, floor - 7), { size });
        label(name, x + wide + 4, names, { size, align: 'center' });
      };
      pair(small ? 6 : 16, 0, 1, 'start');
      const s = u - WAIT, round = Math.min(ROUNDS, Math.floor(s / EACH) + 1);
      if (s < 0) return;
      const part = glide(s - (round - 1) * EACH, 0, GROW);
      pair(middle + (small ? 46 : 70), round, part, part < 1 ? `round ${round}` : `after ${round} ${round > 1 ? 'rounds' : 'round'}`);
    },
  });
};
