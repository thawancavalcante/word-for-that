import { pageValue } from '../lib/prompt';
import { arrow } from './lib/arrow';
import { soundPlayer, type SoundParts } from './lib/audio';
import { glide, SUN, timeline } from './lib/shared';
import { beforeAfter, CLOSE, CLOSING, cymbal, drum, PARTS, SPAN, toneRows, toneSpace } from './lib/sound';
import type { DemoMeta, DemoModule } from './lib/types';

export const HEAVY = 6; // dB: this recording has that much too much of the low part, and too little of the high part

export const meta: DemoMeta = {
  alt: 'One sound drawn as five waves, from quick ones at the top, next to a cymbal, to slow ones at the bottom, next to a drum. From one moment on, the low waves are smaller, the high waves are bigger, and the middle one stays.',
  replay: 'Play with sound',
};

/** What the EQ does at second s, in dB: the high part goes up by it, and the low part down. */
const turned = (s: number, dB: number, on: boolean) => (on ? dB * glide(s, CLOSE, CLOSING) : 0);

/** Level of a part when the high part of an even sound goes up by `dB` and the low part down. The parts beside the middle change half as much, like the two filters that play. */
export const tilt = (hz: number, dB: number) => 10 ** ((dB * (PARTS.indexOf(hz) - 2)) / 2 / 20);

export const eqLevel = (hz: number, s: number, dB: number, on: boolean) => tilt(hz, turned(s, dB, on) - HEAVY);

export const eqSound = (dB: number, on: boolean): SoundParts => ({
  music: () => 1,
  song: () => 1,
  beat: () => 1,
  tilt: (s) => turned(s, dB, on) - HEAVY,
});

export function eqText(dB: number, on: boolean) {
  if (!on) return 'Without EQ, this recording is heavy: the drum booms, and the cymbal is hard to hear.';
  if (!dB) return 'At 0 dB, nothing changes: the drum booms, and the cymbal is hard to hear.';
  const text = `EQ turns the low part down by ${pageValue(dB, { unit: 'dB' })} and the high part up by the same.`;
  if (dB < HEAVY - 2) return `${text} The drum still booms.`;
  if (dB <= HEAVY + 2) return `${text} Now you hear the drum and the cymbal about equally well.`;
  return `${text} That is too much: the drum is weak, and the cymbal is sharp.`;
}

export const create: DemoModule['create'] = (canvas, options) => {
  const sound = soundPlayer();
  return timeline(canvas, options, {
    slow: 1,
    length: () => SPAN,
    rest: () => SPAN,
    say: eqText,
    start: (dB, on, byClick) => (byClick ? sound.play(eqSound(dB, on), SPAN) : 0),
    stop: sound.stop,
    draw(pen, u, dB, on, moving) {
      const { px, small, label } = pen, { left, x0: start, x1: right, high, low } = toneSpace(pen);
      const x0 = start + (small ? 8 : 0), x1 = right - (small ? 84 : 90), side = (x1 + right + 14) / 2, gap = (low - high) / 4, text = 11 * px;
      cymbal(pen, left, high);
      label('high', left, high + 26 + text, { align: 'center' });
      label('middle', left, (high + low) / 2 + text / 2, { align: 'center' });
      drum(pen, left, low);
      label('low', left, low + 26 + text, { align: 'center' });
      toneRows(pen, {
        x0, x1, high, low, seconds: SPAN, now: moving ? u : undefined, size: 0.7,
        gain: (hz, s) => eqLevel(hz, s, dB, on),
        before: (hz) => tilt(hz, -HEAVY),
      });
      beforeAfter(pen, x0, x1, on && dB ? 'before' : 'heavy sound', on && dB ? 'with EQ' : undefined);
      if (!on || !dB || u < CLOSE + CLOSING) return;
      const long = gap * (0.25 + dB / 16), value = pageValue(dB, { unit: 'dB' });
      for (const [y, way, sign] of [[high + gap / 2, -1, '+'], [low - gap / 2, 1, '−']] as const) {
        arrow(pen, [[side, y - (way * long) / 2], [side, y + (way * long) / 2]], SUN, { width: 3, head: 11 });
        label(sign + value, side, y - way * (gap * 0.65 + 8) + (way < 0 ? text : 0), { align: 'center' });
      }
    },
  });
};
