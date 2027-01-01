import { pageValue } from '../lib/prompt';
import { drawChest } from './lib/game-design';
import { timeline } from './lib/shared';
import type { DemoMeta, DemoModule } from './lib/types';

const SIDE = 10;
export const CHESTS = SIDE * SIDE;
const EACH = 0.025, HOLD = 0.4; // seconds to open one chest, and at the end

export const meta: DemoMeta = {
  alt: 'A hundred chests in ten rows. The few with a sword are marked. Some rows have three of them, and some have none.',
  replay: 'Replay',
};

/** The luck of each chest, from 0 to 1. Always the same, so that the still and the play agree. */
const LUCK = (() => {
  let n = 25125;
  return Array.from({ length: CHESTS }, () => (n = (n * 16807) % 2147483647) / 2147483647);
})();

export const hasSword = (chest: number, value: number, on: boolean) => !on || LUCK[chest]! < value / 100;
export const swords = (value: number) => LUCK.filter((_, chest) => hasSword(chest, value, true)).length;

export function dropText(value: number, on: boolean) {
  if (!on) return 'Without it, every chest has the sword, so finding one is nothing special.';
  if (!value) return `At 0% the sword is in none of the ${CHESTS} chests.`;
  return `Each chest has a ${pageValue(value, { unit: '%' })} chance of a sword. Here ${swords(value)} of ${CHESTS} have one. The next ${CHESTS} can have more or fewer.`;
}

export const create: DemoModule['create'] = (canvas, options) => {
  const length = () => CHESTS * EACH + HOLD;
  return timeline(canvas, options, {
    slow: 1,
    length,
    rest: length,
    say: dropText,
    draw(pen, u, value, on) {
      const { W, H, small } = pen;
      const wide = (W - (small ? 12 : 60)) / SIDE, tall = (H - (small ? 10 : 16)) / SIDE, w = small ? 27 : 33;
      for (let i = 0; i < CHESTS; i++) {
        const open = u >= (i + 1) * EACH, sword = open && hasSword(i, value, on);
        const x = W / 2 + ((i % SIDE) - (SIDE - 1) / 2) * wide, floor = (small ? 2 : 4) + (Math.floor(i / SIDE) + 1) * tall;
        drawChest(pen, x, floor, w, { open, sword, marked: sword && on });
      }
    },
  });
};
