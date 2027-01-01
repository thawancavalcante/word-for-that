import { pageValue } from '../lib/prompt';
import { soundPlayer, type SoundParts } from './lib/audio';
import { clamp, INK, mix, SUN, timeline, ZONE } from './lib/shared';
import { box, rays } from './lib/shapes';
import type { DemoMeta, DemoModule } from './lib/types';

const FIRST = 0.4, EVERY = 0.42;
/** How far each step is from the original pitch, as a part of the value. Picked once and kept, so that every replay is the same; no pattern. */
export const PICKS = [0.45, -0.7, 1, 0.2, -1, 0.65, -0.3, 0.85];
export const STEPS = PICKS.map((_, i) => FIRST + i * EVERY); // the moment of each step
const SECONDS = STEPS.at(-1)! + 0.5;
const HZ = 260; // the original pitch
const TOP = 30; // %: the biggest value, as tall as the drawing has room for

export const meta: DemoMeta = {
  alt: 'The coyote walks, and each of its eight steps makes a short sound wave above it. The waves lie at different heights around a dashed line, some higher and some lower, inside a pale yellow band.',
  replay: 'Play with sound',
};

/** The pitch of step i: 1 is the original. */
export const pitchOf = (i: number, value: number, on: boolean) => 1 + (on ? (PICKS[i]! * value) / 100 : 0);

const lastStep = (s: number) => STEPS.findLastIndex((at) => s >= at);

export const stepsSound = (value: number, on: boolean): SoundParts => ({
  tone: (s) => { const i = lastStep(s); return i < 0 ? 0 : Math.min(1, (s - STEPS[i]!) / 0.003) * Math.exp(-22 * (s - STEPS[i]!)); },
  pitch: (s) => HZ * pitchOf(Math.max(0, lastStep(s)), value, on),
});

export function pitchText(value: number, on: boolean) {
  if (!on || !value) return `${on ? 'At 0%' : 'Without it'}, all 8 steps have exactly the same pitch. They sound like one step, copied.`;
  const text = `The pitch of each step is picked by chance, at most ${pageValue(value, { unit: '%' })} higher or lower.`;
  return value < 25 ? `${text} It still sounds like the same feet.` : `${text} That is too much: it sounds like different feet.`;
}

export const create: DemoModule['create'] = (canvas, options) => {
  const sound = soundPlayer();
  return timeline(canvas, options, {
    slow: 1,
    length: () => SECONDS,
    rest: () => SECONDS,
    say: pitchText,
    start: (value, on, byClick) => (byClick ? sound.play(stepsSound(value, on), SECONDS) : 0),
    stop: sound.stop,
    draw(pen, u, value, on, moving) {
      const { c, W, px, small, line, label, ground, hero } = pen;
      const middle = small ? 124 : 152, reach = small ? 62 : 84, y = small ? 320 : 376, text = 11 * px;
      const x0 = 20, x1 = W - 34 - 46 * px, x = (s: number) => mix(x0 + 24, x1 - 24, (s - STEPS[0]!) / (STEPS.at(-1)! - STEPS[0]!));
      const far = (on ? value : 0) / TOP * reach, limit = pageValue(value, { unit: '%' });
      label('higher pitch', x0, middle - reach - 23);
      label('lower pitch', x0, middle + reach + 22 + text);
      if (far) {
        box(pen, { x: x0, y: middle - far, w: x1 - x0, h: 2 * far }, ZONE);
        label(`+${limit}`, x1 + 10, middle - Math.max(far, text * 0.6 + 3) + text / 2);
        label(`−${limit}`, x1 + 10, middle + Math.max(far, text * 0.6 + 3) + text / 2);
      }
      line([[x0, middle], [x1, middle]], INK, 2, [7, 7]); // the original pitch

      STEPS.forEach((at, i) => {
        const pitch = pitchOf(i, value, on), sy = middle - ((pitch - 1) * 100 / TOP) * reach;
        c.globalAlpha = !moving || u >= at ? 1 : 0.28;
        if (sy !== middle) line([[x(at), middle], [x(at), sy]], SUN, 4);
        const wave: [number, number][] = Array.from({ length: 41 }, (_, k) => [x(at) - 14 + k * 0.7, sy - 9 * Math.sin((k / 40) * Math.PI) * Math.sin((k / 40 - 0.5) * 6 * Math.PI * pitch)]);
        line(wave, INK, 2);
        c.globalAlpha = 1;
      });

      ground(y);
      const way = clamp((u - STEPS[0]! + EVERY) / (STEPS.at(-1)! - STEPS[0]! + EVERY)), walks = moving && u > STEPS[0]! - EVERY && way < 1;
      const now = lastStep(u), hx = x(mix(STEPS[0]! - EVERY / 2, STEPS.at(-1)!, way));
      hero(hx, y, walks ? 100 : 0, 0, true, INK, (((u - STEPS[0]!) / EVERY) * Math.PI + Math.PI / 2) / 26, small ? 1.1 : 1.3);
      if (moving && now >= 0 && u - STEPS[now]! < 0.14) rays(pen, hx, y - 3, [-0.3, 0.3 - Math.PI], 18, 28, INK, 2.5); // the foot lands
    },
  });
};
