import { box, dot, type Box } from './shapes';
import { drawHero, INK, LIGHT_GREY, SUN, type Pen } from './shared';
import { frame } from './video';

// A scene at night.
export const NIGHT = '#1c1c1c';
export const PALE = '#dcdcdc'; // lines of the scene
export const DIM = '#8b8b8b'; // what is further away

/** `SUN` as red, green and blue, for a figure that writes its dots itself. */
export const SUN_RGB = [1, 3, 5].map((i) => parseInt(SUN.slice(i, i + 2), 16));

/** The layers of the scene, from far to near. */
export const LAYERS = ['sun', 'far hills', 'near hills', 'coyote'] as const;
export type Layer = (typeof LAYERS)[number];

/** Where the coyote stands in the scene, and the height of the ground, as parts of the frame. */
export const SPOT = { x: 0.5, y: 0.84 };

/** Draws each layer alone, without the frame. The hills and the ground go on past its sides, so that a blurred layer has no pale border. */
export function layers(pen: Pen, { x, y, w, h }: Box): Record<Layer, () => void> {
  const { c, line, hero } = pen;
  const X = (k: number) => x + k * w, Y = (k: number) => y + k * h;
  /** A row of round hills: the start, then the side and the top of each curve. */
  const hills = (fill: string, start: number, curves: [number, number, number, number][]) => {
    c.beginPath();
    c.moveTo(X(-0.1), Y(start));
    c.lineTo(X(-0.02), Y(start));
    for (const [cx, cy, ex, ey] of curves) c.quadraticCurveTo(X(cx), Y(cy), X(ex), Y(ey));
    c.lineTo(X(1.1), Y(curves.at(-1)![3])); c.lineTo(X(1.1), Y(1.2)); c.lineTo(X(-0.1), Y(1.2)); c.closePath();
    c.fillStyle = fill; c.fill();
    c.strokeStyle = INK; c.lineWidth = 2; c.stroke();
  };
  return {
    sun() {
      const r = h * 0.1;
      dot(pen, X(0.77), Y(0.23), r + 1, INK);
      dot(pen, X(0.77), Y(0.23), r - 1, '#fff');
    },
    'far hills': () => hills('#efefef', 0.5, [[0.14, 0.16, 0.32, 0.5], [0.5, 0.24, 0.66, 0.52], [0.86, 0.2, 1.02, 0.46]]),
    'near hills': () => hills(LIGHT_GREY, 0.58, [[0.12, 0.5, 0.3, 0.66], [0.5, 0.838, 0.7, 0.66], [0.86, 0.518, 1.02, 0.6]]),
    coyote() {
      box(pen, { x: X(-0.1), y: Y(SPOT.y), w: w * 1.2, h: h * 0.36 }, '#fff');
      line([[X(-0.1), Y(SPOT.y)], [X(1.1), Y(SPOT.y)]], INK);
      hero(X(SPOT.x), Y(SPOT.y), 0, 0, true, INK, 0, h / 110);
    },
  };
}

/**
 * The coyote in front of two rows of hills and a sun, in a frame. Everything grows with the frame.
 * `paint` can change how each layer is drawn, or put something between two layers.
 */
export function scene(pen: Pen, at: Box, paint: (draw: () => void, layer: Layer) => void = (draw) => draw()) {
  const draw = layers(pen, at);
  frame(pen, at, () => { for (const layer of LAYERS) paint(draw[layer], layer); });
}

/** The shared coyote for a dark scene: the same drawing with its black lines made light and its white body made dark. */
export function nightHero(c: CanvasRenderingContext2D, x: number, y: number, scale: number, lines = PALE) {
  const dots = c.getTransform().a, half = 30 * scale, high = 52 * scale;
  const layer = () => {
    const canvas = document.createElement('canvas');
    canvas.width = Math.ceil(half * 2 * dots);
    canvas.height = Math.ceil(high * dots);
    return canvas;
  };
  const shape = layer(), night = layer();
  const s = shape.getContext('2d')!, n = night.getContext('2d')!;
  s.scale(dots, dots);
  drawHero(s, { x: half, y: high - 2, vx: 0, vy: 0, on: true }, '#000', { scale });
  const fill = (mode: GlobalCompositeOperation, color: string) => {
    n.globalCompositeOperation = mode;
    n.fillStyle = color;
    n.fillRect(0, 0, night.width, night.height);
  };
  n.drawImage(shape, 0, 0);
  fill('difference', '#fff');
  fill('darken', lines);
  fill('lighten', NIGHT);
  n.globalCompositeOperation = 'destination-in';
  n.drawImage(shape, 0, 0);
  c.drawImage(night, x - half, y - high + 2, half * 2, high);
}

/** Copies a whole canvas to `paper`. */
export function copyTo(paper: HTMLCanvasElement, from: HTMLCanvasElement) {
  paper.width = from.width;
  paper.height = from.height;
  paper.getContext('2d')!.drawImage(from, 0, 0);
}

/** Draws a copy of the canvas over it, moved by `dx` and `dy` pixels of the canvas. */
export function putBack({ c }: Pen, paper: HTMLCanvasElement, dx = 0, dy = 0) {
  c.save();
  c.resetTransform();
  c.drawImage(paper, dx, dy);
  c.restore();
}

/** Always the same number from 0 to 1 for the same n, so that every replay is the same. */
export const chance = (n: number) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

/** Leaves in `paper` what `draw` paints, in the place where it is in the figure. With a `color`, all of it is one flat shape in that color. `putBack` draws it. */
export function apart({ c }: Pen, paper: HTMLCanvasElement, draw: (c: CanvasRenderingContext2D) => void, color?: string) {
  paper.width = c.canvas.width;
  paper.height = c.canvas.height;
  const p = paper.getContext('2d')!;
  p.setTransform(c.getTransform());
  draw(p);
  if (!color) return;
  p.resetTransform();
  p.globalCompositeOperation = 'source-in';
  p.fillStyle = color;
  p.fillRect(0, 0, paper.width, paper.height);
}
