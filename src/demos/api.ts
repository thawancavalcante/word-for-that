import { appAndServer, cross, drawAppAndServer, message } from './lib/programming';
import { markedBox } from './lib/shapes';
import { clamp, timeline } from './lib/shared';
import type { DemoMeta, DemoModule } from './lib/types';

export const LONG = 2.8; // seconds of the figure
const ASKS = 0.3, TRAVELS = 0.8, ANSWERS = 1.5; // when the request leaves, how long each way takes, when the answer leaves
const HEAT = '28°';

export const meta: DemoMeta = {
  alt: 'An app and a server. A request goes from the app through a door called API into the server, and the answer comes back through it.',
  toggle: 'API',
  replay: 'Replay',
};

/** How far the request and the answer are, from 0 to 1, and whether the app can show the answer. */
export function talk(u: number, on: boolean) {
  const asked = clamp((u - ASKS) / TRAVELS), answered = on ? clamp((u - ANSWERS) / TRAVELS) : 0;
  return { asked, answered, shows: answered === 1 };
}

export const apiText = (on: boolean) =>
  `${on
    ? `The app asks in the agreed way, so the server answers: ${HEAT}.`
    : 'With no agreed way to ask, the app guesses. No answer comes.'} Shown slower than real life.`;

export const create: DemoModule['create'] = (canvas, options) =>
  timeline(canvas, options, {
    slow: 1,
    length: () => LONG,
    rest: () => LONG,
    say: (_, on) => apiText(on),
    draw(pen, u, _, on) {
      const { px, label } = pen;
      const places = appAndServer(pen), { app, server, request, answer } = places;
      const { asked, answered, shows } = talk(u, on);
      drawAppAndServer(pen, places);
      const middle = app.x + app.w / 2;
      label('Rio', middle, app.y + app.h * 0.42, { align: 'center' });
      label(shows ? HEAT : '?', middle, app.y + app.h * 0.76, { size: 26, align: 'center' });

      const door = { x: server.x - 26, y: request.y - 22, w: 38 * px, h: answer.y - request.y + 44 };
      const inside = on ? door.x + door.w : server.x; // where the free part of the server starts
      label(HEAT, (inside + server.x + server.w - 20) / 2, server.y + server.h / 2 + 5 * px, { align: 'center' });
      if (on) {
        markedBox(pen, door);
        label('API', door.x + door.w / 2, door.y + door.h / 2 + 5 * px, { align: 'center' });
        message(pen, { ...request, to: door.x - 5 }, asked, 'weather, Rio');
        message(pen, { ...answer, from: door.x - 5, to: answer.to + 5 }, answered, HEAT);
        return;
      }
      const r = 9 * Math.max(1, px * 0.8), stop = server.x - r - 8;
      message(pen, { ...request, to: stop - r - 9 }, asked, 'hot in Rio?');
      if (asked === 1) cross(pen, stop, request.y, r);
    },
  });
