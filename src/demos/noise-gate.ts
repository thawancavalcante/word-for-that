import { pageValue } from '../lib/prompt';
import { soundPlayer, type SoundParts } from './lib/audio';
import { clamp, INK, timeline } from './lib/shared';
import { levelBars, type Step } from './lib/sound';
import { textWidth } from './lib/text';
import type { DemoMeta, DemoModule } from './lib/types';

const SECONDS = 4.2;
const BAR = 0.1;
const LOWEST = -60; // dB: the bottom of the picture
const CLOSED = -24; // dB: how far the gate turns down what is under its level. It does not turn it off.
/** The level of each bar in dB, where 0 is the loudest possible. */
export const WORDS = [
  { name: 'voice', from: 0.4, bars: [-16, -9, -7, -10, -8, -12, -9, -15, -19] },
  { name: 'whisper', from: 2, bars: [-31, -27, -23, -26, -22, -24, -28, -25, -32] },
];
export const noise = (s: number) => -50 + 3 * Math.sin(s * 23);

export const meta: DemoMeta = {
  alt: 'Sound bars of a voice and a whisper, with low bars of noise before, between and after them. A dashed line lies above the noise and below the whisper. Every bar under the line is pale yellow: it is turned down.',
  replay: 'Play with sound',
};

/** The level after the gate, in dB. What is louder than `level` passes, what is quieter is turned down. */
export const gated = (dB: number, level: number, on: boolean) => (on && dB < level ? dB + CLOSED : dB);

const wordAt = (s: number) => WORDS.flatMap(({ from, bars }) => bars.map((dB, i) => ({ s: from + (i + 0.5) * BAR, dB }))).find((bar) => Math.abs(s - bar.s) < BAR / 2)?.dB;
const height = (dB: number) => clamp(1 - dB / LOWEST);

export const gateBars = (level: number, on: boolean): Step[] => Array.from({ length: Math.round(SECONDS / BAR) }, (_, i) => {
  const s = (i + 0.5) * BAR, dB = wordAt(s) ?? noise(s);
  return { s, before: height(dB), after: height(gated(dB, level, on)) };
});

/** The noise plays 32 dB louder than it is drawn, and the voice 8 dB, because small speakers would lose them. The gate does the same to both. */
export function gateSound(level: number, on: boolean): SoundParts {
  const gain = (dB: number) => Math.min(1, 10 ** (dB / 20));
  return {
    voice: (s) => { const dB = wordAt(s); return dB === undefined ? 0 : gain(gated(dB, level, on) + 8); },
    wind: (s) => { const dB = wordAt(s) ?? noise(s); return gain(noise(s) + 32 + gated(dB, level, on) - dB); },
  };
}

export function gateText(level: number, on: boolean) {
  if (!on) return 'Without it, you hear the noise in every pause between the words.';
  const text = `Everything quieter than ${pageValue(level, { unit: 'dB' })} is turned down.`;
  if (level < -53) return `${text} All of the noise is louder than that, so it stays.`;
  if (level < -47) return `${text} That is only part of the noise, so it comes and goes.`;
  if (level <= -33) return `${text} That is all of the noise in the pauses. The voice and the whisper pass.`;
  return level < -22 ? `${text} That is the noise, but also parts of the whisper.` : `${text} That is the noise, but also the whole whisper.`;
}

export const create: DemoModule['create'] = (canvas, options) => {
  const sound = soundPlayer();
  return timeline(canvas, options, {
    slow: 1,
    length: () => SECONDS,
    rest: () => SECONDS,
    say: gateText,
    start: (level, on, byClick) => (byClick ? sound.play(gateSound(level, on), SECONDS) : 0),
    stop: sound.stop,
    draw(pen, u, level, on, moving) {
      const { W, px, small, line, label } = pen;
      const top = small ? 30 : 36, y = small ? 284 : 340, tall = y - top, end = W - 30 - textWidth(pen, '−60 dB', 15);
      const x = (s: number) => 20 + (s / SECONDS) * (end - 20);
      levelBars(pen, gateBars(level, on), { x, y, height: tall, width: (x(BAR) - x(0)) * 0.6, now: moving ? u : undefined });
      line([[20, y], [end, y]], INK, 2);
      for (const { name, from, bars } of [...WORDS, { name: 'noise', from: 3.35, bars: Array(8) }]) label(name, x(from + (bars.length * BAR) / 2), y + 12 + 11 * px, { align: 'center' });
      if (moving) line([[x(u), top], [x(u), y]], INK, 2);
      if (!on) return;
      const at = y - height(level) * tall;
      line([[20, at], [end, at]], INK, 2, [7, 7]);
      label(pageValue(level, { unit: 'dB' }), end + 10, at + 5 * px);
    },
  });
};
