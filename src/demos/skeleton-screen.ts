import { arrow } from './lib/arrow';
import { box, markedBox, type Box } from './lib/shapes';
import { clamp, glide, INK, LIGHT_GREY, mix, timeline, type Pen } from './lib/shared';
import { fitted, readable, textWidth } from './lib/text';
import type { DemoMeta, DemoModule } from './lib/types';
import { appWindow } from './lib/ui';

/** Seconds at which the text and the picture of each column arrive. The same with and without the blocks. */
export const ARRIVE = [{ text: 0.9, picture: 1.5 }, { text: 2.2, picture: 2.8 }] as const;
const PUSH = 0.18; // seconds the text takes to jump down
const FADE = 0.12;
const TEXT = [['A fast coyote', 'It runs all day'], ['A quiet hill', 'Good for naps']] as const;

export const meta: DemoMeta = {
  alt: 'A page with two pictures and their text loads. Plain blocks hold each place until the content arrives, and nothing moves.',
  replay: 'Replay',
  toggle: 'Skeleton screen',
};

/** The moment shown when still: the first column is there, the second is not. */
export const REST = 1.9;

const PAD = 18; // above and below
const GAP = 24; // free space beside each picture, the same on both sides of the page. The arrow of the jump goes down in it

/** Where the pictures and the two lines of text belong in the loaded page. `unit` is the height of the text. */
export function places(page: Box, unit: number) {
  const words = unit * 2.3;
  const w = (page.w - GAP * 3) / 2, h = page.h - PAD * 2 - words - 12;
  return [0, 1].map((i) => {
    const x = page.x + GAP + i * (w + GAP), y = page.y + PAD;
    return { picture: { x, y, w, h }, text: { x, y: y + h + 12, w, h: words }, lane: x + w + GAP / 2 };
  });
}

/** The box of each line of text inside its place. The blocks and the words both use it. */
export const rowBoxes = (text: Box, unit: number, widths: number[]): Box[] =>
  widths.map((w, i) => ({ x: text.x, y: text.y + i * unit * 1.4, w, h: unit * 0.9 }));

/** The outline of the place the text had before its picture arrived: at the top of the picture, clear of its frame. */
export const oldPlace = (picture: Box, text: Box): Box => ({ x: picture.x + 8, y: picture.y + 8, w: picture.w - 16, h: text.h - 8 });

/** How far down its way the text of a column is at second u: 0 is the top of the page, 1 is its place under the picture. */
export function textPlace(u: number, column: number, on: boolean) {
  return on ? 1 : glide(u, ARRIVE[column]!.picture, PUSH);
}

export const skeletonText = (on: boolean) =>
  on
    ? 'Each block holds a place. The content arrives exactly there, so nothing moves.'
    : 'Without it, the page is blank, and then each picture pushes the text down.';

/** Two loaded pictures: the coyote on his way, and a hill. The top `free` units stay empty, for the outline of the old place. */
function drawPicture({ c, hero, line }: Pen, at: Box, column: number, free: number) {
  const low = at.y + at.h - 20;
  c.save();
  c.beginPath();
  c.rect(at.x, at.y, at.w, at.h);
  c.clip();
  c.fillStyle = '#fff';
  c.fill();
  c.fillStyle = LIGHT_GREY;
  c.beginPath();
  if (column) c.ellipse(at.x + at.w * 0.36, low, at.w * 0.32, at.h * 0.4, 0, 0, 7);
  else c.ellipse(at.x + at.w * 0.8, low, at.w * 0.3, at.h * 0.22, 0, 0, 7);
  c.fill();
  c.fillStyle = '#fff';
  c.fillRect(at.x, low, at.w, 20);
  line([[at.x, low], [at.x + at.w, low]], INK, 2);
  if (!column) hero(at.x + at.w * 0.4, low, 300, 0, true, INK, 0.06, Math.min(1.9, (at.h - 20 - free) / 52));
  c.restore();
  c.strokeStyle = INK;
  c.lineWidth = 2;
  c.strokeRect(at.x, at.y, at.w, at.h);
}

export const create: DemoModule['create'] = (canvas, options) =>
  timeline(canvas, options, {
    slow: 1,
    length: () => 4.2,
    rest: () => REST,
    say: (_, on) => skeletonText(on),
    draw(pen, u, _, on) {
      const { c, H, px, label } = pen;
      const page = appWindow(pen, H - 50);
      const room = places(page, 0)[0]!.picture.w;
      const size = Math.min(...TEXT.flat().map((text) => fitted(pen, text, readable(px, 14, 18), room)));
      const unit = size * px;
      const faded = (alpha: number, draw: () => void) => {
        if (alpha <= 0) return;
        c.save();
        c.globalAlpha = alpha;
        draw();
        c.restore();
      };
      const block = (b: Box) => markedBox(pen, b, 2);

      places(page, unit).forEach(({ picture, text, lane }, i) => {
        const when = ARRIVE[i]!;
        const pictureIn = clamp((u - when.picture) / FADE), textIn = clamp((u - when.text) / FADE);
        const rows = rowBoxes(text, unit, TEXT[i]!.map((words) => textWidth(pen, words, size)));

        // The picture is always drawn whole, under a cover that fades out.
        if (pictureIn > 0) drawPicture(pen, picture, i, text.h + 4);
        faded(1 - pictureIn, () => {
          box(pen, { x: picture.x - 2, y: picture.y - 2, w: picture.w + 4, h: picture.h + 4 }, '#fff');
          if (on) block(picture);
        });
        if (on) faded(1 - textIn, () => rows.forEach(block));
        const place = textPlace(u, i, on), up = mix(text.y - picture.y, 0, place);
        faded(textIn, () => rows.forEach((row, n) => label(TEXT[i]![n]!, row.x, row.y - up + unit * 0.82, { size })));

        // The jump: where the text was, and the way it went, beside the picture and back to the text.
        if (!on && place === 1) {
          const was = oldPlace(picture, text), level = was.y + was.h / 2, room = was.w - 12;
          c.save();
          c.setLineDash([5, 5]);
          box(pen, was, '#fff', INK, 1.8);
          c.restore();
          const words = textWidth(pen, 'text was here', size) <= room ? 'text was here' : 'it was here';
          label(words, was.x + was.w / 2, level + unit * 0.35, { size: fitted(pen, words, size, room), align: 'center' });
          const row = rows[0]!, y = row.y + row.h / 2, end = row.x + row.w + 8;
          arrow(pen, [[lane, level], [lane, y], [end, y]], INK, { width: 2.4 });
        }
        const loaded = u >= when.picture;
        label(loaded ? (on ? 'loaded' : 'pushed down') : 'still loading', picture.x + picture.w / 2, H - 20, { align: 'center' });
      });
    },
  });
