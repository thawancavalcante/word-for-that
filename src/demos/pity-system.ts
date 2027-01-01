import { drawChest } from './lib/game-design';
import { timeline } from './lib/shared';
import type { DemoMeta, DemoModule } from './lib/types';

const ROW = 10;
export const MOST = 20; // tries of the unlucky player without a pity system
export const LUCKY = 3; // the try on which the lucky player wins, by chance
const EACH = 0.12, HOLD = 0.5; // seconds to open one chest, and at the end

export const meta: DemoMeta = {
  alt: 'Two players open numbered chests. The lucky one finds a sword in chest 3. The unlucky one finds only empty chests until the limit, where the sword is certain and the chest is marked.',
  replay: 'Replay',
  toggle: 'Pity system',
};

/** What the unlucky player finds in each chest, in order. The last one is the sure win. */
export const unlucky = (limit: number, on: boolean): boolean[] =>
  Array.from({ length: on ? limit : MOST }, (_, i) => on && i + 1 === limit);

export function pityText(limit: number, on: boolean) {
  if (!on) return `Without it, the unlucky player opens ${MOST} chests and all of them are empty. The next one can be empty too.`;
  return `The lucky player wins on try ${LUCKY}, by chance. The unlucky one finds ${limit - 1} empty chests, so try ${limit} is a sure win.`;
}

export const create: DemoModule['create'] = (canvas, options) => {
  const length = (limit: number, on: boolean) => (LUCKY + unlucky(limit, on).length) * EACH + HOLD;
  return timeline(canvas, options, {
    slow: 1,
    length,
    rest: length,
    say: pityText,
    draw(pen, u, limit, on) {
      const { W, H, px, small, label } = pen;
      const size = small ? 13 : 14, unit = size * px, w = small ? 32 : 44, tall = w * 1.1 + unit * 1.7, title = unit * 1.7;
      const finds = unlucky(limit, on), rows = Math.ceil(finds.length / ROW), cell = (W - (small ? 8 : 40)) / ROW, left = (W - cell * ROW) / 2;
      const between = small ? 6 : 16;
      let y = (H - title * 2 - between - tall * (1 + rows)) / 2;
      const player = (name: string, chests: boolean[], marked: boolean, start: number) => {
        label(name, left + cell / 2 - w / 2, y + unit);
        y += title;
        chests.forEach((sword, i) => {
          const x = left + (i % ROW + 0.5) * cell, floor = y + Math.floor(i / ROW) * tall + w * 1.1;
          const open = u >= (start + i + 1) * EACH - 1e-6;
          drawChest(pen, x, floor, w, { open, sword: open && sword, marked: open && sword && marked });
          label(String(i + 1), x, floor + unit * 1.05, { size, align: 'center' });
        });
        y += Math.ceil(chests.length / ROW) * tall + between;
      };
      player('Lucky player', [false, false, true], false, 0);
      player('Unlucky player', finds, true, LUCKY);
    },
  });
};
