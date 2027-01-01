import { soundPlayer, type SoundParts } from './lib/audio';
import { glide, INK, timeline } from './lib/shared';
import { beforeAfter, CLOSE, CLOSING, SPAN, toneRows, toneSpace, truck } from './lib/sound';
import type { DemoMeta, DemoModule } from './lib/types';

const OPEN = 10; // Hz: lower than people hear, so nothing is removed
const CUT = 200; // Hz: above the rumble, below nearly all of the voice

export const meta: DemoMeta = {
  alt: 'One sound drawn as five waves: four quicker ones next to a talking coyote, and a slow one at the bottom next to a truck. From one moment on, the slow wave is almost flat and the others stay.',
  replay: 'Play with sound',
  toggle: 'High-pass filter',
};

/** Where the filter starts to remove, in Hz. */
export const cutAt = (s: number) => OPEN * (CUT / OPEN) ** glide(s, CLOSE, CLOSING);

/** How much of a wave of `hz` is left at second s, 0 to 1. The same slope as the filter that plays: 12 dB per octave. */
export const passes = (hz: number, s: number, on: boolean) => (on && s > CLOSE ? 1 / Math.sqrt(1 + (cutAt(s) / hz) ** 4) : 1);

/** Level of the voice: a short pause between the words. */
const talk = (s: number) => (s % 0.9 < 0.68 ? 0.45 + 0.55 * Math.abs(Math.sin(s * 9.3)) : 0);

export const rumbleSound = (on: boolean): SoundParts => ({ voice: talk, rumble: () => 1, ...(on && { highpass: cutAt }) });

export const highPassText = (on: boolean) => (on
  ? 'The filter removes most of the low rumble of the truck. The voice is higher, so nearly all of it stays.'
  : 'Without it, the low rumble of the truck covers the voice all the time.');

export const create: DemoModule['create'] = (canvas, options) => {
  const sound = soundPlayer();
  return timeline(canvas, options, {
    slow: 1,
    length: () => SPAN,
    rest: () => SPAN,
    say: (_, on) => highPassText(on),
    start: (_, on, byClick) => (byClick ? sound.play(rumbleSound(on), SPAN) : 0),
    stop: sound.stop,
    draw(pen, u, _, on, moving) {
      const { px, small, label, line, hero } = pen, { left, x0, x1, high, low } = toneSpace(pen);
      const feet = small ? 112 : 146;
      hero(left - 10, feet, 0, 0, true, INK);
      for (const [y0, y1] of [[-34, -39], [-28, -28], [-22, -17]] as const) line([[left + 19, feet + y0], [left + 27, feet + y1]], INK); // it talks
      label('voice', left, feet + 8 + 11 * px, { align: 'center' });
      truck(pen, left, low);
      label('rumble', left, low + 14 + 11 * px, { align: 'center' });
      toneRows(pen, { x0, x1, high, low, seconds: SPAN, now: moving ? u : undefined, gain: (hz, s) => passes(hz, s, on) });
      beforeAfter(pen, x0, x1, on ? 'before' : 'voice and rumble', on ? 'with filter' : undefined);
    },
  });
};
