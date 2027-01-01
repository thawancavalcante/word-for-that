import { soundPlayer, type SoundParts } from './lib/audio';
import { bomb } from './lib/bomb';
import { INK, SUN, timeline } from './lib/shared';
import { rays } from './lib/shapes';
import { soundBar } from './lib/sound';
import type { DemoMeta, DemoModule } from './lib/types';

const SECONDS = 2;
const BAR = 0.04;
export const START = 0.12; // all layers start at the same moment

export const meta: DemoMeta = {
  alt: 'Three rows of sound bars that start at the same moment: a short crack, a deep boom and a long roar. Under a line, as in a sum, their total: the taller and longer sound of one explosion.',
  replay: 'Play with sound',
  toggle: 'Layering',
};

const from = (s: number, level: (after: number) => number) => (s < START ? 0 : level(s - START));
/** The level of each layer over time. The first one plays alone when the others are off. */
export const LAYERS = [
  { name: 'crack', level: (s: number) => from(s, (t) => 0.7 * Math.exp(-14 * t)) },
  { name: 'boom', level: (s: number) => from(s, (t) => 0.75 * Math.exp(-4.5 * t)) },
  { name: 'roar', level: (s: number) => from(s, (t) => 0.5 * Math.exp(-1.8 * t)) },
];
const own = (i: number, on: boolean) => (on || !i ? LAYERS[i]!.level : () => 0);

/** The level of all layers together: their powers add up. */
export const together = (s: number, on: boolean) => Math.hypot(...LAYERS.map((_, i) => own(i, on)(s)));

export const layeringSound = (on: boolean): SoundParts => ({ noise: own(0, on), ...(on && { rumble: own(1, on), wind: own(2, on) }) });

const layeringText = (on: boolean) => (on
  ? 'A sharp crack, a deep boom and a long roar start together. You hear one big explosion.'
  : 'Without it, only the crack plays. The explosion sounds small and thin.');

export const create: DemoModule['create'] = (canvas, options) => {
  const sound = soundPlayer();
  return timeline(canvas, options, {
    slow: 1,
    length: () => SECONDS,
    rest: () => SECONDS,
    say: (_, on) => layeringText(on),
    start: (_, on, byClick) => (byClick ? sound.play(layeringSound(on), SECONDS) : 0),
    stop: sound.stop,
    draw(pen, u, _, on, moving) {
      const { W, H, px, small, line, label } = pen;
      const x0 = small ? 146 : 180, x1 = W - 20, scale = small ? 74 : 88, step = ((x1 - x0) * BAR) / SECONDS;
      const x = (s: number) => x0 + (s / SECONDS) * (x1 - x0);
      const row = (y: number, level: (s: number) => number, color: string) => {
        for (let i = 0; i < SECONDS / BAR; i++) {
          const s = (i + 0.275) * BAR;
          soundBar(pen, x0 + i * step, y, step * 0.55, level(s) * scale, color, !moving || s <= u);
        }
      };
      const gap = small ? 60 : 72, sum = small ? 208 : 248, total = (sum + H) / 2 - 2;
      LAYERS.forEach(({ name }, i) => {
        const y = (small ? 38 : 44) + i * gap;
        label(name, 44, y + 5.5 * px);
        if (i && on) for (const way of [[7, 0], [0, 7]] as const) line([[25 - way[0], y - way[1]], [25 + way[0], y + way[1]]], INK, 2); // a plus sign
        row(y, own(i, on), INK);
      });
      line([[20, sum], [x1, sum]], INK, 2); // as under the numbers of a sum
      row(total, (s) => together(s, on), on ? SUN : INK);
      if (on) row(total, own(0, on), INK); // the crack is still the same: the rest is what the other layers add
      if (moving) for (const [top, bottom] of [[8, sum - 8], [sum + 8, H - 8]] as const) line([[x(u), top], [x(u), bottom]], INK, 2);

      const middle = (x0 - 6) / 2 + 4, floor = total + (small ? 14 : 18);
      bomb(pen, middle, floor);
      if (u >= START) rays(pen, middle, floor - 24, [0, 0.45, 2.69, Math.PI, 3.6, -0.45], 31, 44, INK, 2.5);
      label('explosion', middle, floor + 14 + 11 * px, { align: 'center' });
    },
  });
};
