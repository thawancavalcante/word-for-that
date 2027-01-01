import { box, outline, type Box } from './lib/shapes';
import { GREY, INK, SUN, timeline } from './lib/shared';
import type { DemoMeta, DemoModule } from './lib/types';
import { frame } from './lib/video';

const COLORS = [INK, GREY, '#ffffff'];
const DOT = 2; // CSS px
export const CLOSE = 12; // dots across the close-up
const GROUND = 0.88;

export const meta: DemoMeta = {
  alt: 'The coyote under a sky that goes softly from black to white. The sky has only three colors. A close-up shows that it is made of black and gray dots.',
  toggle: 'Dithering',
};

/** The real amount of light of a gray from 0 to 255. Dots mix by this, not by the number of the color. */
const light = (gray: number) => (gray / 255) ** 2.2;
export const LIGHTS = COLORS.map((color) => light(parseInt(color.slice(1, 3), 16)));

/** The light that the sky should have, from its top (0) to the ground (1). */
export const sky = (down: number) => light(20 + 235 * down);

/** A number from 0 to 1 for each dot of a square of 8 by 8, as far from its neighbors as possible. */
export function limit(x: number, y: number) {
  let n = 0;
  for (let bit = 0; bit < 3; bit++) n = n * 4 + ((((x >> bit) ^ (y >> bit)) & 1) * 2 + ((y >> bit) & 1));
  return (n + 0.5) / 64;
}

/** Which of the three colors a dot gets. Without the effect, it is the nearest one. */
export function colorAt(wanted: number, x: number, y: number, on: boolean) {
  const low = wanted < LIGHTS[1]! ? 0 : 1, share = (wanted - LIGHTS[low]!) / (LIGHTS[low + 1]! - LIGHTS[low]!);
  return share > (on ? limit(x, y) : 0.5) ? low + 1 : low;
}

export function layout(W: number, H: number, small: boolean) {
  const side = small ? 112 : 130, y = H - 12 - side;
  return { close: { x: W - 20 - side, y, w: side, h: side } satisfies Box, picture: { x: 20, y: 12, w: W - 40, h: y - 26 } satisfies Box };
}

export const ditherText = (_: number, on: boolean) => (on
  ? 'The sky has only three colors: black, gray and white. Their dots are so small that you see many grays between them.'
  : 'Without it, the same three colors make wide stripes, and you see where each one ends.');

export const create: DemoModule['create'] = (canvas, options) => {
  const sheet = document.createElement('canvas'); // the sky, one pixel for each dot
  return timeline(canvas, options, {
    slow: 1,
    length: () => 0,
    rest: () => 0,
    say: ditherText,
    draw(pen, _, __, on) {
      const { c, W, H, px, small, line, label, hero } = pen, { close, picture: at } = layout(W, H, small);
      const dots = c.getTransform().a, size = Math.round(DOT * px * dots); // whole pixels of the screen, so that all dots are equal
      const columns = Math.ceil((at.w * dots) / size), rows = Math.ceil((at.h * GROUND * dots) / size);
      sheet.width = columns; sheet.height = rows;
      const s = sheet.getContext('2d')!;
      for (let y = 0; y < rows; y++) for (let x = 0; x < columns; x++) {
        s.fillStyle = COLORS[colorAt(sky((y + 0.5) / rows), x, y, on)]!;
        s.fillRect(x, y, 1, 1);
      }
      // The close-up shows the place where black ends without the effect.
      const edge = Array.from({ length: rows }, (_, y) => y).find((y) => colorAt(sky((y + 0.5) / rows), 0, y, false) === 1)!;
      const column = Math.round(columns * 0.76), row = edge - CLOSE / 2, unit = size / dots;
      c.imageSmoothingEnabled = false;
      frame(pen, at, () => {
        c.drawImage(sheet, Math.round(at.x * dots) / dots, Math.round(at.y * dots) / dots, columns * unit, rows * unit);
        const ground = at.y + GROUND * at.h;
        box(pen, { x: at.x, y: ground, w: at.w, h: at.h }, '#fff');
        line([[at.x, ground], [at.x + at.w, ground]], INK);
        hero(at.x + at.w * 0.3, ground, 0, 0, true, INK, 0, at.h / 110);
        const spot = { x: at.x + column * unit, y: at.y + row * unit, w: CLOSE * unit, h: CLOSE * unit };
        outline(pen, spot, '#fff', 7);
        outline(pen, spot, on ? SUN : INK, 3);
      });
      c.drawImage(sheet, column, row, CLOSE, CLOSE, close.x, close.y, close.w, close.h);
      outline(pen, close, on ? SUN : INK, 3);
      label('close up', close.x - 12, close.y + close.h / 2 + 5 * px, { align: 'right' });
      const swatch = small ? 34 : 40, top = close.y + close.h / 2 - 6;
      label('only 3 colors', 20, top - 10 * px);
      COLORS.forEach((color, i) => box(pen, { x: 21 + i * (swatch + 8), y: top, w: swatch, h: swatch }, color, INK));
    },
  });
};
