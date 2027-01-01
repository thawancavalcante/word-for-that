import { pageValue } from '../lib/prompt';
import { soundPlayer, type SoundParts } from './lib/audio';
import { clamp, INK, SUN, timeline } from './lib/shared';
import { soundRow, steady, timeX } from './lib/sound';
import { measure } from './lib/time';
import type { DemoMeta, DemoModule } from './lib/types';

const SECONDS = 6; // the whole figure, left to right, for every length of the crossfade
const MIDDLE = 3;
// Without the crossfade. The next song enters on the first note of its tune.
const STOP = 2;
const START = 3;
const BAR = 1 / 8; // seconds from one bar to the next: a crossfade of any length starts and ends between two bars
const CUT = 0.05; // seconds the first song takes to stop: a hard cut would click

export const meta: DemoMeta = {
  alt: 'Two rows of sound bars, one for each song. The bars of the first song get shorter while the bars of the next one get taller.',
  replay: 'Play with sound',
};

/** How far the crossfade is at second s: 0 before it, 1 after it. */
const progress = (s: number, length: number) => clamp((s - MIDDLE) / length + 0.5);

/** Volume of both songs at second s. The two squares always add up to 1, so the total stays level: an equal power crossfade. */
export function songGains(s: number, length: number, on: boolean) {
  if (!on) return { first: clamp((STOP - s) / CUT), next: s < START ? 0 : 1 };
  const angle = (progress(s, length) * Math.PI) / 2;
  return { first: clamp(Math.cos(angle)), next: clamp(Math.sin(angle)) };
}

/** What the player gets: the first song is the music. */
export const crossfadeSound = (length: number, on: boolean): SoundParts => ({
  music: (s) => songGains(s, length, on).first,
  song: (s) => songGains(s, length, on).next,
});

/** True while both songs play. */
export const shared = (s: number, length: number, on: boolean) => on && progress(s, length) > 0 && progress(s, length) < 1;

export function crossfadeText(length: number, on: boolean) {
  if (!on) return 'Without it, the first song stops, and there is a silence before the next one starts.';
  return `For ${pageValue(length, { unit: 's' })}, both songs play: one gets quieter while the other gets louder. Together they stay as loud as one.`;
}

export const create: DemoModule['create'] = (canvas, options) => {
  const sound = soundPlayer();
  return timeline(canvas, options, {
    slow: 1,
    length: () => SECONDS,
    rest: () => MIDDLE,
    say: crossfadeText,
    start: (length, on, byClick) => (byClick ? sound.play(crossfadeSound(length, on), SECONDS) : 0),
    stop: sound.stop,
    draw(pen, u, length, on, moving) {
      const { W, px, small, label } = pen;
      const now = moving ? u : undefined;
      const height = small ? 84 : 110, step = timeX(W, SECONDS, BAR) - timeX(W, SECONDS, 0);
      const first = small ? 84 : 96, next = small ? 270 : 312;
      const color = (s: number) => (shared(s, length, on) ? SUN : INK);
      label('first song', 20, first - height / 2 - 12);
      soundRow(pen, SECONDS, now, { y: first, height, step, color, level: (s) => steady(s) * songGains(s, length, on).first });
      label('next song', 20, next - height / 2 - 12);
      soundRow(pen, SECONDS, now, { y: next, height, step, color, level: (s) => steady(s + 2) * songGains(s, length, on).next });

      const [from, to] = on ? [MIDDLE - length / 2, MIDDLE + length / 2] : [STOP, START];
      const x0 = timeX(W, SECONDS, from), x1 = timeX(W, SECONDS, to), y = first + height / 2 + 16;
      measure(pen, x0, x1, y);
      label(on ? pageValue(length, { unit: 's' }) : 'silence', (x0 + x1) / 2, y + 10 + 11 * px, { align: 'center' });
    },
  });
};
