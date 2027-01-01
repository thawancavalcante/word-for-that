import { clamp, GREY, INK, SUN, timeline } from './lib/shared';
import { dot, ring } from './lib/shapes';
import type { DemoMeta, DemoModule } from './lib/types';

export const MOVE = 0.5; // seconds from the first pose to the second
const BEFORE = 0.3; // seconds of the first pose alone
const HOLD = 0.4; // seconds of the second pose before the play is over
const FILM_ON_TWOS = 12; // drawings per second that still look like movement: half of the 24 of a film

export const meta: DemoMeta = {
  alt: 'The arm of a gate goes up. It is drawn in black in two poses, down and up. The yellow arms between them, like a fan, are the frames made for you.',
  replay: 'Replay',
};

/** Frames that are made between the two poses. */
export const made = (value: number, on: boolean) => (on ? value : 0);

/** The frame on the screen, u seconds after the move starts. 0 is the first pose, `made` + 1 is the second. */
export const frameAt = (u: number, value: number, on: boolean) => {
  const steps = made(value, on) + 1;
  return u < 0 ? 0 : clamp(Math.floor((u / MOVE) * steps + 1e-9), 0, steps);
};

/** True when there are enough drawings per second. */
const smooth = (value: number) => (value + 1) / MOVE >= FILM_ON_TWOS;

export function tweenText(value: number, on: boolean) {
  if (!on) return 'Without it, there is nothing between the two poses. The arm of the gate is down, and then suddenly up.';
  const count = `${value} ${value === 1 ? 'frame is' : 'frames are'} made between the two poses.`;
  return `${count} ${smooth(value) ? 'The arm of the gate goes up smoothly.' : 'That is not enough: the arm still jumps.'}`;
}

export const create: DemoModule['create'] = (canvas, options) =>
  timeline(canvas, options, {
    slow: 1,
    length: () => BEFORE + MOVE + HOLD,
    rest: () => BEFORE + MOVE,
    say: tweenText,
    draw(pen, u, value, on) {
      const { H, small, line, label, ground, px } = pen;
      const x = small ? 118 : 150, y = H - 78, long = small ? 222 : 272, r = small ? 8 : 10;
      const last = made(value, on) + 1, now = frameAt(u - BEFORE, value, on);
      const tip = (part: number, far = long): [number, number] => [x + Math.cos((part * Math.PI) / 2) * far, y - Math.sin((part * Math.PI) / 2) * far];
      const arm = (frame: number, color: string, width: number) => {
        const part = frame / last;
        line([[x, y], tip(part, long - r)], color, width);
        dot(pen, ...tip(part), r, '#fff');
        ring(pen, ...tip(part), r, color, color === SUN ? width * 1.4 : width);
      };

      if (now < last) arm(last, GREY, 2);
      for (let frame = 1; frame < last && frame <= now; frame++) arm(frame, SUN, frame === now ? 5 : 2);
      arm(0, INK, 4);
      if (now === last) arm(last, INK, 4);

      ground(H - 24);
      line([[x, H - 24], [x, y]], INK, 12);
      dot(pen, x, y, 11, INK);
      label('pose 1', x + long + r, y + 14 + 13 * px, { align: 'right' });
      label('pose 2', x - r - 14, y - long + 5 * px, { align: 'right' });
      if (on) {
        const [tx, ty] = tip(0.5, long + r + 16);
        label(`${value} ${value === 1 ? 'frame' : 'frames'}`, tx, ty - 18 * px);
        label('made for you', tx, ty);
      }
    },
  });
