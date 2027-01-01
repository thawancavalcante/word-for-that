import { soundPlayer, type SoundParts } from './lib/audio';
import { clamp, INK, SUN, timeline, type Pen } from './lib/shared';
import { rays } from './lib/shapes';
import { soundRow, steady, timeX } from './lib/sound';
import type { DemoMeta, DemoModule } from './lib/types';

const SECONDS = 4;
export const FOUND = 2; // he reaches the diamond, and the stinger starts
const LENGTH = 1.1;
const NOTES = [440, 554, 659, 880], NOTE = 0.1; // Hz and seconds: they climb fast, and the last one stays. Same key as the music

export const meta: DemoMeta = {
  alt: 'The coyote walks to a diamond and holds it up. Below, two rows of sound: the music goes on all the time, and one short yellow burst starts exactly when the coyote gets the diamond.',
  replay: 'Play with sound',
  toggle: 'Stinger',
};

export const stingerLevel = (s: number, on: boolean) => {
  const t = s - FOUND;
  return on && t >= 0 && t < LENGTH ? clamp(t / 0.01) * (1 - clamp((t - 0.35) / (LENGTH - 0.35))) ** 1.5 : 0;
};

export const stingerSound = (on: boolean): SoundParts => ({
  music: () => 0.8, // the same with and without the stinger
  ...(on && {
    tone: (s: number) => 0.45 * stingerLevel(s, on), // about 9 dB over the music
    pitch: (s: number) => NOTES[clamp(Math.floor((s - FOUND) / NOTE), 0, NOTES.length - 1)]!,
    chord: (s: number) => 0.2 * stingerLevel(s, on),
  }),
});

const stingerText = (on: boolean) => (on
  ? 'The coyote gets the diamond, and one short burst of notes plays over the music. You hear that this moment matters.'
  : 'Without it, the coyote gets the diamond, and only the same music goes on. You hear nothing special.');

function diamond({ c, line }: Pen, x: number, y: number, size: number) {
  const at = (points: [number, number][]) => points.map(([dx, dy]) => [x + dx * size, y + dy * size] as [number, number]);
  const edge = at([[0, 0], [-13, -14], [-7, -21], [7, -21], [13, -14], [0, 0]]);
  c.fillStyle = '#fff';
  c.beginPath();
  for (const [px, py] of edge) c.lineTo(px, py);
  c.fill();
  line(edge, INK, 2);
  line(at([[-13, -14], [13, -14]]), INK, 2);
  line(at([[-5, -14], [0, 0], [5, -14]]), INK, 1.5);
}

export const create: DemoModule['create'] = (canvas, options) => {
  const sound = soundPlayer();
  return timeline(canvas, options, {
    slow: 1,
    length: () => SECONDS,
    rest: () => SECONDS,
    say: (_, on) => stingerText(on),
    start: (_, on, byClick) => (byClick ? sound.play(stingerSound(on), SECONDS) : 0),
    stop: sound.stop,
    draw(pen, u, _, on, moving) {
      const { W, small, label, ground, hero } = pen;
      const y = small ? 124 : 150, scale = small ? 1.1 : 1.35;
      const x = timeX(W, SECONDS, FOUND), walk = clamp(u / FOUND), got = clamp((u - FOUND) / 0.12);
      ground(y);
      // The burst lies right under the place where he gets the diamond.
      hero(x - (1 - walk) * (x - 52), y, walk < 1 ? 100 : 0, 0, true, INK, u * 0.6, scale);
      const held = y - 50 * scale, from = x + 30 * scale; // above his ears, and on the ground in front of him
      diamond(pen, from + (x - from) * got, y - 2 + (held - y + 2) * got, scale);
      if (on && got === 1) rays(pen, x, held - 11 * scale, [-2.6, -2.05, -1.57, -1.09, -0.54], 18 * scale, 28 * scale, SUN, 3);

      const now = moving ? u : undefined, step = small ? 8.4 : 8;
      const rows = small ? [{ y: 198, height: 62 }, { y: 296, height: 40 }] : [{ y: 232, height: 80 }, { y: 346, height: 50 }];
      label('stinger', 20, rows[0]!.y - rows[0]!.height / 2 - 8);
      soundRow(pen, SECONDS, now, { ...rows[0]!, step, level: (s) => stingerLevel(s, on), color: (s) => (stingerLevel(s, on) ? SUN : INK) });
      label('music', 20, rows[1]!.y - rows[1]!.height / 2 - 8);
      soundRow(pen, SECONDS, now, { ...rows[1]!, step, level: steady, color: () => INK });
    },
  });
};
