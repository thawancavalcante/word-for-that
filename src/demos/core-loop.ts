import { arrow } from './lib/arrow';
import { drawCoin, drawSword, SWORDS } from './lib/game-design';
import { drawEnemy } from './lib/game-dev';
import { dot, ring } from './lib/shapes';
import { clamp, GREY, INK, mix, SUN, timeline } from './lib/shared';
import type { DemoMeta, DemoModule } from './lib/types';

const ACT = 0.32, TRAVEL = 0.34; // seconds at each thing, and on each arrow
const ROUND = 3 * (ACT + TRAVEL), ROUNDS = 2;
// After two rounds he fights and gets coins once more. The play ends, and the still is, on the way to the upgrade.
const END = ROUND * ROUNDS + 2 * ACT + 1.5 * TRAVEL;
const EARN = 3; // coins from each fight

export const meta: DemoMeta = {
  alt: 'Three things in a circle, joined by arrows: fight, get coins, upgrade. With each round the coyote has a better sword.',
  replay: 'Replay',
  toggle: 'Core loop',
};

interface Moment {
  step: 0 | 1 | 2; // fight, coins, upgrade
  act: number; // 0 to 1 while the step happens
  travel: number; // 0 to 1 on the arrow after it
  sword: number; // 0, 1 or 2
  coins: number;
}

/** What is going on at time u. Off, only the fight repeats: the coins stay and the sword too. */
export function moment(u: number, on: boolean): Moment {
  if (!on) {
    const fights = 4, each = END / fights;
    const n = Math.min(Math.floor(u / each), fights);
    const act = n === fights ? 1 : clamp((u - n * each) / ACT);
    return { step: 0, act, travel: 0, sword: 0, coins: EARN * (n === fights ? fights : n + (act === 1 ? 1 : 0)) };
  }
  u = Math.min(u, END);
  const round = Math.floor(u / ROUND), inRound = u - round * ROUND;
  const step = Math.min(2, Math.floor(inRound / (ACT + TRAVEL))) as 0 | 1 | 2;
  const local = inRound - step * (ACT + TRAVEL);
  const act = clamp(local / ACT);
  const bought = step === 2 && act >= 0.5;
  return {
    step, act, travel: clamp((local - ACT) / TRAVEL),
    sword: round + (bought ? 1 : 0),
    coins: step === 0 || bought ? 0 : step === 1 ? Math.ceil(act * EARN) : EARN,
  };
}

const loopText = (_: number, on: boolean) =>
  on
    ? 'Fight to get coins, spend them on a better sword, and fight again with it.'
    : 'Without it, nothing connects the three: the coins pile up, and the sword never gets better.';

const HAND = 16, HANDLE = 5, HALF = 22; // from his middle to the sword, from there to the blade, and half of the enemy

/** The fight, from the middle of its picture. He runs as far as his sword needs, and only then the enemy is hit. */
export function bout(swing: number, sword: number) {
  const x = -46, enemy = 58, reach = HAND + HANDLE + SWORDS[sword]!.long;
  const run = swing * (enemy - HALF + 8 - x - reach); // the tip ends 8 inside
  const tip = x + run + reach, hit = clamp((tip - (enemy - HALF)) / 8);
  return { x: x + run, enemy: enemy + hit * 4, tip, hit };
}

type Point = [number, number];
type Curve = [Point, Point, Point];
const along = ([a, b, d]: Curve, k: number): Point =>
  [0, 1].map((i) => (1 - k) ** 2 * a[i]! + 2 * k * (1 - k) * b[i]! + k * k * d[i]!) as Point;

/** Rows of the pile, from the ground up. It holds 3, 6, 9 or 12 coins, one more of them per row each time. */
export const rows = (coins: number) => {
  const wide = coins / EARN + 1;
  return coins > EARN ? [wide, wide - 1, wide - 2] : [2, 1];
};

export const create: DemoModule['create'] = (canvas, options) =>
  timeline(canvas, options, {
    slow: 1,
    length: () => END + 0.3,
    rest: () => END,
    say: loopText,
    draw(pen, u, _value, on) {
      const { c, W, H, px, small, line, label, hero } = pen;
      const now = moment(u, on), k = small ? 0.92 : 1.2, size = small ? 14 : 16;
      const cx = W / 2, side = small ? 92 : 132; // the lower two are this far from the edges
      const high = small ? 88 : 104, low = H - 28 - size * px; // the ground of the pictures
      const name = (text: string, x: number, y: number) => label(text, x, y + 8 + size * px, { size, align: 'center' });

      // Fight: the coyote and his sword of this round, against a blob.
      const swing = now.step === 0 && now.act < 1 ? Math.sin(now.act * Math.PI) : 0;
      const { x: from, enemy, hit } = bout(swing, now.sword);
      const hx = cx + from * k, bx = cx + enemy * k;
      line([[cx - 80 * k, high], [cx + 88 * k, high]], INK, 2);
      drawSword(c, hx + HAND * k, high - 17 * k, mix(-0.75, 0.05, swing), now.sword, { scale: k });
      hero(hx, high, swing ? 200 : 0, 0, true, INK, u, k);
      drawEnemy(pen, bx, high, k, hit);
      name('fight', cx, high);

      // Coins: a small pile that gets spent, or one that only grows.
      const right = W - side, r = small ? 11 : 13;
      let left = now.coins;
      const pile = rows(Math.max(EARN, on ? 0 : now.coins));
      pile.forEach((count, row) => {
        for (let i = 0; i < count; i++) {
          const full = left-- > 0;
          if (full || on) drawCoin(c, right + (i - (count - 1) / 2) * r * 2.1, low - r - row * r * 1.85, r, { alpha: full ? 1 : 0.18 });
        }
      });
      name('get coins', right, low);

      // Upgrade: the swords so far, with the one he has now in black.
      const up = -Math.PI / 2;
      for (let level = 0; level <= now.sword; level++) {
        const gap = 34 * k;
        drawSword(c, side + (level - now.sword / 2) * gap, low - 10 * k, up, level, { scale: k * 1.15, color: level === now.sword ? INK : GREY });
      }
      name('upgrade', side, low);
      if (!on) return;

      const tall = (SWORDS[2].long + 5) * k * 1.15 + 10 * k;
      const mid = high - 24 * k, out = 98 * k;
      const curves: Curve[] = [
        [[cx + out, mid], [right, mid], [right, low - r * 4 - 18]],
        [[right - r * 2.4 - 18, low - 16], [cx, low + 12], [side + 60 * k, low - 16]],
        [[side, low - tall - 14], [side, mid], [cx - out, mid]],
      ];
      for (const curve of curves) arrow(pen, Array.from({ length: 25 }, (_, i) => along(curve, i / 24)), SUN, { width: 4, from: along(curve, 0.8) });
      label('again and again', cx, mix(high, low, 0.58), { size: size - 1, align: 'center' });
      if (now.travel > 0 && now.travel < 1) {
        const [x, y] = along(curves[now.step]!, now.travel);
        dot(pen, x, y, 8, SUN);
        ring(pen, x, y, 8, INK);
      }
    },
  });
