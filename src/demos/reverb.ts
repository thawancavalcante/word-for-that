import { pageValue } from '../lib/prompt';
import { soundPlayer, type SoundParts } from './lib/audio';
import { rays } from './lib/shapes';
import { clamp, INK, mix, SUN, timeline, ZONE } from './lib/shared';
import { soundRow, timeX } from './lib/sound';
import { measure } from './lib/time';
import type { DemoMeta, DemoModule } from './lib/types';

const SECONDS = 5; // the whole figure, left to right, for every length of the reverb
const STEP = 0.3; // seconds until the foot lands
export const STEP_END = 0.5; // the sound of the step itself is over
const TAIL = 0.3; // level of the reverb when it starts: below the step, so that the step stays clear
const FALL = 60; // dB that the reverb loses in the time of the control
const CUT = 0.01; // seconds a dry step takes to stop

export const meta: DemoMeta = {
  alt: 'The coyote takes one step in a room. Below, a few tall sound bars for the step, then a long row of bars that get shorter: the reverb.',
  replay: 'Play with sound',
};

/** Level of the sound at second s. The reverb falls 60 dB in `seconds`, which is how the length of a reverb is measured. */
export function stepLevel(s: number, seconds: number, on: boolean) {
  if (s < STEP) return 0;
  if (s < STEP_END) return mix(1, TAIL, (s - STEP) / (STEP_END - STEP));
  const after = s - STEP_END;
  return TAIL * (on ? 10 ** ((-FALL / 20) * (after / seconds)) : clamp(1 - after / CUT));
}

/** What the player gets: noise for the step and its reverb. */
export const reverbSound = (seconds: number, on: boolean): SoundParts => ({ noise: (s) => stepLevel(s, seconds, on) });

/** Height of a bar, 0 to 1. Even steps in dB, so the bars fall in a straight line and reach 0 when the reverb has lost its 60 dB. */
export function heard(level: number) {
  const silence = TAIL * 10 ** (-FALL / 20);
  return level <= silence ? 0 : clamp(1 - Math.log(level) / Math.log(silence));
}

/** Size of the room, 0 to 1. It grows with every step of the control. */
export const roomSize = (seconds: number) => clamp((seconds - 0.5) / 3.5);

export function reverbText(seconds: number, on: boolean) {
  if (!on) return 'Without it, the sound stops together with the step, as if there were no room around it.';
  return `The step is short, but its sound fades away over ${pageValue(seconds, { unit: 's' })}. The longer it takes, the bigger the room seems.`;
}

export const create: DemoModule['create'] = (canvas, options) => {
  const sound = soundPlayer();
  const length = (seconds: number, on: boolean) => STEP_END + (on ? seconds : 0.6) + 0.5;
  return timeline(canvas, options, {
    slow: 1,
    length,
    rest: () => STEP + 0.1,
    say: reverbText,
    start: (seconds, on, byClick) => (byClick ? sound.play(reverbSound(seconds, on), length(seconds, on)) : 0),
    stop: sound.stop,
    draw(pen, u, seconds, on, moving) {
      const { c, W, px, small, line, label, ground, hero } = pen;
      const y = small ? 166 : 212, scale = small ? 1.1 : 1.3, k = roomSize(seconds);
      const wide = mix(small ? 104 : 130, W - 40, k), high = mix(small ? 70 : 88, y - 16, k);
      if (on) {
        c.fillStyle = ZONE;
        c.globalAlpha = heard(stepLevel(u, seconds, on)); // the room is full of sound, then it empties
        c.fillRect((W - wide) / 2, y - high, wide, high);
        c.globalAlpha = 1;
      }
      ground(y);
      const left = (W - wide) / 2, top = y - high;
      line([[left, y], [left, top], [left + wide, top], [left + wide, y]], INK, 2);

      const walk = clamp(u / STEP), x = W / 2 - 16 * (1 - walk);
      hero(x, y - Math.sin(walk * Math.PI) * 5, walk < 1 ? 300 : 0, 0, true, INK, walk * 0.12, scale);
      if (u >= STEP && u < STEP_END) {
        rays(pen, x + 8 * scale, y - 3, [-0.25, -0.8], 6, 17, INK, 2.5);
        rays(pen, x - 8 * scale, y - 3, [0.25 - Math.PI, 0.8 - Math.PI], 6, 17, INK, 2.5);
      }

      const row = small ? 240 : 296, height = small ? 62 : 84;
      const x0 = timeX(W, SECONDS, STEP), x1 = timeX(W, SECONDS, STEP_END), x2 = timeX(W, SECONDS, STEP_END + seconds);
      label('step', x0 - 6, row - height / 2 - 9);
      soundRow(pen, SECONDS, moving ? u : undefined, {
        y: row, height, step: small ? 8.4 : 8,
        level: (s) => heard(stepLevel(s, seconds, on)),
        color: (s) => (on && s >= STEP_END && s < STEP_END + seconds ? SUN : INK),
      });
      if (!on) return;
      const low = row + height / 2 + 13;
      measure(pen, x1, x2, low);
      label(`reverb ${pageValue(seconds, { unit: 's' })}`, x1, low + 10 + 11 * px);
    },
  });
};
