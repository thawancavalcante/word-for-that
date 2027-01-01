import { arrow } from './lib/arrow';
import { appAndServer, appWaits, drawAppAndServer, message } from './lib/programming';
import { box, markedBox, type Box } from './lib/shapes';
import { clamp, INK, SUN, timeline, type Pen } from './lib/shared';
import { fitted } from './lib/text';
import type { DemoMeta, DemoModule } from './lib/types';
import { mountain } from './lib/video';

const FAR = 1, CLOSE = 0.1; // seconds: one way to the server, one way to the copy
const AGAIN = 3, AFTER = 1; // when the app needs the photo again, how long the end is shown

export const meta: DemoMeta = {
  alt: 'An app needs the same photo twice. The first time it comes from the server, far away. The second time a copy close to the app gives it.',
  toggle: 'Cache',
  replay: 'Replay',
};

/** The two times that the app gets the photo: when it asks, and how many seconds one way takes. */
export const visits = (on: boolean) => [{ at: 0, way: FAR }, { at: AGAIN, way: on ? CLOSE : FAR }] as const;

/** Seconds from asking to having the photo. */
export const takes = ({ way }: { way: number }) => way * 2;

export function cacheText(on: boolean) {
  const [first, second] = visits(on).map(takes);
  return on
    ? `The first time takes ${first} s and leaves a copy close to the app. The second time takes only ${second} s.`
    : `Without it, the same photo comes all the way from the server again: ${first} s, and then ${second} s more.`;
}

function photo(pen: Pen, x: number, y: number, w: number) {
  const at: Box = { x: x - w / 2, y: y - w * 0.36, w, h: w * 0.72 };
  box(pen, at, '#fff', INK);
  mountain(pen, at);
}

export const create: DemoModule['create'] = (canvas, options) => {
  const length = (_: number, on: boolean) => { const last = visits(on)[1]; return last.at + takes(last) + AFTER; };
  return timeline(canvas, options, {
    slow: 1,
    length,
    rest: length,
    say: (_, on) => cacheText(on),
    draw(pen, u, _, on) {
      const { small, px } = pen, places = appAndServer(pen, 0.07, 0.72), { app, server, request, answer } = places;
      const near: Box = { x: request.from + (small ? 50 : 76), y: app.y + app.h * 0.64, w: small ? 64 : 90, h: app.h * 0.36 };
      const down = (near.x + near.w + server.x) / 2; // where the copy leaves the way of the first answer
      drawAppAndServer(pen, places);
      photo(pen, server.x + server.w / 2 - 8, server.y + server.h / 6, small ? 62 : 78);
      if (on) {
        markedBox(pen, near);
        pen.label('cache', near.x + near.w / 2, app.y + app.h + 24 * px, { align: 'center' });
      }
      const [first, second] = visits(on), saved = first.at + takes(first);
      for (const [i, visit] of [first, second].entries()) {
        if (u <= visit.at) continue;
        const short = on && i === 1, y = app.y + app.h * (short ? 0.71 : i ? 0.73 : 0.21), back = y + app.h * (short ? 0.21 : 0.13);
        const to = short ? near.x : request.to, color = short ? SUN : INK, done = u >= visit.at + takes(visit);
        message(pen, { from: request.from + 3, to: to - 5, y }, clamp((u - visit.at) / visit.way), '', color);
        message(pen, { from: to - 3, to: answer.to + 5, y: back }, clamp((u - visit.at - visit.way) / visit.way), '', color);
        const text = `${i ? '2nd' : '1st'} time: `, size = fitted(pen, `${text}0.2 s`, 15, down - request.from - 24);
        pen.label(text + (done ? `${takes(visit)} s` : ''), request.from + 10, y - (short ? app.h * 0.07 : 0) - 11 * Math.max(1, px * 0.8), { size });
      }
      if (on && u > saved) {
        const y = app.y + app.h * 0.34, end = near.y + near.h / 2;
        arrow(pen, [[down, y], [down, end], [near.x + near.w + 6, end]], SUN, { width: 3, head: 12, dash: [2, 8] });
        photo(pen, near.x + near.w / 2, end, near.w - 18);
      }
      const has = u >= saved && u < second.at || u >= second.at + takes(second);
      if (has) photo(pen, app.x + app.w / 2, app.y + 12 + app.h / 2, app.w - 34);
      else appWaits(pen, app);
    },
  });
};
