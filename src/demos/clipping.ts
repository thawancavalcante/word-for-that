import { pageValue } from '../lib/prompt';
import { soundPlayer, type SoundParts } from './lib/audio';
import { clamp, INK, mix, SUN, timeline } from './lib/shared';
import type { DemoMeta, DemoModule } from './lib/types';

export const SECONDS = 3;
const WAVES = 9; // drawn waves: the real ones are far too short to see

export const meta: DemoMeta = {
  alt: 'A sound drawn as a wave between two lines, the limit above and below. The wave is too tall for them, so its tops are cut flat at the lines.',
  replay: 'Play with sound',
};

/** Level of the sound when it fits: quiet, then loud in the middle, then quiet. At 1 it just reaches the limit. */
export const swell = (s: number) => 0.35 + 0.65 * Math.sin(clamp(s / SECONDS) * Math.PI) ** 2;

/** Height of the wave at second s before anything is cut. The limit is at 1 and -1. */
export const wave = (s: number, over: number, on: boolean) => swell(s) * (on ? 10 ** (over / 20) : 1) * Math.sin((s / SECONDS) * WAVES * 2 * Math.PI);

/** Off, the sound is turned down by as much as it was over the limit. */
export const clippingSound = (over: number, on: boolean): SoundParts => ({ chord: swell, clip: on ? over : 0 });

export function clippingText(over: number, on: boolean) {
  const value = pageValue(over, { unit: 'dB' });
  if (!on) return `Turned down by ${value}, the whole sound fits inside the limit. Its tops stay round, and it sounds clean.`;
  const text = `The sound is ${value} over the limit, so the tops that do not fit are cut flat.`;
  return over <= 3 ? `${text} Only the loudest part sounds rough.` : `${text} Most of it sounds rough.`;
}

export const create: DemoModule['create'] = (canvas, options) => {
  const sound = soundPlayer();
  return timeline(canvas, options, {
    slow: 1,
    length: () => SECONDS,
    rest: () => SECONDS,
    say: clippingText,
    start: (over, on, byClick) => (byClick ? sound.play(clippingSound(over, on), SECONDS) : 0),
    stop: sound.stop,
    draw(pen, u, over, on, moving) {
      const { c, W, H, px, line, label } = pen;
      const y = H / 2, limit = H * 0.175, x0 = 20, x1 = W - 86, now = moving ? u : SECONDS;
      const x = (s: number) => x0 + (s / SECONDS) * (x1 - x0);
      for (const side of [-1, 1]) {
        line([[x0, y + side * limit], [x1 + 8, y + side * limit]], INK, 2, [2, 6]);
        label('limit', x1 + 18, y + side * limit + 5 * px);
      }
      for (const [from, to, alpha] of [[0, now, 1], [now, SECONDS, 0.28]] as const) {
        const points = Array.from({ length: 1500 }, (_, i) => mix(from, to, i / 1499)).map((s) => ({ x: x(s), tall: wave(s, over, on) }));
        c.globalAlpha = alpha;
        line(points.map(({ x, tall }) => [x, y - clamp(tall, -1, 1) * limit]), INK, 2.5);
        for (let i = 0; i < points.length; i++) { // each top that does not fit
          const side = Math.sign(points[i]!.tall), top: [number, number][] = [];
          while (points[i] && points[i]!.tall * side > 1.001) top.push([points[i]!.x, y - points[i++]!.tall * limit]);
          if (top.length < 2) continue;
          c.globalAlpha = alpha * 0.5;
          line(top, SUN, 2);
          c.globalAlpha = alpha;
          line([[top[0]![0], y - side * limit], [top.at(-1)![0], y - side * limit]], SUN, 4);
        }
      }
      c.globalAlpha = 1;
      if (moving) line([[x(u), y - limit - 14], [x(u), y + limit + 14]], INK, 2);
    },
  });
};
