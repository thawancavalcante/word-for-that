import { pageValue } from '../lib/prompt';
import { soundPlayer, type SoundParts } from './lib/audio';
import { clamp, INK, SUN, timeline } from './lib/shared';
import { soundRow, timeX } from './lib/sound';
import { measure } from './lib/time';
import type { DemoMeta, DemoModule } from './lib/types';

const SECONDS = 2.4;
const BAR = 0.04; // seconds from one bar to the next
export const START = 0.28; // the note starts here for every value, at the edge of a bar
export const END = 2.2;
const RELEASE = 0.12; // the same soft end for every value

export const meta: DemoMeta = {
  alt: 'One long note drawn as sound bars. Its first bars are low and grow in a straight line until they reach a dashed line, the full level. Then the bars stay that tall.',
  replay: 'Play with sound',
};

/** Level of the note at second s, 0 to 1. */
export function noteLevel(s: number, ms: number, on: boolean) {
  if (s < START || s >= END) return 0;
  return Math.min(on && ms ? clamp((s - START) / (ms / 1000)) : 1, (END - s) / RELEASE);
}

/** True while the note is still on its way to full level. */
export const rising = (s: number, ms: number, on: boolean) => on && s >= START && s < START + ms / 1000;

export const attackSound = (ms: number, on: boolean): SoundParts => ({ chord: (s) => noteLevel(s, ms, on) });

export function attackText(ms: number, on: boolean) {
  if (!on || !ms) return `${on ? 'At 0 ms' : 'Without it'}, the note is at full level from its first moment. It starts hard, like a hit.`;
  const text = `The note starts very quiet and reaches full level after ${pageValue(ms, { unit: 'ms' })}.`;
  if (ms <= 50) return `${text} That is so fast that it still starts hard.`;
  return ms <= 600 ? `${text} It starts softly.` : `${text} That is slow: a short sound would end before it gets loud.`;
}

export const create: DemoModule['create'] = (canvas, options) => {
  const sound = soundPlayer();
  return timeline(canvas, options, {
    slow: 1,
    length: () => SECONDS,
    rest: () => SECONDS,
    say: attackText,
    start: (ms, on, byClick) => (byClick ? sound.play(attackSound(ms, on), SECONDS) : 0),
    stop: sound.stop,
    draw(pen, u, ms, on, moving) {
      const { W, px, small, line, label } = pen;
      const y = small ? 164 : 200, height = small ? 190 : 240, top = y - height / 2 - 5;
      const x0 = timeX(W, SECONDS, START), low = y + height / 2 + 20, text = low + 13 + 11 * px;
      label('full level', 20, top - 10);
      line([[20, top], [W - 20, top]], INK, 2, [7, 7]);
      soundRow(pen, SECONDS, moving ? u : undefined, {
        y, height, step: timeX(W, SECONDS, BAR) - timeX(W, SECONDS, 0),
        level: (s) => noteLevel(s, ms, on),
        color: (s) => (rising(s, ms, on) ? SUN : INK),
      });
      if (!on || !ms) return label('the note starts', x0, text);
      measure(pen, x0, timeX(W, SECONDS, START + ms / 1000), low);
      label(`attack ${pageValue(ms, { unit: 'ms' })}`, x0, text);
    },
  });
};
