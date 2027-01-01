import { arrow } from './lib/arrow';
import { box, markedBox, type Box } from './lib/shapes';
import { clamp, INK, LIGHT_GREY, mix, timeline } from './lib/shared';
import { readable, textWidth } from './lib/text';
import type { DemoMeta, DemoModule } from './lib/types';
import { gone } from './lib/ui';

export const USERS = ['Ana', 'Ben', 'Eva'];
/** What the stranger types where a name belongs: the well-known text that makes a condition always true. */
export const TYPED = "' OR '1'='1";
const SENDS = 0.3, WAY = 0.5, RUNS = 1.3, COMES = 1.8, EACH = 0.3, AFTER = 1; // seconds: when the text leaves, one arrow, when the answer leaves, when the first user comes out, the time between users, how long the end is shown

export const meta: DemoMeta = {
  alt: 'A stranger types a text that has a piece of a command in it. The text becomes part of the command for the database, and the answer has all 3 users.',
  toggle: 'SQL injection',
  replay: 'Replay',
};

/** The last line of the command, in three parts. The middle one is the text of the stranger, or the empty place of a value that travels apart. */
export const condition = (glued: boolean): [string, string, string] => (glued ? ["WHERE name = '", TYPED, "'"] : ['WHERE name = ', '?', '']);

/** Who comes out: with the text glued in, '1'='1' is true for every user. As a plain value, it is only a strange name. */
export const answer = (glued: boolean): string[] => USERS.filter((name) => glued || name === TYPED);

export const injectionText = (glued: boolean) => (glued
  ? `The typed text becomes part of the command. '1'='1' is always true, so all ${answer(true).length} users come out.`
  : 'It is safe because the typed text travels apart from the command, as a plain value. No user has that name.');

export const create: DemoModule['create'] = (canvas, options) => {
  const length = () => COMES + USERS.length * EACH + AFTER;
  return timeline(canvas, options, {
    slow: 1,
    length,
    rest: length,
    say: (_, on) => injectionText(on),
    draw(pen, u, _, on) {
      const { W, H, px, small, label } = pen, side = small ? 14 : 28, size = readable(px, small ? 13 : 14), t = size * px;
      const pad = small ? 10 : 14, one = t + 2 * pad, two = 2.5 * t + 2 * pad, base = t * 0.85; // the heights of a box with one line and with two, and from the top of a text to its base
      const gap = (H - 2 * side - one - two - one * 1.3) / 2, top = side, middle = top + one + gap, low = middle + two + gap;
      const wide = textWidth(pen, TYPED, size) + 2 * pad, right = W - side - wide, arrived = u >= SENDS + WAY;
      const typed: Box = { x: right, y: top, w: wide, h: one };

      label('a stranger types', side, top + pad + base, { size });
      box(pen, typed, '#fff', INK);
      label(TYPED, right + pad, top + pad + base, { size });

      const down = (x: number, from: number, to: number, part: number) => part > 0 && arrow(pen, [[x, from + 6], [x, mix(from + 6, to - 6, part)]], INK, { width: 2.4, head: 10 });

      label('the command', side, middle - 8 * px, { size });
      box(pen, { x: side, y: middle, w: (on ? W - side : right - 16) - side, h: two }, '#fff', INK);
      label('SELECT * FROM users', side + pad, middle + pad + base, { size });
      let x = side + pad;
      const line = middle + pad + 1.5 * t + base;
      condition(on).forEach((text, i) => {
        const glued = on && i === 1, room = glued ? 7 * px : 0, w = textWidth(pen, text, size) + 2 * room;
        if (glued && arrived) markedBox(pen, { x: x + room / 2, y: line - t * 1.05, w: w - room, h: t * 1.45 }, 3);
        if (!glued || arrived) label(text, x + room, line, { size });
        x += w;
      });
      // Glued in, the text goes on into the command. Safe, it stops at a box of its own.
      const from = right + wide / 2, sent = clamp((u - SENDS) / WAY), y = line - t * 0.35;
      if (!on) down(from, top + one, middle, sent);
      else if (sent <= 0.6) down(from, top + one, y + 6, sent / 0.6);
      else arrow(pen, [[from, top + one + 6], [from, y], [mix(from, x + 8 * px, (sent - 0.6) / 0.4), y]], INK, { width: 2.4, head: 10 });
      if (!on && arrived) {
        box(pen, { ...typed, y: middle, h: two }, '#fff', INK);
        label('? is', right + pad, middle + pad + base, { size });
        label(TYPED, right + pad, line, { size });
      }

      label('the answer', side, low - 8 * px, { size });
      down(W / 2, middle + two, low, clamp((u - RUNS) / WAY));
      const out = answer(on), space = 12, w = (W - 2 * side - 2 * space) / 3, h = one * 1.3;
      out.forEach((name, i) => {
        if (u < COMES + i * EACH) return;
        const at = { x: side + i * (w + space), y: low, w, h };
        box(pen, at, '#fff', INK);
        label(name, at.x + pad, low + h / 2 + t * 0.35, { size });
        for (const y of [0.36, 0.64]) box(pen, { x: at.x + w * 0.48, y: low + h * y - 4, w: w * 0.4, h: 8 }, LIGHT_GREY);
      });
      if (!out.length && u >= COMES) gone(pen, { x: side, y: low, w: W - 2 * side, h }, 'no users', size);
    },
  });
};
