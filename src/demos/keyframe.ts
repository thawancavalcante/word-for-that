import { clamp, GREY, INK, mix, SUN, timeline } from './lib/shared';
import { markedBox } from './lib/shapes';
import { fitted, textWidth } from './lib/text';
import { marker } from './lib/time';
import type { DemoMeta, DemoModule } from './lib/types';

const WHOLE = 1.2; // seconds of the whole move
const HOLD = 0.2; // seconds he stands at the end before the play is over
const FILLED = 2; // poses shown between two set ones

/** The poses that a person sets: the part of the time, and how high he is (1 = the top). */
export const KEYS = [{ at: 0, height: 0 }, { at: 0.5, height: 1 }, { at: 1, height: 0 }];

export const meta: DemoMeta = {
  alt: 'The coyote jumps. Three of its poses are in yellow boxes: at the start, at the top and at the end. Each has a yellow mark on the strip of time. The pale poses between them are filled in by the computer.',
  replay: 'Replay',
  toggle: 'Keyframe',
};

/** How high he is when a part t of the time has passed. Only the set poses decide it: he slows down to the top and falls faster and faster from it. */
export function height(t: number) {
  const next = Math.max(1, KEYS.findIndex(({ at }) => at >= t)), a = KEYS[next - 1]!, b = KEYS[next]!;
  const k = (t - a.at) / (b.at - a.at);
  return mix(a.height, b.height, b.height > a.height ? 1 - (1 - k) ** 2 : k ** 2);
}

/** The moments of all the poses in the picture, and which of them a person set. */
export const POSES = Array.from({ length: (KEYS.length - 1) * (FILLED + 1) + 1 }, (_, i) => ({
  t: i / ((KEYS.length - 1) * (FILLED + 1)), set: i % (FILLED + 1) === 0,
}));

const keyframeText = (on: boolean) =>
  on ? `You set only the ${KEYS.length} poses in the yellow boxes. The computer fills in the pale ones.`
    : 'Without it, no other pose is set. The coyote stands in the same place the whole time.';

export const create: DemoModule['create'] = (canvas, options) =>
  timeline(canvas, options, {
    slow: 1,
    length: () => WHOLE + HOLD,
    rest: () => WHOLE,
    say: (_, on) => keyframeText(on),
    draw(pen, u, _, on) {
      const { c, W, H, small, line, label, ground, hero } = pen;
      const y = H - 88, low = H - 24, size = small ? 1.02 : 1.35, x0 = small ? 46 : 66, up = small ? 165 : 190;
      const t = clamp(u / WHOLE), at = (part: number) => mix(x0, W - x0, part);
      const coyote = (part: number, color: string) => {
        const air = on && part > 0 && part < 1;
        hero(at(on ? part : 0), y - (on ? height(part) * up : 0), 0, part < 0.5 ? -1 : 0, !air, color, 0, size);
      };

      if (on) {
        for (const pose of POSES) if (pose.set) {
          const w = 60 * size, h = 56 * size, foot = y - height(pose.t) * up;
          markedBox(pen, { x: at(pose.t) - w / 2, y: foot - h + 3 * size, w, h });
        }
        for (const pose of POSES) if (!pose.set && pose.t <= t) coyote(pose.t, GREY);
        for (const pose of POSES) if (pose.set) coyote(pose.t, INK);
      }
      coyote(t, INK);
      ground(y);

      // The strip of time, with a mark under each set pose.
      line([[x0, low], [W - x0, low]], INK, 2);
      if (pen.moving) marker(pen, at(t), low);
      if (on) for (const pose of POSES) if (pose.set) {
        const r = 14; // hides the mark of the moment under it
        c.fillStyle = SUN;
        c.beginPath();
        for (const [dx, dy] of [[0, -r], [r, 0], [0, r], [-r, 0]] as const) c.lineTo(at(pose.t) + dx, low + dy);
        c.fill();
      }
      // The labels stay below the ground, where he never passes.
      const words = low - 21, text = fitted(pen, 'filled in', 15, at(0.5) - at(0) - textWidth(pen, 'you set', 15) - 10); // the room between two of the others
      if (on) for (const part of [0, 0.25, 0.5, 0.75, 1]) label(part % 0.5 ? 'filled in' : 'you set', at(part), words, { size: text, align: 'center' });
      else label('time: nothing is set', W / 2, words, { align: 'center' });
    },
  });
