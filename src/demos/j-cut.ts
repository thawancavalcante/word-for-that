import { pageValue } from '../lib/prompt';
import { soundPlayer } from './lib/audio';
import { clamp, timeline } from './lib/shared';
import type { DemoMeta, DemoModule } from './lib/types';
import { splitCut, talk, tune } from './lib/video';

export const SECONDS = 5; // the whole figure, left to right
export const CUT = 2.8; // when the picture changes
const FADE = 0.04; // seconds; a tune that stops at once is heard as a click

const seconds = (value: number) => pageValue(value, { unit: 's' });

export const meta: DemoMeta = {
  alt: 'A small screen above two tracks, picture and sound. The sound of shot 2 starts while the screen still shows shot 1.',
  replay: 'Play with sound',
};

/** When the sound of shot two starts. */
export const soundStart = (lead: number, on: boolean) => (on ? CUT - lead : CUT);

/** Level of the tune of shot one at second s, 0 to 1. */
export const musicLevel = (s: number, lead: number, on: boolean) => clamp((soundStart(lead, on) - s) / FADE);

/** Level of the voice of shot two at second s, 0 to 1. It says the same thing, earlier or later. */
export function voiceLevel(s: number, lead: number, on: boolean) {
  const spoken = s - soundStart(lead, on); // the player adds up its steps, so the start can come out a hair below 0
  return spoken < -1e-6 ? 0 : talk(spoken);
}

/** The still: the early sound is heard and its picture has not come yet. Close to the cut, clear of the name of shot one. Without the effect, the same moment. */
export const restTime = (lead: number) => CUT - Math.min(lead / 2, 0.4);

export const jCutText = (lead: number, on: boolean) =>
  on
    ? `You hear shot 2 for ${seconds(lead)} while you still see shot 1.`
    : 'Without it, picture and sound change at the same moment, so the new scene starts all at once.';

export const create: DemoModule['create'] = (canvas, options) => {
  const sound = soundPlayer();
  return timeline(canvas, options, {
    slow: 1,
    length: () => SECONDS,
    rest: restTime,
    say: jCutText,
    start: (lead, on, byClick) =>
      byClick ? sound.play({ music: (s) => musicLevel(s, lead, on), voice: (s) => voiceLevel(s, lead, on) }, SECONDS) : 0,
    stop: sound.stop,
    draw(pen, now, lead, on, moving) {
      splitCut(pen, {
        seconds: SECONDS, cut: CUT, change: soundStart(lead, on), now, moving,
        levels: [tune, (s) => voiceLevel(s, lead, on)],
        gap: on ? seconds(lead) : undefined,
      });
    },
  });
};
