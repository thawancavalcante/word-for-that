import { action, drawEventLines, eventLines, waitZone } from './lib/programming';
import { INK, SUN, timeline } from './lib/shared';
import { measure } from './lib/time';
import type { DemoMeta, DemoModule } from './lib/types';

/** When the page scrolls a bit, in ms: many small steps with no real pause. */
export const STEPS = [0, 70, 150, 215, 290, 360, 440, 510, 590, 655, 730, 810, 880, 950, 1030, 1100, 1180];
const SLOW = 1.6; // how many times slower than real life it plays

export const meta: DemoMeta = {
  alt: 'Two timelines. The first has many small scroll steps, one after another. The second shows when the page updates.',
  replay: 'Replay',
};

/** When the page updates, in ms: at the first step, then after each wait if something moved during it. */
export function updates(ms: number, on: boolean): number[] {
  if (!on) return STEPS;
  const times = [STEPS[0]!];
  for (;;) {
    const last = times[times.length - 1]!, next = STEPS.find((step) => step > last);
    if (next === undefined) return times;
    times.push(Math.max(next, last + ms));
  }
}

export function throttleText(ms: number, on: boolean) {
  const slow = `Shown ${SLOW} times slower.`;
  if (!on) return `Without it, every scroll step runs an update: ${STEPS.length} in total. ${slow}`;
  const n = updates(ms, true).length;
  if (n === STEPS.length) return `${ms} ms is too short: all ${n} scroll steps still run an update. ${slow}`;
  return `${n} updates for ${STEPS.length} scroll steps, at most one every ${ms} ms. ${slow}`;
}

export const create: DemoModule['create'] = (canvas, options) =>
  timeline(canvas, options, {
    slow: SLOW,
    length: () => 1.9,
    rest: () => 1.9,
    say: throttleText,
    draw(pen, u, ms, on) {
      const { px, line, label } = pen;
      const lines = eventLines(pen), { x, top, low } = lines;
      const now = u * 1000, times = updates(ms, on);
      const gap = 1.5 * Math.max(1, px); // white between two waits, so that they can be counted
      if (on) {
        times.slice(0, -1).forEach((from) => {
          const to = Math.min(now, from + ms);
          if (to > from) waitZone(pen, lines, from / 1000, to / 1000 - gap / (x(1) - x(0)));
        });
        if (now >= ms) {
          const y = low + 34 * Math.max(1, px * 0.8);
          measure(pen, x(0), x(ms / 1000), y, SUN, 2.5);
          label(`${ms} ms`, x(0), y + 24 * px);
        }
      }
      drawEventLines(pen, lines, 'scroll', 'updates');
      for (const step of STEPS) if (step <= now) line([[x(step / 1000), top - 11], [x(step / 1000), top + 11]], INK, 2.4);
      const closest = Math.min(...times.slice(1).map((time, i) => time - times[i]!));
      const room = 0.42 * (x(closest / 1000) - x(0)); // so that the dots never touch
      for (const time of times) if (time <= now) action(pen, lines, time / 1000, on, room);
    },
  });
