import { pageValue } from '../lib/prompt';
import { appAndServer, appSays, appWaits, drawAppAndServer, message } from './lib/programming';
import { clamp, INK, LIGHT_GREY, SUN, timeline, ZONE, type Pen } from './lib/shared';
import type { DemoMeta, DemoModule } from './lib/types';

const FASTER = 4; // how many times faster than real life it plays
const ASKS = 1, TRAVELS = 0.8, AFTER = 2; // seconds: when the request leaves, how long its way takes, how long the end is shown
const TURN = 20; // seconds in one turn of the hand
export const FOREVER = 18; // seconds that the figure waits without a timeout

export const meta: DemoMeta = {
  alt: 'An app asks a server for photos and no answer comes. A stopwatch between them shows how long the app waits before it says so.',
  replay: 'Replay',
};

/** How long the app has waited at a moment of the figure, and whether it has stopped waiting. */
export function wait(u: number, limit: number, on: boolean) {
  const waited = clamp(u - ASKS, 0, on ? limit : FOREVER);
  return { waited, stopped: on && waited === limit };
}

export function timeoutText(limit: number, on: boolean) {
  const time = pageValue(limit, { unit: 's' }), fast = `Shown ${FASTER} times faster.`;
  if (!on) return `Without it, the app waits and waits: ${pageValue(FOREVER, { unit: 's' })} so far, and no message. ${fast}`;
  if (limit <= 2) return `The app stops waiting after ${time}. An answer that is only a bit slow comes too late. ${fast}`;
  if (limit >= 12) return `The app stops waiting only after ${time}. Until then, nobody knows what is wrong. ${fast}`;
  return `No answer after ${time}, so the app stops waiting and says so. ${fast}`;
}

/** A stopwatch: the time that has passed is filled, and a yellow line marks the limit. */
function stopwatch({ c, line, label, px }: Pen, x: number, y: number, r: number, waited: number, limit?: number) {
  const angle = (s: number) => (s / TURN) * 2 * Math.PI - Math.PI / 2;
  const at = (s: number, far: number): [number, number] => [x + Math.cos(angle(s)) * far, y + Math.sin(angle(s)) * far];
  c.beginPath();
  c.moveTo(x, y);
  c.arc(x, y, r, angle(0), angle(waited));
  c.fillStyle = limit ? ZONE : LIGHT_GREY;
  c.fill();
  c.beginPath();
  c.arc(x, y, r, 0, 2 * Math.PI);
  c.strokeStyle = INK;
  c.lineWidth = 2.4 * Math.max(1, px * 0.8);
  c.stroke();
  line([[x, y - r], [x, y - r - 9]], INK, 5);
  for (let s = 0; s < TURN; s += 5) line([at(s, r - 7), at(s, r)], INK);
  if (limit) line([[x, y], at(limit, r + 9)], SUN, 4);
  if (!limit || waited < limit) line([[x, y], at(waited, r - 12)], INK, 3);
  return label(`${Math.floor(waited)} s`, x, y + r + 25 * px, { size: 18, align: 'center' });
}

export const create: DemoModule['create'] = (canvas, options) => {
  const length = (limit: number, on: boolean) => ASKS + (on ? limit : FOREVER) + AFTER;
  return timeline(canvas, options, {
    slow: 1 / FASTER,
    length,
    rest: length,
    say: timeoutText,
    draw(pen, u, limit, on) {
      const places = appAndServer(pen), { app, request } = places;
      const { waited, stopped } = wait(u, limit, on), y = app.y + 10, r = pen.small ? 58 : 74;
      drawAppAndServer(pen, places);
      message(pen, { ...request, to: request.to - 5, y }, clamp((u - ASKS) / TRAVELS), 'photos?');
      stopwatch(pen, (request.from + request.to) / 2, y + 25 + r, r, waited, on ? limit : undefined);
      if (stopped) appSays(pen, app, 'No', 'answer');
      else appWaits(pen, app);
    },
  });
};
