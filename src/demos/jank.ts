import { arrow } from './lib/arrow';
import { box, dot, ring } from './lib/shapes';
import { GREY, hop, INK, LIGHT_GREY, SUN, timeline } from './lib/shared';
import type { DemoMeta, DemoModule } from './lib/types';

const RATE = 24; // frames per second, as in a film
export const FRAMES = 18;
const FIRST_LOST = 6; // the first frame that comes too late
const HOLD = 0.3; // seconds of the last frame before the play is over

export const meta: DemoMeta = {
  alt: 'A ball rolls to the right, drawn once for each frame. The steps are even, then some balls are missing: the ball stops and a yellow arrow jumps over the gap. In the row of frames below, the lost ones are crossed out in yellow.',
  replay: 'Replay',
  toggle: 'Jank',
};

/** True for a frame that is not ready in time. */
const lost = (frame: number, value: number, on: boolean) => on && frame >= FIRST_LOST && frame < FIRST_LOST + value;

/** The frame that people see when it is time for this one: a lost frame leaves the one before it on the screen. */
export const seen = (frame: number, value: number, on: boolean) => (lost(frame, value, on) ? FIRST_LOST - 1 : frame);

export const jankText = (value: number, on: boolean) =>
  on
    ? `${value} frames (pictures) in a row come too late and are never shown. The ball stops, then jumps ahead.`
    : 'Without it, every frame (picture) comes on time, and the ball rolls evenly.';

export const create: DemoModule['create'] = (canvas, options) =>
  timeline(canvas, options, {
    slow: 1,
    length: () => FRAMES / RATE + HOLD,
    rest: () => FRAMES / RATE,
    say: jankText,
    draw(pen, u, value, on) {
      const { W, small, line, label, ground, px } = pen;
      const side = small ? 26 : 36, step = (W - side * 2) / (FRAMES - 1), r = small ? 8.5 : 12, y = small ? 164 : 200;
      const x = (frame: number) => side + frame * step;
      const time = Math.min(FRAMES - 1, Math.floor(u * RATE + 1e-9)), now = seen(time, value, on);
      const size = step * 0.68, top = y + r + 28 + 15 * px; // the row of frames

      ground(y + r);
      for (let frame = 0; frame < FRAMES; frame++) {
        const at = { x: x(frame) - size / 2, y: top, w: size, h: size }, late = lost(frame, value, on);
        if (frame <= time && !late) {
          dot(pen, x(frame), y, r, '#fff');
          ring(pen, x(frame), y, r, frame === now ? INK : GREY, frame === now ? 2.6 : 2);
        }
        if (frame > time) box(pen, at, '#fff', LIGHT_GREY, 1.6);
        else if (!late) box(pen, at, LIGHT_GREY, INK, 1.6);
        else {
          box(pen, at, '#fff', SUN, 2.6);
          line([[at.x, at.y], [at.x + size, at.y + size]], SUN, 1.6);
          line([[at.x + size, at.y], [at.x, at.y + size]], SUN, 1.6);
        }
      }
      label('frames', side - size / 2, top - 9);
      if (!on) return;

      const stop = x(FIRST_LOST - 1), next = FIRST_LOST + value, above = y - r - 8;
      if (time >= FIRST_LOST) label('stops', stop - 8, above - 4, { align: 'right' });
      if (time < next) return;
      const land = x(next), high = 46; // the arrow goes over the balls that are missing
      const jump = Array.from({ length: 21 }, (_, i): [number, number] => [stop + (land - stop) * (i / 20), above - high * hop(i / 20)]);
      arrow(pen, jump, SUN, { width: 4, from: jump[17] });
      label('jumps', (stop + land) / 2, above - high - 14, { align: 'center' });
      label(`${value} lost`, (x(FIRST_LOST) + x(next - 1)) / 2, top + size + 12 + 11 * px, { align: 'center' });
    },
  });
