import { clickMark, pointer, pointerAt, pressPoint } from './lib/pointer';
import { box, markedBox, outline, type Box } from './lib/shapes';
import { clamp, INK, SUN, timeline } from './lib/shared';
import { readable, textWidth } from './lib/text';
import type { DemoMeta, DemoModule } from './lib/types';
import { appWindow, button, buttonSize } from './lib/ui';

const PHONE = '555-0123', EMAIL = 'coyotemail.com';
export const FIXED = 0.9; // seconds until the phone number is complete
export const ENTER = 1.6; // seconds until the email field is clicked
export const TYPED = 2.6; // seconds until the email is written
export const LEAVE = 3.3; // seconds until the next field is clicked
export const SEND = 1; // without it: seconds until Send is clicked
const END = 3.8;

export const meta: DemoMeta = {
  alt: 'A form with Phone, Email and City. The message under Phone goes away when the number is complete. An email without the @ is typed, and when the person clicks the next field, a message under it says “The @ is missing”.',
  replay: 'Replay',
  toggle: 'Inline validation',
};

const typed = (text: string, from: number, k: number) => text.slice(0, from + Math.round((text.length - from) * clamp(k)));

/** What is in the fields at second u, which messages show, and which field has the cursor. */
export function form(u: number, on: boolean) {
  if (!on) return { phone: PHONE.slice(0, 6), email: EMAIL, city: 'Lima', messages: ['', ''], cursor: -1, summary: u >= SEND + 0.2 };
  return {
    phone: typed(PHONE, 6, (u - 0.4) / (FIXED - 0.4)),
    email: typed(EMAIL, 0, (u - ENTER - 0.1) / (TYPED - ENTER - 0.1)),
    city: '',
    messages: [u < FIXED ? '2 numbers are missing' : '', u >= LEAVE ? 'The @ is missing' : ''],
    cursor: u < ENTER ? 0 : u < LEAVE ? 1 : 2,
    summary: false,
  };
}

/** The three fields. With the messages, each of the first two has room for one under it. Without them, that room is at the top, for the one message of the form. */
export function fields(page: Box, x: number, w: number, unit: number, on: boolean): Box[] {
  const h = unit * 1.75, spare = page.h - h * 3 - unit * 3.2, message = unit * 1.6 + Math.max(20, spare * 0.2), gap = unit * 0.6;
  const all = h * 3 + (on ? message * 2 : message + gap * 2), top = page.y + (page.h - all) / 2;
  return [0, 1, 2].map((i) => ({ x, w, h, y: on ? top + i * (h + message) : top + message + i * (h + gap) }));
}

export const validationText = (on: boolean) =>
  on
    ? 'You leave the field, and the message comes under it. It goes away when the text is right.'
    : 'Without it, you click Send and learn that something is wrong, but not where.';

export const create: DemoModule['create'] = (canvas, options) =>
  timeline(canvas, options, {
    slow: 1,
    length: (_, on) => (on ? END : 1.8),
    rest: (_, on) => (on ? END : 1.8),
    say: (_, on) => validationText(on),
    draw(pen, u, _, on) {
      const { H, px, line, label } = pen;
      const page = appWindow(pen, H - 20), size = readable(px), unit = size * px, now = form(u, on);
      const names = textWidth(pen, 'Phone', size) + unit * 0.9, whole = Math.min(page.w - 36, unit * 24), left = page.x + (page.w - whole) / 2;
      const [phone, email, long] = fields(page, left + names, whole - names, unit, on) as [Box, Box, Box];
      const send = { ...buttonSize(pen, 'Send', size), x: 0, y: 0 };
      send.x = left + whole - send.w;
      send.y = long.y + (long.h - send.h) / 2;
      const city = { ...long, w: send.x - long.x - unit * 0.7 };

      ([['Phone', phone, now.phone], ['Email', email, now.email], ['City', city, now.city]] as const).forEach(([name, at, text], i) => {
        const base = at.y + at.h / 2 + unit * 0.35, message = now.messages[i], end = at.x + 10 + textWidth(pen, text, size);
        label(name, left, base, { size });
        box(pen, at, '#fff', INK);
        label(text, at.x + 10, base, { size });
        if (now.cursor === i) line([[end + 4, at.y + at.h * 0.2], [end + 4, at.y + at.h * 0.8]], INK);
        if (message) {
          outline(pen, at, SUN, 2.4);
          const under = { x: at.x, y: at.y + at.h + 5, w: textWidth(pen, message, size) + unit, h: unit * 1.6 };
          markedBox(pen, under);
          label(message, under.x + unit * 0.5, under.y + under.h / 2 + unit * 0.35, { size });
        }
      });
      if (on && u >= FIXED) { // the phone is right
        const x = phone.x + phone.w - unit * 1.3, y = phone.y + phone.h / 2;
        line([[x, y], [x + unit * 0.3, y + unit * 0.3], [x + unit * 0.8, y - unit * 0.35]], INK, 3);
      }
      button(pen, 'Send', size, send, !on && u >= SEND);
      if (now.summary) {
        const at = { x: left, y: phone.y - unit * 2.2, w: textWidth(pen, 'Something is wrong', size) + unit, h: unit * 1.6 };
        box(pen, at, '#fff', INK);
        label('Something is wrong', at.x + unit * 0.5, at.y + at.h / 2 + unit * 0.35, { size });
      }

      const start = { x: page.x + page.w * 0.8, y: page.y + page.h * 0.9 };
      const stops = on ? [{ at: ENTER - 0.1, ...pressPoint(email) }, { at: LEAVE - 0.1, x: pressPoint(city).x, y: city.y + city.h / 2 }] : [{ at: SEND - 0.1, ...pressPoint(send) }];
      const clicked = on ? (u < LEAVE ? { at: ENTER, box: email } : { at: LEAVE, box: city }) : { at: SEND, box: send };
      if (u >= clicked.at && u < clicked.at + 0.25) clickMark(pen, clicked.box);
      const tip = pointerAt(u, start, stops);
      pointer(pen, tip.x, tip.y, [send]);
    },
  });
