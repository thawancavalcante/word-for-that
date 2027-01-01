import { box, type Box } from './lib/shapes';
import { clamp, INK, LIGHT_GREY, mix, timeline, ZONE, type Pen } from './lib/shared';
import type { DemoMeta, DemoModule } from './lib/types';
import { frame } from './lib/video';

export const LENGTH = 3; // seconds
const GROUND = 0.86;
const STEP = 8; // dots: the bend is worked out this often along a row, and goes straight from one to the next

export const meta: DemoMeta = {
  alt: 'The coyote beside a fire, with a house behind it. Above the fire, the straight walls and windows of the house look wavy. The rest of the house, the fire and the coyote are sharp.',
  replay: 'Replay',
};

/** The house, the hot air over the fire, and the place of the fire. */
export function layout({ x, y, w, h }: Box) {
  const fire = x + 0.62 * w, ground = y + GROUND * h;
  return {
    fire, ground,
    house: { x: fire - 0.3 * w, y: y + 0.14 * h, w: 0.6 * w, h: 0.72 * h } satisfies Box,
    air: { x: fire - 0.19 * w, y: y + 0.05 * h, w: 0.38 * w, h: 0.66 * h } satisfies Box,
  };
}

/** How far the hot air moves what is behind it, as parts of the control. x and y go from 0 to 1 over the hot air. Nothing moves at its edges. */
export function bend(x: number, y: number, u: number): [number, number] {
  const side = clamp(4 * x * (1 - x)), calm = side * clamp(y * 5) * clamp((1 - y) * 5), rise = y * 4 + u * 1.2;
  const wave = (turns: number) => Math.sin(turns * 2 * Math.PI);
  return [0.86 * calm * (0.7 * wave(rise + x * 0.3) + 0.3 * wave(rise * 1.7 + 0.2)), 0.5 * calm * wave(rise * 0.8 + x * 1.5)];
}

export function hazeText(value: number, on: boolean) {
  const cold = 'the house behind the fire looks straight, so the air does not look hot.';
  if (!on) return `Without it, ${cold}`;
  if (!value) return `At 0 px, ${cold}`;
  if (value >= 14) return `The hot air bends the house by up to ${value} px. That is so much that it looks like water.`;
  return `The hot air over the fire bends the house behind it by up to ${value} px. The fire and the coyote stay sharp.`;
}

function drawHouse(pen: Pen, { x, y, w, h }: Box) {
  box(pen, { x, y, w, h }, '#fff', INK, 2.4);
  box(pen, { x: x - 8, y: y - 10, w: w + 16, h: 10 }, '#fff', INK, 2.4);
  for (let row = 0; row < 3; row++) for (let i = 0; i < 6; i++) {
    const at = { x: x + ((i + 0.24) / 6) * w, y: y + (0.09 + row * 0.27) * h, w: (w / 6) * 0.52, h: h * 0.17 };
    box(pen, at, '#fff', INK);
    pen.line([[at.x + at.w / 2, at.y], [at.x + at.w / 2, at.y + at.h]], INK, 1.6);
  }
}

/** A fire on two logs, `tall` high. */
function drawFire(pen: Pen, x: number, ground: number, tall: number, u: number) {
  const { c, line } = pen, lean = Math.sin(u * 7) * tall * 0.05;
  const flame = (k: number, fill: string) => {
    const t = tall * k, tip = x + lean * k, low = ground - 8;
    c.beginPath();
    c.moveTo(x, low);
    c.bezierCurveTo(x - t * 0.5, low, x - t * 0.42, low - t * 0.45, x - t * 0.24, low - t * 0.66);
    c.quadraticCurveTo(x - t * 0.16, low - t * 0.5, x - t * 0.1, low - t * 0.5);
    c.quadraticCurveTo(x - t * 0.1, low - t * 0.8, tip + t * 0.06, low - t);
    c.bezierCurveTo(x + t * 0.06, low - t * 0.7, x + t * 0.62, low - t * 0.4, x, low);
    c.closePath();
    c.fillStyle = fill; c.fill();
    c.strokeStyle = INK; c.lineWidth = 2.4; c.lineJoin = 'round'; c.stroke();
  };
  flame(1, '#fff');
  flame(0.5, LIGHT_GREY);
  for (const k of [-1, 1]) line([[x - k * tall * 0.42, ground - 3], [x + k * tall * 0.42, ground - 13]], INK, 6);
}

/** Gives a function that bends the part of the canvas behind the hot air, dot by dot. */
function bending() {
  let size = '', from: ImageData, to: ImageData;
  return ({ c, px, W: world }: Pen, { x, y, w, h }: Box, value: number, u: number) => {
    const dots = c.getTransform().a, far = value * px * dots;
    const [left, top, W, H] = [x, y, w, h].map((n) => Math.round(n * dots)) as [number, number, number, number];
    if (size !== `${world} ${dots}`) { // the house never moves and reading a canvas is slow, so once for each size is enough
      size = `${world} ${dots}`;
      from = c.getImageData(left, top, W, H);
      to = new ImageData(from.data.slice(), W, H); // a copy, so that every dot is already opaque
    }
    const old = from.data, now = to.data;
    for (let j = 0; j < H; j++) {
      let [dx, dy] = bend(0, j / H, u);
      for (let start = 0; start < W; start += STEP) {
        const [nextX, nextY] = bend((start + STEP) / W, j / H, u);
        for (let i = start; i < Math.min(W, start + STEP); i++) {
          const part = (i - start) / STEP, a = clamp(i + mix(dx, nextX, part) * far, 0, W - 1.01), b = clamp(j + mix(dy, nextY, part) * far, 0, H - 1.01);
          const col = Math.floor(a), row = Math.floor(b), p = a - col, q = b - row, at = (row * W + col) * 4, out = (j * W + i) * 4;
          // A mix of the four dots around the place. The house is black, white and grey, so red, green and blue are the same number.
          now[out] = now[out + 1] = now[out + 2] = (old[at]! * (1 - p) + old[at + 4]! * p) * (1 - q) + (old[at + W * 4]! * (1 - p) + old[at + W * 4 + 4]! * p) * q;
        }
        dx = nextX; dy = nextY;
      }
    }
    c.putImageData(to, left, top);
  };
}

export const create: DemoModule['create'] = (canvas, options) => {
  const bendCanvas = bending();
  return timeline(canvas, options, {
    slow: 1,
    length: () => LENGTH,
    rest: () => LENGTH,
    say: hazeText,
    draw(pen, u, value, on) {
      const { c, W, H, line, hero } = pen, at = { x: 20, y: 20, w: W - 40, h: H - 40 }, { fire, ground, house, air } = layout(at);
      frame(pen, at, () => {
        drawHouse(pen, house);
        if (on && value) {
          bendCanvas(pen, air, value, u);
          c.globalCompositeOperation = 'multiply'; // black lines stay black
          box(pen, air, ZONE, undefined, 0, 24);
          c.globalCompositeOperation = 'source-over';
        }
        line([[at.x, ground], [at.x + at.w, ground]], INK);
        drawFire(pen, fire, ground, at.h * 0.3, u);
        hero(at.x + at.w * 0.15, ground, 0, 0, true, INK, 0, at.h / 130);
      });
    },
  });
};
