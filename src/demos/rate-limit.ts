import { appAndServer, appSays, appWaits, cross, drawAppAndServer, message } from './lib/programming';
import { box, dot } from './lib/shapes';
import { clamp, INK, mix, SUN, timeline, ZONE } from './lib/shared';
import type { DemoMeta, DemoModule } from './lib/types';

const FASTER = 20; // how many times faster than real life it plays
export const SENT = 32, ROOM = 24; // requests in this minute, and how many the server has room for
const ROW = 4; // requests side by side
const EVERY = 1.5, TRAVELS = 6, AFTER = 6; // seconds: between two requests, the way of one, how long the end is shown
const LONG = SENT * EVERY + TRAVELS + AFTER;

export const meta: DemoMeta = {
  alt: 'An app sends many requests to a server in one minute. The server lets them in up to a line, and refuses the rest.',
  replay: 'Replay',
};

/** What happens to the requests of one minute. */
export function minute(limit: number, on: boolean) {
  const inside = on ? Math.min(limit, SENT) : SENT;
  return { inside, refused: SENT - inside, over: Math.max(0, inside - ROOM) };
}

export function rateText(limit: number, on: boolean) {
  const fast = `Shown ${FASTER} times faster.`, { inside, refused, over } = minute(limit, on);
  if (!on) return `Without it, all ${SENT} requests get in, but the server has room for ${ROOM}. ${fast}`;
  if (!refused) return `A limit of ${limit} stops nothing here, and the server has room for only ${ROOM}. ${fast}`;
  if (over) return `The limit lets ${inside} requests in, but the server has room for only ${ROOM}. ${fast}`;
  return `${inside} of ${SENT} requests get in this minute. The server refuses the other ${refused}. ${fast}`;
}

export const create: DemoModule['create'] = (canvas, options) =>
  timeline(canvas, options, {
    slow: 1 / FASTER,
    length: () => LONG,
    rest: () => LONG,
    say: rateText,
    draw(pen, u, limit, on) {
      const { px, line, label } = pen, places = appAndServer(pen, 0.22), { app, server, request } = places;
      const { inside, refused } = minute(limit, on);
      const high = server.h / (ROOM / ROW), wide = (server.w - 26) / ROW, bottom = server.y + server.h; // the place of one request
      const level = bottom - (limit / ROW) * high, filled = Math.max(level, server.y); // the server does not grow with a high limit
      drawAppAndServer(pen, places, () => on && box(pen, { ...server, y: filled, h: bottom - filled }, ZONE, INK));
      if (on) line([[server.x - 8, level], [server.x + server.w, level]], SUN, 6); // thick enough to hide a light of the server
      const y = app.y + 14, edge = request.to - 14, gap = pen.small ? 23 : 28;
      message(pen, { ...request, to: edge, y }, clamp(u / TRAVELS), `${SENT} requests`);
      for (let i = 0; i < SENT; i++) {
        const part = clamp((u - i * EVERY) / TRAVELS), row = Math.floor(i / ROW), no = i - inside;
        if (part <= 0) continue;
        const [x, end] = no < 0
          ? [server.x + 8 + ((i % ROW) + 0.5) * wide, bottom - (row + 0.5) * high]
          : [edge - 6 - (Math.floor(no / ROW) + 0.5) * gap, y + 30 + (no % ROW) * gap];
        if (no >= 0 && part === 1) cross(pen, x, end, 6, 2.4);
        else dot(pen, part < 0.5 ? mix(request.from, edge, part * 2) : mix(edge, x, part * 2 - 1), part < 0.5 ? y : mix(y, end, part * 2 - 1), high * 0.27, INK);
      }
      const ended = u >= LONG - AFTER;
      if (ended && refused) label(`${refused} refused`, edge - 10, y + 30 + 3.5 * gap + 16 * px, { align: 'right' });
      if (ended && refused) appSays(pen, app, 'Wait a', 'minute');
      else appWaits(pen, app);
    },
  });
