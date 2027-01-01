import { pageValue } from '../lib/prompt';
import { blurred, clamp, INK, mix, timeline, type Pen } from './lib/shared';
import type { Box } from './lib/shapes';
import { textWidth } from './lib/text';
import { markedPiece } from './lib/time';
import type { DemoMeta, DemoModule } from './lib/types';
import { LAYERS, layers, type Layer } from './lib/visual-effects';
import { frame } from './lib/video';

/** Meters from the camera. */
export const AWAY: Record<Layer, number> = { coyote: 20, 'near hills': 60, 'far hills': 100, sun: 100 };
const PLACES = ['coyote', 'near hills', 'far hills'] as const;
const FRONT = 10, BEHIND = 14; // the sharp range in meters. It goes farther behind the focus than in front of it
const FAR = 114; // the end of the line

export const meta: DemoMeta = {
  alt: 'The coyote is sharp, and the hills behind it are blurred. A line from near to far below the picture marks the range that is sharp: it holds the coyote and none of the hills.',
  toggle: 'Depth of field',
};

export const range = (focus: number) => ({ from: focus - FRONT, to: focus + BEHIND });

/** How blurred a thing is, in world units: nothing inside the range, and more the farther it is from it. */
export function blurAt(away: number, focus: number) {
  const { from, to } = range(focus), out = Math.max(0, from - away, away - to);
  return 9 * (1 - Math.exp(-out / 20));
}

export function layout(W: number, H: number, px: number) {
  const low = H - 16 - 17 * px;
  return { low, picture: { x: 20, y: 12, w: W - 40, h: low - 34 - 15 * px } satisfies Box, X: (away: number) => mix(20, W - 20, away / FAR) };
}

export function focusText(focus: number, on: boolean) {
  if (!on) return 'Without depth of field, everything is sharp, so the hills draw the eye as much as the coyote.';
  const sharp = PLACES.find((place) => !blurAt(AWAY[place], focus));
  const start = `Focus distance: ${pageValue(focus, { unit: 'meters' })}.`;
  if (!sharp) return `${start} Nothing is near it, so the whole picture is blurred.`;
  return `${start} The ${sharp} ${sharp === 'coyote' ? 'is' : 'are'} in the sharp range. The farther a thing is from it, the more it blurs.`;
}

/** The line from near to far, with the range that is sharp. */
function distances(pen: Pen, low: number, X: (away: number) => number, focus: number | null) {
  const { line, label, W, px } = pen;
  line([[20, low], [W - 20, low]], INK);
  if (focus !== null) {
    const from = X(range(focus).from), to = X(range(focus).to), half = textWidth(pen, 'sharp', 15) / 2;
    markedPiece(pen, from, to, low);
    line([[from, low], [to, low]], INK);
    label('sharp', clamp((from + to) / 2, 20 + half, W - 20 - half), low - 16, { align: 'center' });
  }
  for (const place of PLACES) {
    const x = X(AWAY[place]), half = textWidth(pen, place, 15) / 2;
    line([[x, low - 7], [x, low + 7]], INK, 3);
    label(place, clamp(x, 20 + half, W - 20 - half), low + 10 + 13 * px, { align: 'center' });
  }
}

export const create: DemoModule['create'] = (canvas, options) => {
  const papers = LAYERS.map(() => document.createElement('canvas'));
  return timeline(canvas, options, {
    slow: 1,
    length: () => 0,
    rest: () => 0,
    say: focusText,
    draw(pen, _, focus, on) {
      const { low, picture, X } = layout(pen.W, pen.H, pen.px), draw = layers(pen, picture);
      const all = { x: 0, y: 0, w: pen.W, h: pen.H };
      const puts = LAYERS.map((layer, i) => blurred(pen, papers[i]!, all, on ? blurAt(AWAY[layer], focus) : 0, draw[layer]));
      frame(pen, picture, () => puts.forEach((put) => put()));
      distances(pen, low, X, on ? focus : null);
    },
  });
};
