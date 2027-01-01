import { pageValue } from '../lib/prompt';
import { arrow } from './lib/arrow';
import { soundPlayer, type SoundParts } from './lib/audio';
import { INK, SUN, timeline } from './lib/shared';
import { levelBars, type Step } from './lib/sound';
import type { DemoMeta, DemoModule } from './lib/types';

const SECONDS = 4.2;
const BAR = 0.1;
const LINE = -14; // dB below the maximum: only what is louder comes down
/** One voice: the level of each bar, in three parts. The shout is far above the line, the whispers are below it. */
export const PARTS = [
  { name: 'whisper', from: 0.1, bars: [0.1, 0.16, 0.19, 0.14, 0.18, 0.11, 0.17, 0.19, 0.15, 0.18, 0.1] },
  { name: 'shout', from: 1.5, bars: [0.7, 0.95, 1, 0.85, 0.6, 0.9, 1, 0.75, 0.95, 0.8, 0.65] },
  { name: 'whisper', from: 2.9, bars: [0.12, 0.18, 0.15, 0.19, 0.11, 0.17, 0.14, 0.19, 0.16, 0.18, 0.1] },
];

export const meta: DemoMeta = {
  alt: 'One voice drawn as sound bars: a whisper, a shout, and a whisper again. The tall bars of the shout are pressed down toward the low bars of the whispers, which stay as they are.',
  replay: 'Play with sound',
};

/** The level after compression, 0 to 1. The loudest sound comes down by `dB`, less loud ones by less, and below the line nothing changes. */
export function pressed(level: number, dB: number, on: boolean) {
  const over = 20 * Math.log10(level) - LINE;
  return on && over > 0 ? 10 ** ((LINE + over * (1 + dB / LINE)) / 20) : level;
}

const voiceBars = (dB: number, on: boolean): Step[] => PARTS.flatMap(({ from, bars }) =>
  bars.map((before, i) => ({ s: from + (i + 0.5) * BAR, before, after: pressed(before, dB, on) })));

export function compressionSound(dB: number, on: boolean): SoundParts {
  const bars = voiceBars(dB, on);
  return { voice: (s) => bars.find((bar) => Math.abs(s - bar.s) <= BAR / 2)?.after ?? 0 };
}

export function compressionText(dB: number, on: boolean) {
  if (!on) return 'Without it, the shout is far louder than the whisper. One volume does not fit both.';
  if (!dB) return 'At 0 dB, nothing changes: the shout is far louder than the whisper.';
  const text = `Only what is above the dashed line comes down, the loudest part by ${pageValue(dB, { unit: 'dB' })}.`;
  if (dB < 4) return `${text} The shout still jumps out.`;
  return dB <= 8 ? `${text} Shout and whisper are closer now.` : `${text} The shout is hardly louder than the whisper: it sounds flat.`;
}

export const create: DemoModule['create'] = (canvas, options) => {
  const sound = soundPlayer();
  return timeline(canvas, options, {
    slow: 1,
    length: () => SECONDS,
    rest: () => SECONDS,
    say: compressionText,
    start: (dB, on, byClick) => (byClick ? sound.play(compressionSound(dB, on), SECONDS) : 0),
    stop: sound.stop,
    draw(pen, u, dB, on, moving) {
      const { W, px, small, line, label } = pen;
      const top = small ? 40 : 46, y = small ? 284 : 340, height = y - top;
      const x = (s: number) => 20 + (s / SECONDS) * (W - 40), at = (level: number) => y - level * height;
      levelBars(pen, voiceBars(dB, on), { x, y, height, width: (x(BAR) - x(0)) * 0.6, now: moving ? u : undefined });
      line([[20, y], [W - 20, y]], INK, 2);
      for (const { name, from, bars } of PARTS) label(name, x(from + (bars.length * BAR) / 2), y + 12 + 11 * px, { align: 'center' });
      if (moving) line([[x(u), top], [x(u), y]], INK, 2);
      if (!on || !dB) return;
      line([[20, at(10 ** (LINE / 20))], [W - 20, at(10 ** (LINE / 20))]], INK, 2, [7, 7]);
      const side = x(PARTS[2]!.from) - 2, end = at(pressed(1, dB, true)); // in the free space beside the shout, with its label above everything that moves
      arrow(pen, [[side, top], [side, end]], SUN, { width: 4, head: 12 });
      label(`−${pageValue(dB, { unit: 'dB' })}`, side, top - 12, { align: 'center' });
    },
  });
};
