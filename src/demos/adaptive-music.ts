import { soundPlayer, type SoundParts } from './lib/audio';
import { drawEnemy } from './lib/game-dev';
import { clamp, GREY, INK, SUN, timeline } from './lib/shared';
import { soundRow, steady, timeX } from './lib/sound';
import type { DemoMeta, DemoModule } from './lib/types';

const SECONDS = 8;
const ENEMY = 4; // he is over the enemy at this second
const JUMP = 0.6; // seconds from the start of his jump to its top
const FADE = 0.25; // one beat of the music
/** The parts of the music, and how many seconds before and after the enemy each one is at full level. The tune always plays. */
export const LAYERS = [{ name: 'tune', near: Infinity }, { name: 'drums', near: 2 }, { name: 'second tune', near: 1 }] as const;

export const meta: DemoMeta = {
  alt: 'The coyote walks along, jumps over an enemy and walks on. Below, three rows of sound: a tune that always plays, drums in yellow while the coyote is near the enemy, and a second tune in yellow while the coyote is very near.',
  replay: 'Play with sound',
  toggle: 'Adaptive music',
};

export const layerLevel = (i: number, s: number, on: boolean) =>
  (!i ? 1 : on ? clamp((LAYERS[i]!.near + FADE - Math.abs(s - ENEMY)) / FADE) : 0);

export const adaptiveSound = (on: boolean): SoundParts => ({
  music: () => 0.8,
  ...(on && { beat: (s: number) => 0.8 * layerLevel(1, s, on), song: (s: number) => layerLevel(2, s, on) }),
});

const adaptiveText = (on: boolean) => (on
  ? 'As the coyote comes near the enemy, drums join the tune, and then a second tune. After the enemy, only the first tune is left.'
  : 'Without it, the same calm tune plays all the time. Near the enemy, you hear no danger.');

export const create: DemoModule['create'] = (canvas, options) => {
  const sound = soundPlayer();
  return timeline(canvas, options, {
    slow: 1,
    length: () => SECONDS,
    rest: () => SECONDS,
    say: (_, on) => adaptiveText(on),
    start: (_, on, byClick) => (byClick ? sound.play(adaptiveSound(on), SECONDS) : 0),
    stop: sound.stop,
    draw(pen, u, _, on, moving) {
      const { W, H, small, line, label, ground, hero } = pen;
      const y = small ? 92 : 116, scale = small ? 0.9 : 1.1;
      // His way is the line of time of the rows below. At both ends he stands still, so that he is never cut.
      const way = timeX(W, SECONDS, u), x = clamp(way, 46, W - 46), air = (u - ENEMY) / JUMP;
      const jump = (k: number) => (Math.abs(k) < 1 ? (1 - k ** 2) * 40 * scale : 0);
      ground(y);
      drawEnemy(pen, timeX(W, SECONDS, ENEMY), y, scale);
      const path: [number, number][] = []; // his jump stays in gray, so that the still shows where he came from
      for (let k = -1; k <= Math.min(air, 1); k += 0.05) path.push([timeX(W, SECONDS, ENEMY + k * JUMP), y - jump(k) - 14 * scale]);
      if (path.length > 1) line(path, GREY, 2, [5, 5]);
      hero(x, y - jump(air), x === way ? 100 : 0, air * 100, !jump(air), INK, u * 0.6, scale);

      const gap = (H - y) / LAYERS.length, height = small ? 34 : 50;
      LAYERS.forEach(({ name }, i) => {
        const row = y + (i + 1) * gap - height / 2 - 10;
        label(name, 20, row - height / 2 - 8);
        soundRow(pen, SECONDS, moving ? u : undefined, {
          y: row, height, step: small ? 8.4 : 8,
          level: (s) => steady(s + i) * layerLevel(i, s, on),
          color: (s) => (i && layerLevel(i, s, on) ? SUN : INK),
        });
      });
    },
  });
};
