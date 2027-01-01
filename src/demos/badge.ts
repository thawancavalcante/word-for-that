import { box, dot, ring } from './lib/shapes';
import { clamp, glide, INK, LIGHT_GREY, mix, SUN, timeline, type Pen } from './lib/shared';
import { fitted, readable } from './lib/text';
import type { DemoMeta, DemoModule } from './lib/types';
import { appWindow } from './lib/ui';

export const ARRIVE = [0.8, 1.5, 2.2]; // seconds at which each message reaches the bell
const FALL = 0.5; // seconds a message is on its way
export const HERE = 2.9; // the coyote comes online
const END = 3.6;

export const meta: DemoMeta = {
  alt: 'Two icons in a small app window. The bell has a small round mark with the number 3 on its corner. The picture of the coyote has a small dot on its corner.',
  replay: 'Replay',
  toggle: 'Badge',
};

/** How many messages have arrived at second u. */
export const count = (u: number) => ARRIVE.filter((at) => u >= at).length;

export const badgeText = (on: boolean) =>
  on
    ? `The number says that ${ARRIVE.length} messages are new. The dot says that the coyote is online.`
    : 'Without a badge, you open the messages and the chat just to see what is new.';

function bell({ c, line }: Pen, x: number, y: number, r: number) {
  c.beginPath();
  c.moveTo(x - r, y + r * 0.62);
  c.bezierCurveTo(x - r * 0.55, y + r * 0.2, x - r * 0.85, y - r * 0.9, x, y - r * 0.9);
  c.bezierCurveTo(x + r * 0.85, y - r * 0.9, x + r * 0.55, y + r * 0.2, x + r, y + r * 0.62);
  c.closePath();
  c.fillStyle = '#fff';
  c.fill();
  c.strokeStyle = INK;
  c.lineWidth = 3;
  c.lineJoin = 'round';
  c.stroke();
  line([[x, y - r * 0.9], [x, y - r * 1.1]], INK, 3);
  c.beginPath();
  c.arc(x, y + r * 0.66, r * 0.24, 0, Math.PI);
  c.stroke();
}

/** A round yellow mark with a white edge, so that it stands off the icon. It grows a little when it changes. */
function mark(pen: Pen, x: number, y: number, r: number, since: number) {
  const k = 1 + 0.25 * Math.sin(clamp(since / 0.25) * Math.PI);
  dot(pen, x, y, r * k + 4, '#fff');
  dot(pen, x, y, r * k, SUN);
  ring(pen, x, y, r * k, INK);
}

export const create: DemoModule['create'] = (canvas, options) =>
  timeline(canvas, options, {
    slow: 1,
    length: () => END,
    rest: () => END,
    say: (_, on) => badgeText(on),
    draw(pen, u, _, on) {
      const { c, H, px, label, hero } = pen;
      const page = appWindow(pen, H - 28 - px * 15), size = readable(px, 14, 18), unit = size * px, half = page.w / 2;
      const [left, right] = [page.x + half / 2, page.x + half * 1.5] as const;
      const r = Math.min(half * 0.27, page.h * 0.3), y = page.y + page.h * 0.54;
      const new_ = count(u);

      // The messages fall into the bell from behind.
      ARRIVE.forEach((at) => {
        const k = glide(u, at - FALL, FALL);
        if (k <= 0 || k >= 1) return;
        const note = { x: left - 14, y: mix(page.y + 6, y - r * 0.5, k), w: 28, h: 20 };
        box(pen, note, '#fff', INK);
        pen.line([[note.x, note.y], [left, note.y + 11], [note.x + 28, note.y]], INK);
      });
      bell(pen, left, y, r);

      // The coyote in a round picture.
      c.save();
      c.beginPath();
      c.arc(right, y, r, 0, 7);
      c.clip();
      box(pen, { x: right - r, y: y - r, w: r * 2, h: r * 2 }, '#fff');
      box(pen, { x: right - r, y: y + r * 0.62, w: r * 2, h: r }, LIGHT_GREY);
      hero(right, y + r * 0.62, 0, 0, true, INK, 0, r / 34);
      c.restore();
      ring(pen, right, y, r, INK, 3);

      if (on && new_) {
        const big = Math.max(unit * 0.85, r * 0.36), x = left + r * 0.72, up = y - r * 0.72;
        mark(pen, x, up, big, u - ARRIVE[new_ - 1]!);
        label(`${new_}`, x, up + unit * 0.4, { size: size * 1.15, align: 'center' });
      }
      if (on && u >= HERE) mark(pen, right + r * 0.72, y - r * 0.72, unit * 0.5, u - HERE);

      // Under the window: what each mark means.
      const say = (text: string, x: number) => label(text, x, H - 14, { size: fitted(pen, text, size, half - 24), align: 'center' });
      say(on ? `${new_ || 'no'} new message${new_ === 1 ? '' : 's'}` : 'new messages?', left);
      say(on ? (u >= HERE ? 'online' : 'not online') : 'online?', right);
    },
  });
