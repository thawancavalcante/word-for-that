import { appAndServer, appSays, appWaits, cross, drawAppAndServer, message } from './lib/programming';
import { box, markedBox } from './lib/shapes';
import { clamp, GREY, INK, LIGHT_GREY, timeline } from './lib/shared';
import type { DemoMeta, DemoModule } from './lib/types';

const FASTER = 2; // how many times faster than real life it plays
const TRAVELS = 0.5, AFTER = 1; // seconds: the way of one try, and how long the end is shown
export const BACK = 5; // seconds until the server works again

export const meta: DemoMeta = {
  alt: 'Time runs down between an app and a server. The app tries, fails and tries again, and each wait is longer than the one before.',
  toggle: 'Retry',
  replay: 'Replay',
};

/** When each try leaves, in seconds: the first at once, then after waits of 1, 2, 4... that double. It stops at the first try that works. */
export function tries(allowed: number, on: boolean) {
  const all = Array.from({ length: on ? allowed : 1 }, (_, i) => 2 ** i - 1);
  const made = all.filter((_, i) => i === 0 || all[i - 1]! < BACK);
  return { made, spare: all.length - made.length, works: made[made.length - 1]! >= BACK };
}

export function retryText(allowed: number, on: boolean) {
  const fast = `Shown ${FASTER} times faster.`, { made, spare, works } = tries(allowed, on);
  if (!on) return `Without it, one error ends it, and the server is back ${BACK} s later. ${fast}`;
  if (!works) return `${allowed} tries are not enough here: the server is down for longer. ${fast}`;
  if (spare) return `Try ${made.length} of ${allowed} works, so the app does not need the last one. ${fast}`;
  return `Each wait is longer than the last. Try ${made.length} of ${allowed} works. ${fast}`;
}

export const create: DemoModule['create'] = (canvas, options) => {
  const length = (allowed: number, on: boolean) => tries(allowed, on).made.at(-1)! + TRAVELS + AFTER;
  return timeline(canvas, options, {
    slow: 1 / FASTER,
    length,
    rest: length,
    say: retryText,
    draw(pen, u, allowed, on) {
      const { px, small, label } = pen, places = appAndServer(pen, 0.06, 0.72), { app, server, request } = places;
      const { made, spare, works } = tries(allowed, on), { from, to } = request;
      const top = app.y + 16, down = (server.h * 2) / 3; // the server works again where its last shelf starts
      const second = (down - 16) / BACK, y = (s: number) => top + s * second;
      const middle = server.x + server.w / 2 - 6, last = server.y + (server.h * 5) / 6;
      drawAppAndServer(pen, places, () => box(pen, { ...server, h: down }, LIGHT_GREY, INK, 2 * Math.max(1, px * 0.8)));
      label('down', middle, server.y + server.h / 6 + 5 * px, { align: 'center' });
      label('works', middle, last - 4 * px, { align: 'center' });
      label('again', middle, last + 14 * px, { align: 'center' });
      made.forEach((at, i) => {
        const part = clamp((u - at) / TRAVELS), fails = at < BACK, r = 7 * Math.max(1, px * 0.75), stop = to - r - 8;
        const before = made[i - 1];
        if (before !== undefined && u > before + TRAVELS) {
          const end = Math.min(u, at), room = { x: from + 10, y: y(before) + 3.5, w: small ? 70 : 84, h: (end - before) * second - 7 };
          if (room.h > 0) markedBox(pen, room, 2.5);
          if (end === at) label(`${at - before} s`, room.x + room.w / 2, room.y + room.h / 2 + 4.5 * px, { size: small ? 12 : 14, align: 'center' });
        }
        message(pen, { from, to: fails ? stop - r - 6 : to - 4, y: y(at) }, part);
        if (fails && part === 1) cross(pen, stop, y(at), r);
      });
      const ended = u >= made.at(-1)! + TRAVELS;
      if (ended && spare) pen.line([[from + 8, y(7) + 13], [to - 8, y(7) + 13]], GREY, 2, [3, 7]);
      if (ended) appSays(pen, app, works ? 'Saved' : 'Failed');
      else appWaits(pen, app);
    },
  });
};
