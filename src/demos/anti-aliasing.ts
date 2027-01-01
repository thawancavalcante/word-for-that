import { outline, type Box } from './lib/shapes';
import { drawHero, INK, LIGHT_GREY, SUN, timeline } from './lib/shared';
import type { DemoMeta, DemoModule } from './lib/types';

/** The picture is made of this many squares. */
export const COLUMNS = 64, ROWS = 80;
/** The top of the hill, in squares: flat, then a slope, then flat. */
export const HILL = [[0, 52], [38, 52], [62, 61], [64, 61]] as const;
/** The part that the close-up shows, in squares. */
export const SPOT: Box = { x: 42, y: 50, w: 13, h: 13 };

export const meta: DemoMeta = {
  alt: 'The coyote on a black hill, in a picture made of small squares. A close-up of the slope shows that the squares on its edge are gray, between the black hill and the white sky.',
  toggle: 'Anti-aliasing',
};

/** The gray of a square, from 0 (black) to 255 (white). Without the effect, every square is all black or all white. */
export const shade = (gray: number, on: boolean) => (on ? gray : gray < 128 ? 0 : 255);

/** Where the picture and the close-up are. Each square of the picture is `unit` big: a whole number of dots of the screen, so that all squares are equal. */
export function layout(W: number, H: number, small: boolean, dots: number) {
  const whole = (n: number) => Math.floor(n * dots) / dots, unit = whole(small ? 3.4 : 4.4), w = COLUMNS * unit, h = ROWS * unit;
  const side = small ? 196 : 290, gap = (W - w - side) / 3;
  return { unit, picture: { x: whole(gap), y: whole((H - h) / 2), w, h } satisfies Box, close: { x: gap * 2 + w, y: small ? 52 : 40, w: side, h: side } satisfies Box };
}

export const edgeText = (_: number, on: boolean) => (on
  ? 'The squares on the slanted edge get grays between black and white. From far away, the edge looks smooth.'
  : 'Without it, each square is all black or all white, so the slanted edge looks like stairs.');

export const create: DemoModule['create'] = (canvas, options) => {
  const sheet = document.createElement('canvas'); // the picture, one pixel for each square
  sheet.width = COLUMNS; sheet.height = ROWS;
  const s = sheet.getContext('2d', { willReadFrequently: true })!;
  return timeline(canvas, options, {
    slow: 1,
    length: () => 0,
    rest: () => 0,
    say: edgeText,
    draw(pen, _, __, on) {
      const { c, W, H, px, small, line, label } = pen, { unit, picture, close } = layout(W, H, small, c.getTransform().a), mark = on ? SUN : INK;
      s.fillStyle = '#fff';
      s.fillRect(0, 0, COLUMNS, ROWS);
      drawHero(s, { x: 28, y: HILL[0][1], vx: 0, vy: 0, on: true }, '#000', { scale: 0.95 });
      s.fillStyle = '#000';
      s.beginPath();
      for (const [x, y] of HILL) s.lineTo(x, y);
      s.lineTo(COLUMNS, ROWS); s.lineTo(0, ROWS);
      s.fill();
      const squares = s.getImageData(0, 0, COLUMNS, ROWS);
      squares.data.forEach((gray, i) => { squares.data[i] = shade(gray, on); });
      s.putImageData(squares, 0, 0);

      c.imageSmoothingEnabled = false;
      c.drawImage(sheet, picture.x, picture.y, picture.w, picture.h);
      outline(pen, picture, INK);
      const spot = { x: picture.x + SPOT.x * unit, y: picture.y + SPOT.y * unit, w: SPOT.w * unit, h: SPOT.h * unit };
      for (const k of [0, 1]) line([[spot.x + spot.w, spot.y + k * spot.h], [close.x, close.y + k * close.h]], mark, 2);
      outline(pen, spot, mark, 3);

      c.drawImage(sheet, SPOT.x, SPOT.y, SPOT.w, SPOT.h, close.x, close.y, close.w, close.h);
      for (let i = 1; i < SPOT.w; i++) {
        const k = (i / SPOT.w) * close.w;
        line([[close.x + k, close.y], [close.x + k, close.y + close.h]], LIGHT_GREY, 1);
        line([[close.x, close.y + k], [close.x + close.w, close.y + k]], LIGHT_GREY, 1);
      }
      outline(pen, close, mark, 4);
      label('close up', close.x + close.w / 2, close.y + close.h + 24 * px, { align: 'center' });
    },
  });
};
