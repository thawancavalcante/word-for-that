import { pageValue } from '../lib/prompt';
import { soundPlayer, type SoundParts } from './lib/audio';
import { clamp, INK, SUN, timeline } from './lib/shared';
import { soundRow, steady, timeX } from './lib/sound';
import { measure } from './lib/time';
import type { DemoMeta, DemoModule } from './lib/types';

const SECONDS = 6; // the whole figure, left to right, for every length of the fade
export const END = 4.875; // the music is over, with and without the fade. In the middle of a long note, so that the cut is heard
const BAR = 1 / 8; // seconds from one bar to the next: every fade starts and ends between two bars
const CUT = 0.05; // seconds the music takes to stop without the fade: a harder cut would click

export const meta: DemoMeta = {
  alt: 'A row of sound bars. Near the end the bars get shorter and shorter, until nothing is left.',
  replay: 'Play with sound',
};

/** Volume of the music at second s: a straight line from full to silence. */
export const fadeLevel = (s: number, length: number, on: boolean) => clamp((END - s) / (on ? length : CUT));

/** True while the music gets quieter. */
export const fading = (s: number, length: number, on: boolean) => on && s > END - length && s < END;

export function fadeSound(length: number, on: boolean): SoundParts {
  const level = (s: number) => fadeLevel(s, length, on);
  return { music: level, song: level };
}

export function fadeText(length: number, on: boolean) {
  if (!on) return 'Without it, the music is at full volume and then stops in the middle of a note.';
  const text = `Over the last ${pageValue(length, { unit: 's' })}, the music gets quieter until it is gone.`;
  if (length < 1) return `${text} That is so fast that it almost feels like a cut.`;
  return length < 4 ? text : `${text} Here that is almost the whole song.`;
}

export const create: DemoModule['create'] = (canvas, options) => {
  const sound = soundPlayer();
  return timeline(canvas, options, {
    slow: 1,
    length: () => SECONDS,
    rest: () => SECONDS,
    say: fadeText,
    start: (length, on, byClick) => (byClick ? sound.play(fadeSound(length, on), SECONDS) : 0),
    stop: sound.stop,
    draw(pen, u, length, on, moving) {
      const { W, px, small, label } = pen;
      const y = small ? 150 : 188, height = small ? 180 : 230;
      label('music', 20, y - height / 2 - 12);
      soundRow(pen, SECONDS, moving ? u : undefined, {
        y, height, step: timeX(W, SECONDS, BAR) - timeX(W, SECONDS, 0),
        level: (s) => steady(s) * fadeLevel(s, length, on),
        color: (s) => (fading(s, length, on) ? SUN : INK),
      });
      const x0 = timeX(W, SECONDS, on ? END - length : END), x1 = timeX(W, SECONDS, on ? END : SECONDS), low = y + height / 2 + 22;
      measure(pen, x0, x1, low);
      label(on ? pageValue(length, { unit: 's' }) : 'silence', (x0 + x1) / 2, low + 13 + 11 * px, { align: 'center' });
    },
  });
};
