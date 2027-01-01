import { arrow } from './lib/arrow';
import { soundPlayer, type SoundParts } from './lib/audio';
import { clamp, INK, SUN, thickness, timeline } from './lib/shared';
import { dot, ring } from './lib/shapes';
import { bird, tree } from './lib/sound';
import type { DemoMeta, DemoModule } from './lib/types';

export const ROUND = 1.6; // seconds from one start of the sound to the next
export const ROUNDS = 3; // then the example stops by itself
export const HOLE = 0.2; // seconds of silence at the end of a bad loop
const SECONDS = ROUND * ROUNDS;
const BARS = 64; // in one round
const CALL = [0.7, 0.95] as const; // the bird, once in every round

export const meta: DemoMeta = {
  alt: 'Sound bars in a closed circle around a tree with a bird. At the top, a yellow arrow goes from the end of the sound to its start, and the bars there are as tall as their neighbors, with no hole.',
  replay: 'Play with sound',
  toggle: 'Loop',
};

/** Level of the wind and the bird at second s of one round. The wind is equally loud at the end and at the start. A bad loop has a hole at its end. */
export function roundLevel(s: number, on: boolean) {
  if (!on && s >= ROUND - HOLE) return { wind: 0, bird: 0 };
  return { wind: 0.42 - 0.08 * Math.cos((s / ROUND) * 2 * Math.PI), bird: s >= CALL[0] && s < CALL[1] ? 0.8 : 0 };
}

/** The same rounds as in the picture. Only the very end of the example gets quiet, so that its stop is not one more hole. */
export const loopSound = (on: boolean): SoundParts => ({
  wind: (s) => roundLevel(s % ROUND, on).wind * clamp((SECONDS - s) / 0.3),
  birds: (s) => roundLevel(s % ROUND, on).bird,
});

export const loopText = (on: boolean) => (on
  ? 'The sound of wind and a bird plays 3 times. Its end runs straight into its start, so you hear no hole.'
  : 'Without it, the sound of wind and a bird plays 3 times, with a silence between each end and the next start. You hear a hole each time.');

export const create: DemoModule['create'] = (canvas, options) => {
  const sound = soundPlayer();
  return timeline(canvas, options, {
    slow: 1,
    length: () => SECONDS,
    rest: () => SECONDS,
    say: (_, on) => loopText(on),
    start: (_, on, byClick) => (byClick ? sound.play(loopSound(on), SECONDS) : 0),
    stop: sound.stop,
    draw(pen, u, _, on, moving) {
      const { c, W, H, px, small, line, label } = pen;
      const outer = small ? 156 : 190, inner = small ? 92 : 112, cx = W / 2, cy = H - 10 - outer; // only the bird reaches `outer`
      const reach = inner + 0.55 * (outer - inner); // just over the wind
      const turn = (s: number) => (s / ROUND) * 2 * Math.PI - Math.PI / 2; // one round is one turn, from the top
      const spoke = (s: number, from: number, to: number, color: string, width: number) => {
        const [x, y] = [Math.cos(turn(s)), Math.sin(turn(s))];
        line([[cx + x * from, cy + y * from], [cx + x * to, cy + y * to]], color, width);
      };
      const arc = (from: number, to: number, color: string, width: number) => {
        c.strokeStyle = color;
        c.lineWidth = thickness(px, width);
        c.beginPath();
        c.arc(cx, cy, inner - 5, turn(from), turn(to));
        c.stroke();
      };
      const now = moving ? u % ROUND : ROUND, end = ROUND - HOLE;
      arc(0, end, INK, 2);
      if (on) arc(end, ROUND, SUN, 5);
      for (let i = 0; i < BARS; i++) {
        const s = ((i + 0.5) / BARS) * ROUND, { wind, bird } = roundLevel(s, on), level = Math.max(wind, bird);
        if (!level) continue;
        c.globalAlpha = s <= now ? 1 : 0.28;
        spoke(s, inner + 3, inner + 3 + level * (outer - inner), s >= end ? SUN : INK, small ? 3 : 4);
      }
      c.globalAlpha = 1;
      if (moving) spoke(now, inner - 5, reach, INK, 2);

      const top = cy - reach - 12;
      label('start', cx + 26, top);
      if (on) {
        label('end', cx - 26, top, { align: 'right' });
        arrow(pen, [[cx - 17, top - 4 * px], [cx + 17, top - 4 * px]], SUN, { width: 3, head: 9 });
      } else {
        label('silence', cx - 6, top, { align: 'right' });
        label('end', cx + Math.cos(turn(end)) * reach - 12, cy + Math.sin(turn(end)) * reach - 2, { align: 'right' });
      }

      const size = small ? 0.9 : 1.2, floor = cy + 56 * size, tx = cx + 26 * size;
      line([[cx - 48 * size, floor], [cx + 48 * size, floor]], INK, 2);
      tree(pen, tx, floor, size);
      bird(pen, tx, floor, size, roundLevel(now, on).bird > 0 || !moving, INK);

      ['wind and', 'a bird'].forEach((words, i) => label(words, 14, H - 12 - (1 - i) * 18 * px)); // what plays
      label(`${ROUNDS} times`, W - 14, H - 12, { align: 'right' });
      for (let i = 0; i < ROUNDS; i++) { // one circle for each round, filled when it starts
        const x = W - 22 - (ROUNDS - 1 - i) * 22, y = H - 22 - 15 * px;
        if (!moving || u >= i * ROUND) dot(pen, x, y, 7, INK);
        ring(pen, x, y, 7, INK, 2);
      }
    },
  });
};
