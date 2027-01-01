import { soundPlayer, type SoundParts } from './lib/audio';
import { clamp, INK, mix, SUN, timeline } from './lib/shared';
import { bird, landing, soundRow, timeX, tree } from './lib/sound';
import { measure } from './lib/time';
import type { DemoMeta, DemoModule } from './lib/types';

const SECONDS = 4;
export const STEPS = [0.5, 1, 1.5, 2, 2.5]; // the coyote puts a foot down, then it stands and listens
export const CALLS = [0.75, 1.75, 2.95, 3.3]; // a bird calls
const CALL = 0.2; // seconds

export const meta: DemoMeta = {
  alt: 'The coyote walks through a forest, with wind in the trees and a bird on a branch. Below, five tall groups of sound bars for its steps, and a low row of bars under them that never stops.',
  replay: 'Play with sound',
  toggle: 'Ambience',
};

const calling = (s: number) => CALLS.some((at) => s >= at && s < at + CALL);

/** Level of the wind, and of the bird: low, and the wind is always there. */
export const wind = (s: number) => 0.13 + 0.03 * Math.sin(s * 2.1);
export const call = (s: number) => (calling(s) ? 0.26 : 0);
export const steps = (s: number) => landing(s, STEPS);

export const ambienceSound = (on: boolean): SoundParts => ({ noise: steps, ...(on && { wind, birds: call }) });

const ambienceText = (on: boolean) => (on
  ? 'Under the steps, soft wind never stops, and a bird calls. You can hear that the coyote is in a forest.'
  : 'Without it, there is only silence between the steps. You see a forest, but you do not hear one.');

export const create: DemoModule['create'] = (canvas, options) => {
  const sound = soundPlayer();
  return timeline(canvas, options, {
    slow: 1,
    length: () => SECONDS,
    rest: () => SECONDS,
    say: (_, on) => ambienceText(on),
    start: (_, on, byClick) => (byClick ? sound.play(ambienceSound(on), SECONDS) : 0),
    stop: sound.stop,
    draw(pen, u, _, on, moving) {
      const { W, px, small, line, label, ground, hero } = pen;
      const y = small ? 146 : 182, size = small ? 1 : 1.25;
      const trees = [0.12, 0.5, 0.88].map((k) => k * W);
      for (const x of trees) tree(pen, x, y, size);
      ground(y);

      bird(pen, trees[2]!, y, size, on && (calling(u) || u >= CALLS.at(-1)!), SUN);
      if (on) {
        for (const lower of [0, 14, 28]) { // the wind, between the first two trees
          line(Array.from({ length: 31 }, (_, i) => [trees[0]! + (50 + i * 1.7) * size, y - 96 * size + lower * size + 4 * Math.sin(i / 5 + u * 4)]), SUN, 2.5);
        }
      }

      const first = STEPS[0]! - 0.4, last = STEPS.at(-1)!, way = clamp((u - first) / (last - first)), walks = way > 0 && way < 1;
      hero(mix(0.24, 0.68, way) * W, y, walks ? 100 : 0, 0, true, INK, (((u - last) / 0.5) * Math.PI + Math.PI / 2) / 26, small ? 1.1 : 1.35);

      const row = small ? 232 : 290, height = small ? 92 : 124, step = timeX(W, SECONDS, 0.05) - timeX(W, SECONDS, 0), now = moving ? u : undefined;
      label('steps', timeX(W, SECONDS, STEPS[0]!), row - height / 2 - 8);
      soundRow(pen, SECONDS, now, { y: row, height, step, level: steps, color: () => INK });
      if (on) soundRow(pen, SECONDS, now, { y: row, height, step, level: (s) => Math.max(wind(s), call(s)), color: () => SUN });
      const from = timeX(W, SECONDS, on ? 0 : last + 0.3), to = timeX(W, SECONDS, SECONDS), low = row + height / 2 + 12;
      measure(pen, from, to, low);
      label(on ? 'ambience' : 'silence', (from + to) / 2, low + 11 + 11 * px, { align: 'center' });
    },
  });
};
