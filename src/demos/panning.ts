import { pageValue } from '../lib/prompt';
import { soundPlayer, type SoundParts } from './lib/audio';
import { INK, timeline, type Pen } from './lib/shared';
import { landing, soundBar } from './lib/sound';
import { markedPiece, marker } from './lib/time';
import type { DemoMeta, DemoModule } from './lib/types';

const SECONDS = 2.4;
export const STEPS = [0.3, 0.8, 1.3, 1.8]; // the coyote lands
const BAR = 0.05; // seconds from one bar to the next: every step starts with a bar, so all look the same
const HOP = 0.22; // seconds in the air before that

export const meta: DemoMeta = {
  alt: 'The coyote stands between two speakers, near the right one. The sound bars of its steps are low under the left speaker and tall under the right one.',
  replay: 'Play with sound',
};

/** Level of each speaker. `place` is 0 in the middle and 100 at the right side. Together they stay equally loud, like the panner that plays. */
export function speakers(place: number, on: boolean) {
  const turn = ((on ? place / 100 : 0) + 1) * (Math.PI / 4);
  return { left: Math.max(0, Math.cos(turn)), right: Math.sin(turn) };
}

/** Level of the steps before they are shared between the speakers. */
export const stepping = (s: number) => landing(s, STEPS);

/** Off, the sound is in the middle, not without a place: that would be louder than the picture. */
export const panSound = (place: number, on: boolean): SoundParts => ({ noise: stepping, pan: () => (on ? place / 100 : 0) });

export function panText(place: number, on: boolean) {
  if (!place) return 'At 0%, both speakers are equally loud, and the steps come from the middle, where the coyote is.';
  if (!on) return 'Without it, both speakers are equally loud: you see the coyote on the right, but hear its steps in the middle.';
  const text = `The steps are placed ${pageValue(place, { unit: '%' })} to the right`;
  if (place === 100) return `${text}: the left speaker is silent. Someone who hears only that side misses them.`;
  return `${text}: the right speaker is louder than the left one. You hear the coyote where you see it.`;
}

function speaker({ c, line }: Pen, x: number, y: number) {
  line([[x - 20, y], [x - 20, y - 74], [x + 20, y - 74], [x + 20, y], [x - 20, y]], INK);
  c.strokeStyle = INK;
  c.lineWidth = 2;
  for (const [dy, r] of [[56, 7], [25, 14]] as const) {
    c.beginPath();
    c.arc(x, y - dy, r, 0, 7);
    c.stroke();
  }
}

export const create: DemoModule['create'] = (canvas, options) => {
  const sound = soundPlayer();
  return timeline(canvas, options, {
    slow: 1,
    length: () => SECONDS,
    rest: () => SECONDS,
    say: panText,
    start: (place, on, byClick) => (byClick ? sound.play(panSound(place, on), SECONDS) : 0),
    stop: sound.stop,
    draw(pen, u, place, on, moving) {
      const { W, px, small, line, label, ground, hero } = pen;
      const y = small ? 104 : 134, middle = W / 2, reach = middle - 104, seen = middle + (place / 100) * reach, heard = on ? seen : middle;
      ground(y);
      speaker(pen, 34, y);
      speaker(pen, W - 34, y);
      const next = STEPS.find((at) => u < at && u > at - HOP);
      hero(seen, y - (next ? Math.sin(((next - u) / HOP) * Math.PI) * 16 : 0), 0, 0, true, INK, 0, 1.2);

      const strip = y + 26; // where the sound seems to come from
      line([[middle - reach, strip], [middle + reach, strip]], INK, 2);
      if (heard > middle) markedPiece(pen, middle, heard, strip);
      marker(pen, heard, strip);
      label('sound', heard, strip + 16 + 11 * px, { align: 'center' });

      const level = speakers(place, on), row = small ? 246 : 296, height = small ? 90 : 112, wide = middle - 34;
      for (const side of ['left', 'right'] as const) {
        const x0 = side === 'left' ? 20 : middle + 14, step = (wide * BAR) / SECONDS;
        for (let i = 0; i < SECONDS / BAR; i++) {
          const s = (i + 0.275) * BAR;
          soundBar(pen, x0 + i * step, row, step * 0.55, stepping(s) * level[side] * height, INK, !moving || s <= u);
        }
        if (moving) line([[x0 + (u / SECONDS) * wide, row - height / 2], [x0 + (u / SECONDS) * wide, row + height / 2]], INK, 2);
        label(`${side} speaker`, side === 'left' ? 20 : W - 20, row + height / 2 + 12 + 11 * px, { align: side });
      }
    },
  });
};
