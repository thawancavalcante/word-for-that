import { appAndServer, appSays, drawAppAndServer, message } from './lib/programming';
import { clamp, SUN, timeline } from './lib/shared';
import type { DemoMeta, DemoModule } from './lib/types';

/** The second when the order is paid, at the other service. With the webhook nothing happens before, so it comes sooner. */
export const paid = (on: boolean) => (on ? 0.8 : 2.7);
const SENDS = 0.8; // seconds: the way of the message of the webhook
const FIRST = 0.2, EVERY = 1, TRIP = 0.4, AFTER = 0.6; // the first question, the time between two, one way, how long the end is shown

export const meta: DemoMeta = {
  alt: 'An app and another service. When an order is paid, the other service sends one message to the app. Without that, the app has to ask again and again.',
  toggle: 'Webhook',
  replay: 'Replay',
};

/** Every question of an app without a webhook, with its answer. It stops asking when the answer is yes. */
export function questions() {
  const list: { leaves: number; arrives: number; back: number; yes: boolean }[] = [];
  do {
    const leaves = FIRST + list.length * EVERY, arrives = leaves + TRIP;
    list.push({ leaves, arrives, back: arrives + TRIP, yes: arrives >= paid(false) });
  } while (!list.at(-1)!.yes);
  return list;
}

/** When the app knows that the order is paid. */
export const knows = (on: boolean) => (on ? paid(true) + SENDS : questions().at(-1)!.back);

export function webhookText(on: boolean) {
  const all = questions();
  return on
    ? 'The order is paid, and the other service tells the app at once. Shown slower than real life.'
    // The messages are slower than in real life, but the waits between them are much shorter.
    : `Without it, the app asks the other service ${all.length} times and hears “no” ${all.filter(({ yes }) => !yes).length} times. Not shown at real speed.`;
}

export const create: DemoModule['create'] = (canvas, options) => {
  const length = (_: number, on: boolean) => knows(on) + AFTER;
  return timeline(canvas, options, {
    slow: 1,
    length,
    rest: length,
    say: (_, on) => webhookText(on),
    draw(pen, u, _, on) {
      const { px, label } = pen, places = appAndServer(pen, 0.1, 0.64), { app, server, request, answer } = places;
      drawAppAndServer(pen, places, undefined, 'other service');
      appSays(pen, app, 'order', u >= knows(on) ? 'paid' : '?');
      label(u >= paid(on) ? 'paid' : 'not paid', server.x + server.w / 2 - 8, server.y + server.h / 2 + 5 * px, { size: pen.small ? 13 : 15, align: 'center' });
      const left = request.from, right = request.to;
      if (on) return message(pen, { from: right - 6, to: left + 8, y: app.y + app.h / 2 }, clamp((u - paid(true)) / SENDS), 'order paid', SUN);
      const all = questions(), row = app.h / all.length;
      all.forEach(({ leaves, arrives, yes }, i) => {
        const back = app.y + (i + 1) * row - 9, out = back - 13;
        message(pen, { ...request, to: right - 5, y: out }, clamp((u - leaves) / TRIP));
        message(pen, { ...answer, to: left + 5, y: back }, clamp((u - arrives) / TRIP));
        if (u > leaves) label('paid?', left + 14, out - 7, { size: 13 });
        if (u > arrives) label(yes ? 'yes' : 'no', right - 28, out - 7, { size: 13, align: 'right' });
      });
    },
  });
};
