import { pageValue } from '../lib/prompt';
import { soundPlayer } from './lib/audio';
import { clamp, timeline } from './lib/shared';
import type { DemoMeta, DemoModule } from './lib/types';
import { splitCut, talk, tune } from './lib/video';

export const SECONDS = 5; // the whole figure, left to right
export const CUT = 2.2; // when the picture changes
const FADE = 0.04; // seconds; a sound that stops at once is heard as a click
const LATEST = 0.4; // seconds after the cut: the still is never later

const seconds = (value: number) => pageValue(value, { unit: 's' });

export const meta: DemoMeta = {
  alt: 'A small screen above two tracks, picture and sound. The screen already shows shot 2 while the sound of shot 1 goes on.',
  replay: 'Play with sound',
};

/** When the sound of shot one ends and the sound of shot two starts. */
export const soundEnd = (extra: number, on: boolean) => (on ? CUT + extra : CUT);

/** Level of the voice of shot one at second s, 0 to 1. */
export const voiceLevel = (s: number, extra: number, on: boolean) => talk(s) * clamp((soundEnd(extra, on) - s) / FADE);

/** Level of the tune of shot two at second s, 0 to 1. */
export const musicLevel = (s: number, extra: number, on: boolean) => clamp((s - soundEnd(extra, on)) / FADE);

/** The still: shot two is on the screen and shot one is still heard. Without the effect, the same moment. */
export const restTime = (extra: number) => CUT + Math.min(extra / 2, LATEST);

export const lCutText = (extra: number, on: boolean) =>
  on
    ? `You still hear shot 1 for ${seconds(extra)} after the picture changes to shot 2.`
    : 'Without it, the voice stops at the same moment the picture changes, so the cut feels hard.';

export const create: DemoModule['create'] = (canvas, options) => {
  const sound = soundPlayer();
  return timeline(canvas, options, {
    slow: 1,
    length: () => SECONDS,
    rest: restTime,
    say: lCutText,
    start: (extra, on, byClick) =>
      byClick ? sound.play({ voice: (s) => voiceLevel(s, extra, on), music: (s) => musicLevel(s, extra, on) }, SECONDS) : 0,
    stop: sound.stop,
    draw(pen, now, extra, on, moving) {
      splitCut(pen, {
        seconds: SECONDS, cut: CUT, change: soundEnd(extra, on), now, moving,
        levels: [talk, tune],
        nameTwo: CUT + LATEST,
        gap: on ? seconds(extra) : undefined,
      });
    },
  });
};
