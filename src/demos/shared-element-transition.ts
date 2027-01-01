import { arrow } from './lib/arrow';
import { box, outline, ring, type Box } from './lib/shapes';
import { clamp, glide, INK, mix, SUN, timeline, type Pen } from './lib/shared';
import type { DemoMeta, DemoModule } from './lib/types';
import { greyLines } from './lib/ui';
import { frame, mountain, sun } from './lib/video';

const SLOW = 3; // how many times slower than real life it plays
export const TAP = 0.2; // the moment of the tap
export const MOVE = 0.35; // seconds that the picture travels
const HOLD = 0.1; // seconds at the end before the play is over

export const meta: DemoMeta = {
  alt: 'Two screens. On the first, a list of three small pictures. On the next, one of them is big. A yellow arrow shows how the same picture went from its small place to its big place.',
  replay: 'Replay',
  toggle: 'Shared element transition',
};

/** How far the first screen has turned into the next one, from 0 to 1. */
export const changed = (u: number, on: boolean) => (on ? glide(u, TAP, MOVE) : u < TAP ? 0 : 1);

/** The place of a small picture in the list of a screen. The last one is tapped. */
export function small({ x, y, w, h }: Box, row: number): Box {
  const wide = w * 0.32, tall = wide * 0.75, pad = w * 0.07;
  return { x: x + w - pad - wide, y: y + pad + (row * (h - pad * 2 - tall)) / 2, w: wide, h: tall };
}

/** The place of the big picture on the next screen. */
export const big = ({ x, y, w }: Box): Box => ({ x: x + w * 0.07, y: y + w * 0.07, w: w * 0.86, h: w * 0.86 * 0.75 });

/** The picture on its way: part 0 is its small place, part 1 its big place. */
export function between(screen: Box, part: number): Box {
  const a = small(screen, 2), b = big(screen);
  return { x: mix(a.x, b.x, part), y: mix(a.y, b.y, part), w: mix(a.w, b.w, part), h: mix(a.h, b.h, part) };
}

export const sharedText = (on: boolean) =>
  on
    ? `You tap the last small picture. That same picture moves and grows into its place on the next screen. Shown ${SLOW} times slower.`
    : 'Without it, the next screen is there at once. The big picture seems to come from nowhere.';

/** The tapped picture. In yellow, it is the thing that both screens share. */
function shared(pen: Pen, at: Box, on: boolean) {
  if (on) box(pen, { x: at.x - 4, y: at.y - 4, w: at.w + 8, h: at.h + 8 }, '#fff', SUN, 6, 8);
  frame(pen, at, () => mountain(pen, at, 2));
}

/** The list without the tapped picture. */
function list(pen: Pen, screen: Box) {
  for (const row of [0, 1, 2]) {
    const at = small(screen, row), x = screen.x + screen.w * 0.07;
    greyLines(pen, { x, y: at.y + at.h * 0.2, w: at.x - x - 14, h: at.h * 0.6 }, [1, 0.6], 9);
    if (row < 2) frame(pen, at, () => (row ? ring(pen, at.x + at.w / 2, at.y + at.h / 2, at.h * 0.28, INK) : sun(pen, at)));
  }
}

export const create: DemoModule['create'] = (canvas, options) =>
  timeline(canvas, options, {
    slow: SLOW,
    length: () => TAP + MOVE + HOLD,
    rest: () => TAP + MOVE,
    say: (_, on) => sharedText(on),
    draw(pen, u, _, on) {
      const { c, W, H, label, small: narrow } = pen;
      const top = narrow ? 42 : 46, w = narrow ? 200 : 250, side = narrow ? 18 : 45;
      const first: Box = { x: side, y: top, w, h: H - top - 14 }, next = { ...first, x: W - side - w };
      const k = changed(u, on);
      for (const [screen, text] of [[first, 'first screen'], [next, k ? 'next screen' : 'first screen']] as const) {
        box(pen, screen, '#fff', INK, 2, 10);
        label(text, screen.x + w / 2, top - 13, { align: 'center' });
      }
      list(pen, first);
      shared(pen, small(first, 2), on);

      c.globalAlpha = clamp(1 - k * 2); // the list is gone before the page comes
      list(pen, next);
      c.globalAlpha = clamp(k * 2 - 1);
      const page = big(next), under = page.y + page.h + 24;
      greyLines(pen, { x: page.x, y: under, w: w * 0.44, h: next.y + next.h - 22 - under }, [1, 0.85, 1, 0.6], 9);
      c.globalAlpha = 1;

      const now = between(next, k), from = small(next, 2);
      if (on && k) {
        outline(pen, from, SUN, 2);
        const x = from.x + from.w / 2, bottom = now.y + now.h;
        if (from.y - bottom > 26) arrow(pen, [[x, from.y - 6], [x, bottom + 12]], SUN, { width: 4 });
      }
      shared(pen, now, on);
    },
  });
