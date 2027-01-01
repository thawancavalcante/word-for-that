import { arrow } from './lib/arrow';
import { cross } from './lib/programming';
import { box, dot, markedBox, type Box } from './lib/shapes';
import { clamp, glide, INK, mix, SUN, thickness, timeline, type Pen } from './lib/shared';
import { textWidth } from './lib/text';
import type { DemoMeta, DemoModule } from './lib/types';

/** Whether each version works, from the oldest to the newest. */
export const WORKS = [true, true, false];
const NEW = WORKS.length; // the version that has just come out
const OUT = 0.6, HOP = 0.5, BACK = 1.8, DRAW = 0.6, AFTER = 0.9; // seconds: version 3 comes out, one hop of the user, the way back starts, its arrow, how long the end is shown

export const meta: DemoMeta = {
  alt: 'Three versions of an app in a row. Versions 1 and 2 work, and version 3 has an error. An arrow goes from version 3 back to version 2, and the coyote, who uses the app, is at version 2 again.',
  toggle: 'Rollback',
  replay: 'Replay',
};

/** The version that people use at the end: the last one that worked, or still the newest. */
export const used = (on: boolean) => (on ? WORKS.lastIndexOf(true) + 1 : NEW);

export const rollbackText = (on: boolean) => `${on
  ? `Version ${NEW} has an error, so version ${used(true)} is online again. It is the last one that worked.`
  : `Without it, people have to use version ${NEW}, with its error, until someone repairs it.`} Shown faster than real life.`;

/** A version of the app: a window that says if it works. */
function version(pen: Pen, at: Box, works: boolean, marked: boolean) {
  const { px, small, line, label } = pen, x = at.x + at.w / 2, y = at.y + 22 + (at.h - 22) * 0.32, r = small ? 9 : 12;
  const edge = marked ? thickness(px, 4) / 2 + 1 : 0; // the line ends inside the yellow border
  if (marked) markedBox(pen, at, 4); else box(pen, at, '#fff', INK);
  line([[at.x + edge, at.y + 22], [at.x + at.w - edge, at.y + 22]], INK);
  for (const i of [0, 1]) dot(pen, at.x + 14 + i * 14, at.y + 11, 3.5, INK);
  if (works) line([[x - r * 1.2, y], [x - r * 0.3, y + r * 0.9], [x + r * 1.3, y - r * 0.9]], INK, 4); else cross(pen, x, y, r, 4);
  label(works ? 'works' : 'error', x, at.y + at.h - 8 * px, { size: small ? 13 : 15, align: 'center' });
}

export const create: DemoModule['create'] = (canvas, options) => {
  const length = (_: number, on: boolean) => (on ? BACK + DRAW + HOP : OUT + HOP) + AFTER;
  return timeline(canvas, options, {
    slow: 1,
    length,
    rest: length,
    say: (_, on) => rollbackText(on),
    draw(pen, u, _, on) {
      const { W, px, small, line, label } = pen, side = small ? 14 : 28, w = small ? 120 : 160, gap = (W - side * 2 - w * NEW) / (NEW - 1);
      const top = small ? 80 : 96, h = small ? 98 : 114, ground = small ? 288 : 340, size = small ? 13 : 15;
      const middle = (n: number) => side + w / 2 + (n - 1) * (w + gap), to = used(on), back = on ? clamp((u - BACK) / DRAW) : 0;

      WORKS.forEach((works, i) => {
        if (i + 1 === NEW && u < OUT) return;
        version(pen, { x: middle(i + 1) - w / 2, y: top, w, h }, works, back === 1 && i + 1 === to);
        label(`version ${i + 1}`, middle(i + 1), top + h + 19 * px, { size, align: 'center' });
      });
      if (back > 0.1) {
        const from = middle(NEW), r = (from - middle(to)) / 2, high = top - 30;
        const way = Array.from({ length: 41 }, (_, i): [number, number] => {
          const a = (i / 40) * back * Math.PI;
          return [from - r + r * Math.cos(a), top - 8 - high * Math.sin(a)];
        });
        arrow(pen, way, SUN, { width: 4, head: 14, from: way[37] });
        label('go back', from - r, top - 16, { size, align: 'center' });
      }

      // The user hops to the new version, and back again when the old one is online.
      const there = glide(u, OUT, HOP), again = on ? glide(u, BACK + DRAW, HOP) : 0, hop = again || there;
      const x = mix(mix(middle(NEW - 1), middle(NEW), there), middle(to), again), air = hop > 0 && hop < 1;
      line([[side, ground], [W - side, ground]], INK);
      pen.hero(x, ground - Math.sin(hop * Math.PI) * 14, 0, hop < 0.5 ? -1 : 1, !air, INK, 0, small ? 1.3 : 1.8);
      const now = again > 0.5 ? to : there > 0.5 ? NEW : NEW - 1, text = `uses version ${now}`, half = textWidth(pen, text, size) / 2;
      label(text, Math.min(middle(now), W - 10 - half), ground + 22 * px, { size, align: 'center' });
    },
  });
};
