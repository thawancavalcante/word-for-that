import { soundPlayer, type SoundParts } from './lib/audio';
import { clamp, INK, mix, SUN, thickness, timeline } from './lib/shared';
import { dot, ring } from './lib/shapes';
import type { DemoMeta, DemoModule } from './lib/types';

export const SECONDS = 2.5;
const FLIGHT = 0.1; // seconds from the mouth to the microphone
export const THUMP = 0.3; // seconds
/** When the coyote says each word. `air` is when the burst of its P or B leaves the mouth. */
export const WORDS: { text: string; from: number; to: number; air?: number }[] = [
  { text: 'Please', air: 0.3, from: 0.56, to: 0.95 },
  { text: 'come', from: 1.1, to: 1.45 },
  { text: 'back', air: 1.6, from: 1.86, to: 2.25 },
];
const BURSTS = WORDS.flatMap(({ air }) => air ?? []);

export const meta: DemoMeta = {
  alt: 'The coyote says "Please come back" into a microphone. At the P and the B, yellow air flies from its mouth into the microphone, and the sound wave below makes a big, slow swing in yellow. The word "come" has none.',
  replay: 'Play with sound',
  toggle: 'Plosive',
};

/** Level of the voice, 0 to 1. */
export function voice(s: number) {
  const word = WORDS.find(({ from, to }) => s >= from && s < to);
  return word ? Math.sin(((s - word.from) / (word.to - word.from)) * Math.PI) ** 0.5 : 0;
}

/** How far the thump is at second s, 0 to 1, or nothing when there is none. It starts when the air reaches the microphone. */
export function thump(s: number, on: boolean) {
  const at = on ? BURSTS.find((air) => s >= air + FLIGHT && s < air + FLIGHT + THUMP) : undefined;
  return at === undefined ? undefined : (s - at - FLIGHT) / THUMP;
}

/** Height of the drawn wave, about -1 to 1: quick and low for the voice, slow and tall for a thump. */
export function wave(s: number, on: boolean) {
  const k = thump(s, on);
  return 0.26 * voice(s) * Math.sin(s * 18 * 2 * Math.PI) + (k === undefined ? 0 : 0.85 * Math.sin(k * 2 * Math.PI) * (1 - 0.4 * k));
}

export const plosiveSound = (on: boolean): SoundParts => ({
  voice: (s) => 0.7 * voice(s),
  ...(on && { tone: (s) => { const k = thump(s, on); return k === undefined ? 0 : Math.min(1, k * 12) * (1 - k); }, pitch: (s) => 100 - 45 * (thump(s, on) ?? 0) }),
});

const plosiveText = (on: boolean) => (on
  ? 'The P and the B each blow air into the microphone. Each burst makes a big, slow wave, and you hear a thump.'
  : 'A thin screen, the pop filter, stops the air before the microphone. You hear the words without a thump.');

export const create: DemoModule['create'] = (canvas, options) => {
  const sound = soundPlayer();
  return timeline(canvas, options, {
    slow: 1,
    length: () => SECONDS,
    rest: () => SECONDS,
    say: (_, on) => plosiveText(on),
    start: (_, on, byClick) => (byClick ? sound.play(plosiveSound(on), SECONDS) : 0),
    stop: sound.stop,
    draw(pen, u, _, on, moving) {
      const { c, W, H, px, small, line, label, ground, hero } = pen;
      const feet = small ? 150 : 184, size = small ? 2.1 : 2.6, x0 = small ? 74 : 130, mouth = x0 + 24 * size, y = feet - 26 * size;
      const mic = small ? 266 : 400, screen = mix(mouth, mic, 0.6);
      ground(feet);
      hero(x0, feet, 0, 0, true, INK, 0, size);

      line([[mic, y + 16], [mic, feet]], INK, 3);
      line([[mic - 16, feet - 2], [mic + 16, feet - 2]], INK, 4);
      dot(pen, mic, y, 17, '#fff');
      for (const d of [-7, 0, 7]) line([[mic - 14, y + d], [mic + 14, y + d]], INK, 1.5);
      ring(pen, mic, y, 17, INK, 2);
      label('microphone', mic + 28, y + 5 * px);

      const last = BURSTS.findLast((air) => u >= air);
      if (last !== undefined) { // the last burst stays, so that the replay ends in the still
        const way = clamp((u - last) / FLIGHT), end = on ? mic - 24 : screen - 8, from = mouth + 8, to = mix(from, mic - 24, way);
        c.globalAlpha = last === BURSTS.at(-1) ? 1 : clamp(1 - (u - last - 0.35) / 0.15);
        const puff = (d: number) => Array.from({ length: 40 }, (_, i) => mix(from, Math.min(to, end), i / 39)).map((x): [number, number] => {
          const k = (x - from) / (mic - 24 - from); // it gets wider and wavier on its way
          return [x, y + d * mix(4, 14, k) + 5 * k * Math.sin(k * 15)];
        });
        for (const d of [-1, 0, 1]) line(puff(d), on ? SUN : INK, on ? 3 : 2);
        label('air', (from + (on ? mic - 24 : screen)) / 2, y + 27 + 11 * px, { align: 'center' });
        c.globalAlpha = 1;
      }
      if (!on) {
        c.strokeStyle = INK;
        c.lineWidth = thickness(px, 2.5);
        c.setLineDash([3, 3]);
        c.beginPath();
        c.ellipse(screen, y, 4, 30, 0, 0, 7);
        c.stroke();
        c.setLineDash([]);
        label('pop filter', screen, y - 40, { align: 'center' });
      }

      const middle = small ? 234 : 284, tall = small ? 54 : 68, x = (s: number) => 20 + (s / SECONDS) * (W - 40), now = moving ? u : SECONDS;
      for (const [from, to, alpha] of [[0, now, 1], [now, SECONDS, 0.28]] as const) {
        c.globalAlpha = alpha;
        for (let s = from; s < to;) { // one piece of one color after the other
          const yellow = thump(s, on) !== undefined, piece: [number, number][] = [];
          for (; s < to && (thump(s, on) !== undefined) === yellow; s += 0.002) piece.push([x(s), middle - wave(s, on) * tall]);
          if (s < to) piece.push([x(s), middle - wave(s, on) * tall]); // no gap before the next piece
          line(piece, yellow ? SUN : INK, yellow ? 4 : 2);
        }
      }
      c.globalAlpha = 1;
      for (const { text, from, to, air = from } of WORDS) label(text, x(((on ? air : from) + to) / 2), H - 16, { align: 'center' });
      if (moving) line([[x(u), middle - tall], [x(u), middle + tall]], INK, 2);
    },
  });
};
