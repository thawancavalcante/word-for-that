import { pageValue } from '../lib/prompt';
import { soundPlayer, type SoundParts } from './lib/audio';
import { glide, INK, SUN, timeline } from './lib/shared';
import { beforeAfter, CLOSE, CLOSING, cymbal, drum, PARTS, SPAN, toneRows, toneSpace } from './lib/sound';
import type { DemoMeta, DemoModule } from './lib/types';

const STEP = (PARTS[4]! / PARTS[0]!) ** (1 / 4); // from one wave to the next: about 3 times as high
const OPEN = PARTS[4]! * STEP ** 0.5; // Hz: half a step above the highest wave

export const meta: DemoMeta = {
  alt: 'One sound drawn as five waves, from quick waves at the top, next to a cymbal, to a slow wave at the bottom, next to a drum. From one moment on, the three quick waves are almost flat and the two slow ones stay. A bar beside them covers the waves that are removed.',
  replay: 'Play with sound',
};

/** Where the filter starts to remove, in Hz. The five waves are the whole range, so every 20% is one wave more, counted from the top. */
export const cutoff = (removed: number) => OPEN / STEP ** (removed / 20);

const cutoffAt = (s: number, removed: number) => cutoff(removed * glide(s, CLOSE, CLOSING));

/** How much of a wave of `hz` is left at second s, 0 to 1. The same slope as the filter that plays: 24 dB per octave. */
export const kept = (hz: number, s: number, removed: number, on: boolean) =>
  on && removed && s > CLOSE ? 1 / (1 + (hz / cutoffAt(s, removed)) ** 4) : 1;

export const filterSound = (removed: number, on: boolean): SoundParts => ({
  music: () => 1,
  song: () => 1,
  beat: () => 1,
  ...(on && removed && { lowpass: (s) => cutoffAt(s, removed) }),
});

export function filterText(removed: number, on: boolean) {
  if (!on) return 'Without it, you hear the cymbal as clearly as the drum, even through a closed door.';
  if (!removed) return 'At 0%, nothing is removed. The music is as clear as without the filter.';
  const text = `The filter removes the top ${pageValue(removed, { unit: '%' })} of the pitch range.`;
  if (removed <= 10) return `${text} The cymbal gets softer, and the rest stays.`;
  if (removed <= 20) return `${text} The cymbal is almost gone, and the rest stays.`;
  if (removed <= 40) return `${text} The cymbal is gone, and the music is less bright.`;
  if (removed <= 70) return `${text} The cymbal is gone and the drum stays, like music behind a door.`;
  return `${text} Only the drum is left: too muffled to follow the music.`;
}

export const create: DemoModule['create'] = (canvas, options) => {
  const sound = soundPlayer();
  return timeline(canvas, options, {
    slow: 1,
    length: () => SPAN,
    rest: () => SPAN,
    say: filterText,
    start: (removed, on, byClick) => (byClick ? sound.play(filterSound(removed, on), SPAN) : 0),
    stop: sound.stop,
    draw(pen, u, removed, on, moving) {
      const { c, W, px, label, line } = pen, { left, x0, high, low } = toneSpace(pen), gap = (low - high) / 4, scale = W - 80, x1 = scale - 18;
      cymbal(pen, left, high);
      label('high', left, high + 26 + 11 * px, { align: 'center' });
      drum(pen, left, low);
      label('low', left, low + 26 + 11 * px, { align: 'center' });
      toneRows(pen, { x0, x1, high, low, seconds: SPAN, now: moving ? u : undefined, gain: (hz, s) => kept(hz, s, removed, on) });
      beforeAfter(pen, x0, x1, on && removed ? 'before' : 'full sound', on && removed ? 'with filter' : undefined);
      if (!on || !removed) return;
      const top = high - gap / 2, long = low + gap / 2 - top; // the whole range, from the highest sound to the lowest
      line([[scale, top], [scale, top + long]], INK, 2);
      for (const y of [top, top + long]) line([[scale - 6, y], [scale + 6, y]], INK, 2);
      const down = long * (removed / 100) * glide(u, CLOSE, CLOSING);
      c.fillStyle = SUN;
      c.fillRect(scale - 6, top, 12, down);
      if (u >= CLOSE + CLOSING) label(pageValue(removed, { unit: '%' }), scale + 12, top + down / 2 + 5 * px);
    },
  });
};
