import { arrow } from './lib/arrow';
import { dot, outline, rays, ring, type Box } from './lib/shapes';
import { clamp, glide, GREY, INK, mix, SUN, timeline } from './lib/shared';
import type { DemoMeta, DemoModule } from './lib/types';
import { frame } from './lib/video';
import { SUN_RGB } from './lib/visual-effects';

export const meta: DemoMeta = {
  alt: 'A small blue and purple picture, the normal map, and an arrow from it to a brick wall with a light above. The sides of the bricks that face the light are bright and the other sides are dark, so the flat wall looks bumpy.',
  replay: 'Replay',
  toggle: 'Normal map',
};

/** The wall, in dots: four rows of bricks. */
export const WALL = { w: 400, h: 260 };
const BRICK = { w: WALL.w / 3.5, h: WALL.h / 4 }, GAP = 3, ROUND = 20, SLOPE = 17; // GAP: half of the joint. SLOPE: how far the round side of a brick goes in
const LAMP = { above: 50, before: 90 }; // over the top of the wall, and in front of it
export const LENGTH = 4;

type Direction = [x: number, y: number, z: number]; // right, down, and out of the wall

/** Where the wall seems to look at a dot: this is what the normal map stores. `undefined` in the joints between the bricks. */
export function direction(x: number, y: number): Direction | undefined {
  const row = Math.floor(y / BRICK.h), shift = row % 2 ? BRICK.w / 2 : 0;
  const dx = ((x + shift) % BRICK.w) - BRICK.w / 2, dy = (y % BRICK.h) - BRICK.h / 2;
  const a = Math.abs(dx) - BRICK.w / 2 + GAP + ROUND, b = Math.abs(dy) - BRICK.h / 2 + GAP + ROUND;
  const corner = a > 0 && b > 0, deep = ROUND - (corner ? Math.hypot(a, b) : Math.max(a, b)); // how far the dot is from the edge of its brick
  if (deep < 0) return;
  const tilt = clamp(1 - deep / SLOPE) * 1.1, out = corner ? Math.hypot(a, b) : 1;
  const sx = corner ? a / out : a > b ? 1 : 0, sy = corner ? b / out : a > b ? 0 : 1;
  return [Math.sign(dx) * sx * Math.sin(tilt), Math.sign(dy) * sy * Math.sin(tilt), Math.cos(tilt)];
}

/** How much more light a dot gets than on a flat wall. Below 0, it gets less. `light` is its place from 0 (left) to 1 (right). */
export function extra([nx, ny, nz]: Direction, x: number, y: number, light: number) {
  const lx = light * WALL.w - x, ly = -LAMP.above - y, far = Math.sqrt(lx * lx + ly * ly + LAMP.before ** 2); // Math.hypot is slower, and this runs for each dot of each frame
  return (Math.max(0, nx * lx + ny * ly + nz * LAMP.before) - LAMP.before) / far;
}

/** Where the light is, from 0 to 1: it goes to the right end, to the left end, and back to its place. */
export const lightAt = (u: number, value: number) => {
  const right = mix(value / 100, 1, glide(u, 0, 1)), left = mix(right, 0, glide(u, 1, 1.8));
  return mix(left, value / 100, glide(u, 2.8, LENGTH - 2.8));
};

export const wallText = (value: number, on: boolean) => (on
  ? `With the light at ${value}% of the width, the sides of the bricks that face it get bright. The wall stays flat.`
  : 'Without it, the wall looks like a flat photo of bricks, wherever the light is.');

export function layout(W: number, H: number, small: boolean) {
  const w = small ? 274 : 400, h = (w * WALL.h) / WALL.w, side = small ? 104 : 132;
  const wall: Box = { x: W - w - 36, y: H - h - 24, w, h };
  return { wall, map: { x: small ? 14 : 24, y: wall.y + 10, w: side, h: (side * WALL.h) / WALL.w } satisfies Box };
}

