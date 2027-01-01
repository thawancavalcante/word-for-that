import { pageValue } from '../lib/prompt';
import { soundPlayer, type SoundParts } from './lib/audio';
import { INK, SUN, timeline } from './lib/shared';
import { levelBars, type Step } from './lib/sound';
import type { DemoMeta, DemoModule } from './lib/types';

const SECONDS = 4.5;
const EVERY = 1.5; // seconds from one clip to the next
const BAR = 0.13;
const START = 0.1;
/** The same words in each clip, with quiet and loud parts. */
export const WORDS = [0.45, 0.8, 1, 0.6, 0.3, 0.7, 0.9, 0.55, 0.75, 0.35];
/** How far below the maximum the loudest part of each clip was recorded, in dB. */
const CLIPS = [14, 0, 7];

export const meta: DemoMeta = {
  alt: 'Three clips drawn as groups of sound bars. They were recorded at different levels. The quiet ones are turned up and the loud one is turned down, until the tallest bar of each clip reaches the same line.',
  replay: 'Play with sound',
  toggle: 'Normalization',
};

const level = (dB: number) => 10 ** (dB / 20);

/** What each clip changes by, in dB, so that its loudest part ends `space` dB below the maximum. */
export const changes = (space: number) => CLIPS.map((below) => below - space);

/** The bars of the three clips. */
export const clipBars = (space: number, on: boolean): Step[] => CLIPS.flatMap((below, clip) => WORDS.map((word, i) => {
  const before = word * level(-below);
  return { s: START + clip * EVERY + (i + 0.5) * BAR, before, after: on ? before * level(changes(space)[clip]!) : before };
}));

export function normalizationSound(space: number, on: boolean): SoundParts {
  const bars = clipBars(space, on);
  return { voice: (s) => bars.find((bar) => Math.abs(s - bar.s) <= BAR / 2)?.after ?? 0 };
}

export function normalizationText(space: number, on: boolean) {
  if (!on) return 'Without it, the first clip is too quiet, the second is loud, and the third is in between.';
  const text = `Each whole clip goes up or down, until its loudest part is ${pageValue(space, { unit: 'dB' })} below the maximum.`;
  return space < 10 ? `${text} Now they are equally loud.` : `${text} They are equal, but all of them are quiet.`;
}

const signed = (dB: number) => `${dB > 0 ? '+' : dB < 0 ? '−' : ''}${pageValue(Math.abs(dB), { unit: 'dB' })}`;

export const create: DemoModule['create'] = (canvas, options) => {
  const sound = soundPlayer();
  return timeline(canvas, options, {
    slow: 1,
    length: () => SECONDS,
    rest: () => SECONDS,
    say: normalizationText,
    start: (space, on, byClick) => (byClick ? sound.play(normalizationSound(space, on), SECONDS) : 0),
    stop: sound.stop,
    draw(pen, u, space, on, moving) {
      const { W, px, small, line, label } = pen;
      const top = small ? 48 : 56, y = small ? 256 : 306, height = y - top, x1 = W - 96, text = 11 * px;
      const x = (s: number) => 20 + (s / SECONDS) * (x1 - 20), goal = y - height * level(-space);
      label('maximum', 20, top - 9);
      line([[20, top], [x1, top]], INK, 2, [2, 6]);
      line([[20, y], [x1, y]], INK, 2);
      levelBars(pen, clipBars(space, on), { x, y, height, width: (x(BAR) - x(0)) * 0.6, now: moving ? u : undefined });
      CLIPS.forEach((_, i) => {
        const middle = x(START + i * EVERY + WORDS.length * BAR / 2);
        label(`clip ${i + 1}`, middle, y + 10 + text, { align: 'center' });
        if (on) label(signed(changes(space)[i]!), middle, y + 10 + text + 19 * px, { align: 'center' });
      });
      if (moving) line([[x(u), top], [x(u), y]], INK, 2);
      if (!on) return;
      line([[20, goal], [x1 + 8, goal]], SUN, 3);
      line([[x1 + 8, top], [x1 + 8, goal]], INK, 2); // the space at the top
      for (const end of [top, goal]) line([[x1 + 3, end], [x1 + 13, end]], INK, 2);
      label(pageValue(space, { unit: 'dB' }), x1 + 18, (top + goal) / 2 + text / 2);
    },
  });
};
