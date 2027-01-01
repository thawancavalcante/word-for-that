import { pageValue } from '../lib/prompt';
import { soundPlayer, type SoundParts } from './lib/audio';
import { clamp, INK, SUN, timeline } from './lib/shared';
import { outline, rays } from './lib/shapes';
import { timeX } from './lib/sound';
import { textWidth } from './lib/text';
import { measure } from './lib/time';
import type { DemoMeta, DemoModule } from './lib/types';

const SECONDS = 6.5;
export const HIT = 5.4; // the box opens here for every value, so a longer riser starts earlier
const LOW = 200, OCTAVES = 2; // Hz at its start, and how far it climbs

export const meta: DemoMeta = {
  alt: 'The coyote looks at a box. Below, a yellow sound wave gets taller and its waves get closer together, until one big black burst. At that moment, the box above it opens.',
  replay: 'Play with sound',
};

/** How far the riser has climbed at second s, 0 to 1, or undefined when it does not play. */
const climbed = (s: number, length: number, on: boolean) =>
  (on && s >= HIT - length && s < HIT ? (s - HIT + length) / length : undefined);

export const riserLevel = (s: number, length: number, on: boolean) => {
  const k = climbed(s, length, on);
  return k === undefined ? 0 : 0.08 + 0.72 * k ** 1.5;
};
export const riserPitch = (s: number, length: number, on: boolean) => LOW * 2 ** (OCTAVES * (climbed(s, length, on) ?? 0));
const hitLevel = (s: number) => (s < HIT ? 0 : Math.exp(-5 * (s - HIT)));

export const riserSound = (length: number, on: boolean): SoundParts => ({
  noise: hitLevel,
  rumble: hitLevel,
  ...(on && { tone: (s: number) => 0.5 * riserLevel(s, length, on), pitch: (s: number) => riserPitch(s, length, on) }),
});

export function riserText(length: number, on: boolean) {
  if (!on) return 'Without it, the box opens out of silence. Nothing told you that something was coming.';
  const text = `For ${pageValue(length, { unit: 's' })}, one sound gets higher and louder, until the box opens with a hit.`;
  return length < 1 ? `${text} That is too short to build tension.` : `${text} You feel that something is coming.`;
}

export const create: DemoModule['create'] = (canvas, options) => {
  const sound = soundPlayer();
  return timeline(canvas, options, {
    slow: 1,
    length: () => SECONDS,
    rest: () => SECONDS,
    say: riserText,
    start: (length, on, byClick) => (byClick ? sound.play(riserSound(length, on), SECONDS) : 0),
    stop: sound.stop,
    draw(pen, u, length, on, moving) {
      const { c, W, px, small, line, label, ground, hero } = pen;
      const y = small ? 128 : 162, size = small ? 1 : 1.3, x = (s: number) => timeX(W, SECONDS, s), hit = x(HIT);
      ground(y);
      hero(small ? 130 : 200, y, 0, 0, true, INK, 0, small ? 1.2 : 1.6);
      const wide = 56 * size, tall = 38 * size, open = clamp((u - HIT) / 0.12), lid = -open * 1.9; // the lid turns around its right corner
      outline(pen, { x: hit - wide / 2, y: y - tall, w: wide, h: tall });
      line([[hit + wide / 2, y - tall], [hit + wide / 2 - Math.cos(lid) * wide, y - tall + Math.sin(lid) * wide * (lid ? 1 : 0)]], INK, 5);
      if (open === 1) rays(pen, hit - 4, y - tall, [-2.7, -2.25, -1.8, -1.35], 16 * size, 38 * size, INK, 2.5);

      const row = small ? 224 : 276, half = small ? 52 : 64;
      const piece = (from: number, to: number, level: (s: number) => number, color: string) => {
        const points: [number, number][] = [];
        let phase = 0;
        for (let px = x(from); px <= x(to); px += 0.5) { // a wave is drawn far longer than it is, but its length follows the pitch
          const s = from + ((px - x(from)) / (x(to) - x(from))) * (to - from);
          points.push([px, row - Math.sin(phase) * level(s) * half]);
          phase += (0.5 / 44) * 2 * Math.PI * (s >= HIT ? 4 : riserPitch(s, length, on) / LOW);
        }
        const cut = moving ? points.findIndex(([px]) => px > x(u)) : -1, now = cut < 0 ? points.length : cut;
        if (now > 1) line(points.slice(0, now), color, 2.5);
        c.globalAlpha = 0.28;
        if (points.length - now > 1) line(points.slice(now), color, 2.5);
        c.globalAlpha = 1;
      };
      const start = on ? HIT - length : HIT;
      piece(0, start, () => 0, INK);
      if (on) piece(start, HIT, (s) => riserLevel(s, length, on), SUN);
      piece(HIT, SECONDS, hitLevel, INK);
      if (moving) line([[x(u), row - half], [x(u), row + half + 6]], INK, 2);

      const low = row + half + 18, text = low + 13 + 11 * px;
      measure(pen, x(on ? start : 0), hit, low);
      const name = on ? `riser ${pageValue(length, { unit: 's' })}` : 'silence', from = x(on ? start : 0);
      label(name, Math.min((from + hit) / 2, hit - textWidth(pen, name, 15) / 2), text, { align: 'center' }); // a long name of a short riser ends at the hit
      label('hit', hit, row - half - 10);
    },
  });
};
