import { pageValue } from '../lib/prompt';
import { arrow } from './lib/arrow';
import { glide, INK, SUN, thickness, timeline } from './lib/shared';
import { textWidth } from './lib/text';
import { measure } from './lib/time';
import type { DemoMeta, DemoModule } from './lib/types';

export const LAPS = 3, FIRST = 40; // laps in the picture, and the gap after the first one, in meters
const LAP = 1.1, RUN = 0.8, HOLD = 0.3; // seconds for a lap, the part in which the gap changes, and at the end

export const meta: DemoMeta = {
  alt: 'The same two runners after lap 1, 2 and 3. From lap 2, a yellow arrow pushes the one behind, and the gap between them gets smaller in each lap.',
  replay: 'Replay',
  toggle: 'Rubber banding',
};

/** Meters between the two after a lap. Both are equally fast, so only the help changes the gap. */
export const gap = (lap: number, value: number, on: boolean) => FIRST * (1 - (on ? value / 100 : 0)) ** (lap - 1);

export const meters = (distance: number) => `${Math.round(distance)} m`;

export function bandText(value: number, on: boolean) {
  const percent = pageValue(value, { unit: '%' });
  if (!on || !value) return `${on ? `At ${percent}` : 'Without it,'} the runner behind gets no help. Both are equally fast, so this one is still ${meters(FIRST)} behind after lap ${LAPS}.`;
  if (value === 100) return `The help closes ${percent} of the gap in one lap. The leader loses all of its ${meters(FIRST)}, so a lead is worth nothing.`;
  return `From lap 2, the help closes ${percent} of the gap in each lap. The runner behind was ${meters(FIRST)} back after lap 1, and only ${meters(gap(LAPS, value, on))} after lap ${LAPS}.`;
}

export const create: DemoModule['create'] = (canvas, options) => {
  const length = () => LAPS * LAP + HOLD;
  return timeline(canvas, options, {
    slow: 1,
    length,
    rest: length,
    say: bandText,
    draw(pen, u, value, on) {
      const { W, H, px, small, line, label, hero } = pen;
      const size = small ? 14 : 15, unit = size * px, k = small ? 1.1 : 1.5;
      const back = 26 * k, nose = 25 * k; // from the middle of a runner to his tail and to his nose
      const row = H / LAPS, left = 12, front = W - 16 - nose; // the leader is always at the same place, so the gaps can be compared
      const meter = (front - back - nose * 2 - back - left - 8) / FIRST;
      for (let lap = 1; lap <= LAPS; lap++) {
        const floor = row * lap - 8, s = u - (lap - 1) * LAP;
        line([[0, floor], [W, floor]], INK);
        if (s < 0) continue;
        const before = gap(Math.max(1, lap - 1), value, on), now = before + (gap(lap, value, on) - before) * glide(s, 0, RUN);
        const at = (distance: number) => front - back - distance * meter - nose, x = at(now), t = Math.min(s, RUN);
        const high = floor - 46 * k - 12;
        hero(front, floor, 100, 0, true, INK, t, k);
        hero(x, floor, 100, 0, true, INK, t, k);
        // The gap, from the nose of one to the tail of the other.
        const text = meters(now), from = x + nose, to = front - back;
        if (to - from > 6) measure(pen, from, to, high);
        label(text, Math.max(from, Math.min((from + to) / 2, W - textWidth(pen, text, size) / 2 - 4)), high - 12, { size, align: 'center' });
        label(`lap ${lap}`, left, high - 12, { size });
        // The help: how far it moved him in this lap.
        const start = at(before) - back, end = x - back - 6, long = end - start;
        if (long < 10) continue;
        const y = floor - 15 * k, head = Math.min(10, long * 0.5);
        arrow(pen, [[start, y], [end, y]], SUN, { width: 3.5, head });
        label('help', Math.max(left, end - 20 - textWidth(pen, 'help', size)), y - thickness(px, head) - unit * 0.25 - 4, { size });
      }
    },
  });
};
