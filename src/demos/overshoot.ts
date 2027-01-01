import { pageValue } from '../lib/prompt';
import { arrow } from './lib/arrow';
import { box } from './lib/shapes';
import { clamp, glide, GREY, INK, SUN, timeline } from './lib/shared';
import { measure } from './lib/time';
import type { DemoMeta, DemoModule } from './lib/types';

const GO = 0.55; // seconds until the card is as far as it gets
const BACK = 0.45; // seconds to settle back
const HOLD = 0.2; // seconds the card rests before the play is over
const MOST = 0.4; // the biggest overshoot of the control, which must fit in the figure

export const meta: DemoMeta = {
  alt: 'A card slides to a dashed line that marks the end. It goes a little past the line, then comes back and rests at it.',
  replay: 'Replay',
};

/** The farthest point of the card. 0 is the start, 1 is the end. */
const farthest = (value: number, on: boolean) => (on ? 1 + value / 100 : 1);

/** Where the card is, u seconds after the start. */
export function place(u: number, value: number, on: boolean) {
  const far = farthest(value, on);
  return far * (1 - (1 - clamp(u / GO)) ** 2) - (far - 1) * glide(u, GO, BACK);
}

const overshootText = (value: number, on: boolean) =>
  on ? `The card goes past the end by ${pageValue(value, { unit: '%' })} of the way, then settles back.`
    : 'Without it, the card only slides to the end and stops there. It feels stiff.';

export const create: DemoModule['create'] = (canvas, options) =>
  timeline(canvas, options, {
    slow: 1,
    length: () => GO + BACK + HOLD,
    rest: () => GO + BACK,
    say: overshootText,
    draw(pen, u, value, on) {
      const { W, small, line, label, ground, px } = pen;
      const y = small ? 246 : 296, w = small ? 62 : 90, h = small ? 96 : 132, left = small ? 30 : 50;
      const start = left + w, end = start + (W - left - start) / (1 + MOST); // of the front edge of the card
      const at = (part: number) => start + part * (end - start);
      const front = at(place(u, value, on)), far = at(farthest(value, on));
      const past = on && u > 0 && front > end + 0.5, back = on && u >= GO;

      const card = (x: number, color: string, width: number, lower = 0) => {
        box(pen, { x: x - w, y: y - h + lower, w, h: h - lower * 2 }, '#fff', color, width, [8, 8, 0, 0]);
        for (const [i, long] of [1, 1, 0.6].entries()) line([[x - w + 14, y - h + 24 + i * 20], [x - w + 14 + (w - 28) * long, y - h + 24 + i * 20]], color, i ? 1.6 : 3);
      };
      card(start, GREY, 1.6);
      if (back) card(far, SUN, 3, 2); // a little less high, so that no yellow shows along the card in front
      card(front, past ? SUN : INK, past ? 3 : 2.4);
      ground(y);
      line([[end, small ? 44 : 50], [end, y]], INK, 2, [3, 7]);
      label('the end', end, small ? 32 : 36, { align: 'center' });

      // The way of the front edge: there, past the end and back.
      const there = y - h - 42, home = there + 20;
      if (!on) { if (u >= GO) arrow(pen, [[start, there], [end, there]], INK); else line([[start, there], [front, there]], INK); }
      else if (!back) {
        if (past) line([[end, there], [front, there]], SUN, 2.4);
        line([[start, there], [Math.min(front, end), there]], INK);
      } else {
        const turn: [number, number][] = [[end, there], [far, there], [far, home]];
        if (u >= GO + BACK) arrow(pen, [...turn, [end, home]], SUN, { width: 2.4 });
        else line([...turn, [front, home]], SUN, 2.4);
        line([[start, there], [end, there]], INK);
        measure(pen, end, far, y + 22, SUN, 2.4);
        label(`${pageValue(value, { unit: '%' })} past`, (end + far) / 2, y + 40 + 11 * px, { align: 'center' });
      }
    },
  });
