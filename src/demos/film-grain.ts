import { outline, type Box } from './lib/shapes';
import { GREY, SUN, timeline, type Pen } from './lib/shared';
import type { DemoMeta, DemoModule } from './lib/types';
import { chance, scene, SPOT } from './lib/visual-effects';

const RATE = 8; // new specks each second: slow enough to see them change, and nothing blinks
export const LENGTH = 2; // seconds
export const LAST = RATE * LENGTH - 1; // the pattern of the still
const TILE = 256, FINE = 3; // CSS px that one tile of specks covers, and pixels of the tile for each of them
const SPECKS = 9000;
const ZOOM = 1.7; // the whole head fits in a close-up

export const meta: DemoMeta = {
  alt: 'The coyote in front of hills, with fine specks over the whole picture. Three close-ups of its head, from three moments in a row, have specks in different places.',
  replay: 'Replay',
  stillWhenCalm: true,
};

/** Which pattern of specks is there at u seconds. */
export const pattern = (u: number) => Math.min(LAST, Math.floor(u * RATE));

/** Every pattern is the same tile, moved far. */
export const shift = (i: number) => ({ x: chance(2 * i + 1) * TILE, y: chance(2 * i + 2) * TILE });

export function layout(W: number, H: number, small: boolean) {
  const side = small ? 78 : 96, gap = 12, y = H - 12 - side;
  const shots = [0, 1, 2].map((i): Box => ({ x: W - 20 - side - (2 - i) * (side + gap), y, w: side, h: side }));
  return { shots, picture: { x: 20, y: 12, w: W - 40, h: y - 24 } satisfies Box };
}

export function grainText(value: number, on: boolean) {
  const clean = 'the picture is perfectly clean, and it stays the same from moment to moment.';
  if (!on) return `Without it, ${clean}`;
  if (!value) return `At 0%, ${clean}`;
  const what = value >= 70 ? `At ${value}%, the specks are so strong that the whole picture looks dirty.` : `Fine specks at ${value}% strength lie over the picture.`;
  return `${what} They change all the time. Shown slower than in a film.`;
}

/** Dark and light specks of uneven size, as many of one as of the other. */
function specks() {
  const tile = document.createElement('canvas');
  tile.width = tile.height = TILE * FINE;
  const c = tile.getContext('2d')!;
  for (let i = 0; i < SPECKS; i++) {
    c.fillStyle = i % 2 ? '#000' : '#fff';
    c.beginPath();
    c.ellipse(chance(i * 5) * TILE * FINE, chance(i * 5 + 1) * TILE * FINE, 1 + chance(i * 5 + 2) * 2, 1 + chance(i * 5 + 3) * 2, chance(i * 5 + 4) * 3, 0, 7);
    c.fill();
  }
  return tile;
}

export const create: DemoModule['create'] = (canvas, options) => {
  const tile = specks();
  /** The scene with one pattern of specks on it. `zoom` makes both bigger. */
  const shot = (pen: Pen, at: Box, strength: number, i: number, zoom = 1) =>
    scene(pen, at, (draw, layer) => {
      draw();
      if (!strength || layer !== 'coyote') return;
      const { c, px } = pen, { x, y } = shift(i), k = (px * zoom) / FINE;
      c.save();
      c.globalAlpha = strength;
      c.fillStyle = c.createPattern(tile, 'repeat')!;
      c.translate(at.x, at.y);
      c.scale(k, k);
      c.translate(-x * FINE, -y * FINE);
      c.fillRect(x * FINE, y * FINE, at.w / k, at.h / k);
      c.restore();
    });
  return timeline(canvas, options, {
    slow: 1,
    length: () => LENGTH,
    rest: () => LENGTH,
    say: grainText,
    draw(pen, u, value, on) {
      const { c, W, H, px, small, label } = pen, { shots, picture: p } = layout(W, H, small);
      const strength = on ? value / 100 : 0, now = pattern(u), color = strength ? SUN : GREY;
      shot(pen, p, strength, now);
      // The same square of the picture, now and in the two moments before.
      const k = p.h / 110, side = shots[0]!.w / ZOOM;
      const spot: Box = { x: p.x + SPOT.x * p.w + 8 * k - side / 2, y: p.y + SPOT.y * p.h - 34 * k - side / 2, w: side, h: side };
      shots.forEach((s, i) => {
        c.save();
        c.beginPath(); c.rect(s.x, s.y, s.w, s.h); c.clip();
        shot(pen, { x: s.x - (spot.x - p.x) * ZOOM, y: s.y - (spot.y - p.y) * ZOOM, w: p.w * ZOOM, h: p.h * ZOOM }, strength, now - 2 + i, ZOOM);
        c.restore();
        outline(pen, s, color, 3);
      });
      outline(pen, spot, color, 2);
      const y = shots[0]!.y + shots[0]!.h / 2;
      label('one spot,', 20, y - 4 * px);
      label('3 moments', 20, y + 14 * px);
    },
  });
};
