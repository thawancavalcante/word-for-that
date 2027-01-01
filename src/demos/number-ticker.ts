import { pageValue } from '../lib/prompt';
import { arrow } from './lib/arrow';
import { box } from './lib/shapes';
import { clamp, INK, mix, SUN, timeline } from './lib/shared';
import { textWidth } from './lib/text';
import { timeStrip } from './lib/time';
import type { DemoMeta, DemoModule } from './lib/types';

export const TARGET = 128;
const LONGEST = 5000; // ms in the whole strip of time
const HOLD = 400; // ms at the end before the play is over
const WHEELS = [2, 1, 0]; // hundreds, tens, ones

export const meta: DemoMeta = {
  alt: 'A counter with three wheels of digits shows 128. The digits above and below its window are pale, because nobody sees them, and a yellow arrow points up. A strip of time under it shows how long the number rolls from 0 to 128.',
  replay: 'Replay',
};

/** The number that the counter shows after some ms. It goes fast at first and slower at the end. */
export const counted = (ms: number, long: number, on: boolean) => (on ? TARGET * (1 - (1 - clamp(ms / long)) ** 2) : TARGET);

/** How far a wheel has turned, in digits. The wheel of the ones turns evenly. Each other wheel turns only while the one on its right goes from 9 to 0. */
export function turned(n: number, wheel: number) {
  const unit = 10 ** wheel;
  return Math.floor(n / unit) + Math.max(0, (n % unit) - (unit - 1));
}

/** The digit in a place of a wheel. A number has no zeros in front, so the first place of the tens and the hundreds is empty. */
export const digit = (place: number, wheel: number) => (place < 0 || (place === 0 && wheel > 0) ? '' : `${place % 10}`);

function tickerText(long: number, on: boolean) {
  if (!on) return `Without it, ${TARGET} is there at once. Nobody sees that it grew.`;
  const time = pageValue(long, { unit: 'ms' });
  return `The number rolls from 0 to ${TARGET} in ${time}, fast at first and slower at the end.${long >= 4000 ? ' That is a long wait for one number.' : ''}`;
}

export const create: DemoModule['create'] = (canvas, options) =>
  timeline(canvas, options, {
    slow: 1,
    length: (long, on) => ((on ? long : 0) + HOLD) / 1000,
    rest: (long) => long / 1000,
    say: tickerText,
    draw(pen, u, long, on) {
      const { c, W, H, small, line, label, px } = pen;
      const tall = small ? 74 : 98, wide = small ? 62 : 82, size = (tall * 0.74) / px;
      const at = { x: (W - wide * 3) / 2, y: tall + 10, w: wide * 3, h: tall }, n = counted(u * 1000, long, on);
      const wheels = () => {
        WHEELS.forEach((wheel, i) => {
          const turn = turned(n, wheel), now = Math.floor(turn);
          for (const place of on ? [now - 1, now, now + 1, now + 2] : [now])
            label(digit(place, wheel), at.x + (i + 0.5) * wide, at.y + tall * (0.5 + place - turn) + size * px * 0.35, { size, align: 'center' });
        });
      };
      const inside = (x: number, y: number, w: number, h: number, draw: () => void) => {
        c.save();
        c.beginPath();
        c.rect(x, y, w, h);
        c.clip();
        draw();
        c.restore();
      };
      c.globalAlpha = 0.22; // the rest of each wheel, which nobody sees
      inside(at.x, at.y - tall, at.w, tall * 3, wheels);
      c.globalAlpha = 1;
      box(pen, at, '#fff', INK, 5, 6);
      for (const i of [1, 2]) line([[at.x + i * wide, at.y], [at.x + i * wide, at.y + tall]], INK, 2);
      inside(at.x, at.y + 4, at.w, tall - 8, wheels);
      if (on) {
        const x = at.x + at.w + wide * 0.7;
        arrow(pen, [[x, at.y + tall * 1.2], [x, at.y - tall * 0.2]], SUN, { width: 5 });
        label('hidden', at.x - 14, at.y - tall / 2 + 5 * px, { align: 'right' });
        label('hidden', at.x - 14, at.y + tall * 1.5 + 5 * px, { align: 'right' });
      }

      const x0 = 40, x1 = W - 40, y = H - 26 - 15 * px, end = mix(x0, x1, long / LONGEST);
      timeStrip(pen, { x0, x1, y, from: x0, to: on ? end : x0, now: mix(x0, x1, Math.min(u * 1000, LONGEST) / LONGEST) });
      label(on ? `rolls for ${pageValue(long, { unit: 'ms' })}` : 'no roll', x0, y - 20);
      label(on ? '0' : `${TARGET}`, x0, y + 18 + 11 * px);
      const room = textWidth(pen, '0', 15) + 10 + textWidth(pen, `${TARGET}`, 15) / 2; // a short roll has no space for both numbers
      if (on) label(`${TARGET}`, Math.max(end, x0 + room), y + 18 + 11 * px, { align: 'center' });
    },
  });
