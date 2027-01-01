import { pageValue } from '../lib/prompt';
import { arrow } from './lib/arrow';
import { soundPlayer, type SoundParts } from './lib/audio';
import { clamp, INK, SUN, timeline } from './lib/shared';
import type { DemoMeta, DemoModule } from './lib/types';

const SECONDS = 3;
/** "Yes, sir, yes": each sound of the words, and if it is an S. */
export const SOUNDS = [
  { text: 'ye', from: 0.2, to: 0.5, sharp: false }, { text: 'S', from: 0.5, to: 0.8, sharp: true },
  { text: 'S', from: 1.1, to: 1.4, sharp: true }, { text: 'ir', from: 1.4, to: 1.7, sharp: false },
  { text: 'ye', from: 2, to: 2.3, sharp: false }, { text: 'S', from: 2.3, to: 2.6, sharp: true },
];
export const VOWEL = 0.5; // level of the other sounds: an S without the effect is twice as loud

export const meta: DemoMeta = {
  alt: 'The words "yes, sir, yes" as a sound wave. Each S is a block of quick, sharp spikes. A yellow arrow shows that the spikes come down to about the height of the other sounds, which do not change.',
  replay: 'Play with sound',
};

/** Level at second s, 0 to 1, and if an S is heard there. Only an S is turned down. */
export function levelAt(s: number, dB: number, on: boolean) {
  const sound = SOUNDS.find(({ from, to }) => s >= from && s < to);
  if (!sound) return { level: 0, sharp: false };
  const shape = clamp(Math.min(s - sound.from, sound.to - s) / 0.04); // starts and ends softly
  return { level: shape * (sound.sharp ? (on ? 10 ** (-dB / 20) : 1) : VOWEL), sharp: sound.sharp };
}

/** Height of the drawn wave, -1 to 1: slow and round, or quick and uneven for an S. */
export function wave(s: number, dB: number, on: boolean) {
  const { level, sharp } = levelAt(s, dB, on);
  return level * (sharp ? Math.sin(s * 30 * 2 * Math.PI) * (0.8 + 0.2 * Math.sin(s * 57)) : Math.sin(s * 10 * 2 * Math.PI));
}

export function deEsserSound(dB: number, on: boolean): SoundParts {
  const part = (wanted: boolean) => (s: number) => { const { level, sharp } = levelAt(s, dB, on); return sharp === wanted ? level : 0; };
  const vowels = part(false);
  return { voice: (s) => 1.8 * vowels(s), ess: part(true) }; // now an S is as much louder as in the picture
}

export function deEsserText(dB: number, on: boolean) {
  if (!on) return 'Without it, each S is much louder than the rest of the word, and it cuts into your ears.';
  if (!dB) return 'At 0 dB, nothing changes: each S is much louder than the rest of the word.';
  const text = `Each S comes down by ${pageValue(dB, { unit: 'dB' })}, and the other sounds stay as they are.`;
  if (dB < 4) return `${text} The S is still sharp.`;
  return dB <= 8 ? `${text} The S fits into the word.` : `${text} The S is so soft that “yes” sounds almost like “ye”.`;
}

export const create: DemoModule['create'] = (canvas, options) => {
  const sound = soundPlayer();
  return timeline(canvas, options, {
    slow: 1,
    length: () => SECONDS,
    rest: () => SECONDS,
    say: deEsserText,
    start: (dB, on, byClick) => (byClick ? sound.play(deEsserSound(dB, on), SECONDS) : 0),
    stop: sound.stop,
    draw(pen, u, dB, on, moving) {
      const { c, W, H, px, small, line, label } = pen;
      const tall = small ? 100 : 124, y = small ? 156 : 184, now = moving ? u : SECONDS;
      const x = (s: number) => 20 + (s / SECONDS) * (W - 40);
      const draw = (from: number, to: number, value: number, color: string, width: number) => {
        const points: [number, number][] = [];
        for (let s = from; s <= to; s += 0.002) points.push([x(s), y - wave(s, value, on) * tall]);
        if (points.length > 1) line(points, color, width);
      };
      for (const [from, to, alpha] of [[0, now, 1], [now, SECONDS, 0.28]] as const) {
        c.globalAlpha = alpha * 0.5; // what is taken away
        if (on && dB) for (const { from: a, to: b, sharp } of SOUNDS) if (sharp) draw(Math.max(a, from), Math.min(b, to), 0, SUN, 1.5);
        c.globalAlpha = alpha;
        draw(from, to, dB, INK, 2);
      }
      c.globalAlpha = 1;
      SOUNDS.forEach(({ text, from, to, sharp }, i) => { // two sounds are one word, so their letters meet
        const first = i % 2 === 0;
        label(text, x(first ? to : from) + (first ? 0.5 : -0.5), H - 18, { align: first ? 'right' : 'left', size: sharp ? 24 : 17 });
      });
      if (moving) line([[x(u), y - tall], [x(u), y + tall]], INK, 2);
      if (!on || !dB) return;
      const side = x((SOUNDS[1]!.to + SOUNDS[2]!.from) / 2), top = y - tall; // in the pause between two S
      arrow(pen, [[side, top], [side, y - 10 ** (-dB / 20) * tall]], SUN, { width: 4, head: 12 });
      label(`−${pageValue(dB, { unit: 'dB' })}`, side, top - 8 - 3 * px, { align: 'center' });
    },
  });
};
