import { pageValue } from '../lib/prompt';
import { box, markedBox } from './lib/shapes';
import { glide, INK, LIGHT_GREY, timeline } from './lib/shared';
import { readable } from './lib/text';
import type { DemoMeta, DemoModule } from './lib/types';

export const LIMIT = 10_000; // steps: the top of the chart
const NORMAL = [6000, 4500, 7500, 5000], USUAL = 6500, EXTREME = 20_000;
const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];
const FIRST = 0.3, EACH = 0.35, GROWS = 0.4, LAST = 0.8, AFTER = 0.8; // seconds: before the first bar, between bars, one bar, the last bar, how long the end is shown

export const meta: DemoMeta = {
  alt: 'A chart of the steps of five days. Four bars fit. The bar of Friday is twice as high as the chart and goes out through its top.',
  toggle: 'Edge case',
  replay: 'Replay',
};

const steps = (n: number) => `${pageValue(n, { unit: 'none' })} steps`;

/** The steps of each day. Only the last day can be extreme. */
export const week = (on: boolean) => [...NORMAL, on ? EXTREME : USUAL];

export const edgeText = (on: boolean) => (on
  ? `Friday has ${steps(EXTREME)}, but the chart was made for at most ${pageValue(LIMIT, { unit: 'none' })}. Nobody thought of a day like this.`
  : 'With only normal days, every bar fits. The chart looks right, and nobody sees that a very high bar would break it.');

export const create: DemoModule['create'] = (canvas, options) => {
  const comes = (i: number) => FIRST + i * EACH; // when the bar of a day starts to grow
  const length = () => comes(DAYS.length - 1) + LAST + AFTER;
  return timeline(canvas, options, {
    slow: 1,
    length,
    rest: length,
    say: (_, on) => edgeText(on),
    draw(pen, u, _, on) {
      const { W, H, px, small, label } = pen, side = small ? 14 : 40, size = readable(px, small ? 13 : 14);
      const bottom = H - 16 - size * px * 1.5, tall = H * 0.4, chart = { x: side, y: bottom - tall, w: W - 2 * side, h: tall };
      const wide = chart.w / DAYS.length, bar = wide * 0.56;

      box(pen, chart, '#fff', INK);
      label(`made for at most ${steps(LIMIT)}`, side, chart.y - 9 * px, { size });
      week(on).forEach((count, i) => {
        const extreme = count > LIMIT, high = (count / LIMIT) * tall * glide(u, comes(i), i === DAYS.length - 1 ? LAST : GROWS);
        const at = { x: side + (i + 0.5) * wide - bar / 2, y: bottom - high, w: bar, h: high };
        if (high) { if (extreme) markedBox(pen, at, 4); else box(pen, at, LIGHT_GREY, INK); }
        if (extreme && u >= comes(i) + LAST) label(steps(count), at.x - 8 * px, at.y + size * px * 0.8, { size, align: 'right' });
        label(DAYS[i]!, at.x + bar / 2, bottom + size * px * 1.35, { size, align: 'center' });
      });
    },
  });
};