const FLAT = [238, 238, 238], JOINT = [154, 154, 154] /* GREY */, DARK = [58, 58, 58];
const dots = Array.from({ length: WALL.w * WALL.h }, (_, i) => direction((i % WALL.w) + 0.5, Math.floor(i / WALL.w) + 0.5));

/** The round sides of the bricks: the only dots that change with the light. */
const sides = dots.flatMap((d, i) => (d && d[2] < 1 ? [{ d, x: i % WALL.w, y: Math.floor(i / WALL.w), at: i * 4 }] : []));

/** A canvas with one color for each dot of the wall. `show` paints it again after a change in `data`. */
function sheet(color: (d: Direction | undefined) => number[]) {
  const canvas = Object.assign(document.createElement('canvas'), { width: WALL.w, height: WALL.h });
  const s = canvas.getContext('2d')!, picture = s.createImageData(WALL.w, WALL.h), { data } = picture;
  const show = () => s.putImageData(picture, 0, 0);
  dots.forEach((d, i) => data.set([...color(d), 255], i * 4));
  show();
  return { canvas, data, show };
}

/** Writes the light on the sides of the bricks. It runs on every frame for about half of the dots, so it makes no arrays. */
function shine(data: Uint8ClampedArray, light: number) {
  for (const { d, x, y, at } of sides) {
    const more = extra(d, x, y, light), to = more > 0 ? SUN_RGB : DARK, k = Math.min(1, Math.abs(more) * 1.4);
    for (let n = 0; n < 3; n++) data[at + n] = mix(FLAT[n]!, to[n]!, k);
  }
}

export const create: DemoModule['create'] = (canvas, options) => {
  const map = sheet((d) => { const [x, y, z] = d ?? [0, 0, 1]; return [x, -y, z].map((n) => 128 + 127 * n); });
  const [flat, lit] = [0, 1].map(() => sheet((d) => (d ? FLAT : JOINT))) as [ReturnType<typeof sheet>, ReturnType<typeof sheet>];
  return timeline(canvas, options, {
    slow: 1,
    length: () => LENGTH,
    rest: () => LENGTH,
    say: wallText,
    draw(pen, u, value, on) {
      const { c, W, H, px, small, label } = pen, at = layout(W, H, small), light = lightAt(u, value);
      if (on) { shine(lit.data, light); lit.show(); }
      frame(pen, at.wall, () => {
        c.translate(at.wall.x, at.wall.y);
        c.scale(at.wall.w / WALL.w, at.wall.w / WALL.w);
        c.drawImage((on ? lit : flat).canvas, 0, 0);
        c.beginPath(); // a line around each brick hides the stairs of the dots there
        for (let row = 0; row < 4; row++) for (let i = 0; i < 4; i++) c.roundRect((i - (row % 2) / 2) * BRICK.w + GAP, row * BRICK.h + GAP, BRICK.w - 2 * GAP, BRICK.h - 2 * GAP, ROUND);
        c.strokeStyle = GREY; c.lineWidth = 2.5; c.stroke();
      });
      const x = at.wall.x + light * at.wall.w, y = at.wall.y - (small ? 42 : 54), r = small ? 11 : 14;
      dot(pen, x, y, r, '#fff');
      ring(pen, x, y, r, INK);
      rays(pen, x, y, Array.from({ length: 8 }, (_, i) => (i * Math.PI) / 4), r + 6, r + 14);
      label('light', x - r - 24, y + 5 * px, { align: 'right' });
      if (!on) return;
      c.drawImage(map.canvas, at.map.x, at.map.y, at.map.w, at.map.h);
      outline(pen, at.map, INK);
      const middle = at.map.x + at.map.w / 2, below = at.map.y + at.map.h;
      ['normal', 'map'].forEach((word, i) => label(word, middle, below + (20 + i * 18) * px, { align: 'center' }));
      const way = at.map.y + at.map.h / 2;
      arrow(pen, [[at.map.x + at.map.w + 7, way], [at.wall.x - 7, way]], SUN, { width: 4, head: 11 });
    },
  });
};
