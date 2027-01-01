import { spoken } from './language';
import type { Box } from './shapes';
import type { Demo, DemoOptions } from './types';

export const INK = '#141414';
export const SUN = '#ffc629';
export const ZONE = 'rgb(255 198 41/.32)';
export const GREY = '#9a9a9a'; // what is past, or only there to compare
export const LIGHT_GREY = '#d9d9d9'; // scenery and simple blocks: what fills the picture and is not the subject
export const NARROW = 430; // CSS pixels: a figure narrower than this uses the small world

export const clamp = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const mix = (a: number, b: number, k: number) => a + (b - a) * k;

/** A movement that starts and ends softly, 0 to 1. */
export function glide(u: number, start: number, seconds: number) {
  const k = clamp((u - start) / seconds);
  return k * k * (3 - 2 * k);
}

/** How high a jump or an arc is, from 0 to 1, at the part `k` of its way. */
export const hop = (k: number) => 4 * k * (1 - k);

/** Width of a line that has to stay visible when the figure is small. */
export const thickness = (px: number, width: number) => width * Math.max(1, px * 0.8);

export interface HeroPose { x: number; y: number; vx: number; vy: number; on: boolean }

/** The coyote, drawn as an outline. Shape from engine.js in the prototype. */
export function drawHero(c: CanvasRenderingContext2D, p: HeroPose, color: string, { t = 0, dir = 1, width = 1.8, scale = 1 } = {}) {
  const air = !p.on;
  const run = Math.abs(p.vx) > 20 && !air;
  c.save();
  c.translate(p.x, p.y);
  c.scale(dir * scale, scale);
  c.lineCap = c.lineJoin = 'round';
  c.strokeStyle = color;
  c.fillStyle = '#fff';
  c.lineWidth = width;
  const paint = () => { c.fill(); c.stroke(); };
  const sw = run ? Math.sin(t * 26) * 8 : 0;
  const up = air ? (p.vy < 0 ? 5 : -2) : 0;
  const foot = -width / 2; // the round end of the leg reaches y, the middle of the ground line, at any scale
  c.beginPath();
  c.moveTo(-6, -13); c.lineTo(-7 - sw - up, air ? -4 : foot - Math.max(0, sw) * 0.3);
  c.moveTo(6, -13); c.lineTo(6 + sw + up, air ? -5 : foot - Math.max(0, -sw) * 0.3);
  c.stroke();
  const lift = air ? (p.vy < 0 ? 7 : -9) : run ? Math.sin(t * 13) * 2 : 0;
  c.beginPath(); c.moveTo(-9, -20); c.quadraticCurveTo(-20, -20 + lift, -25, -27 + lift);
  c.quadraticCurveTo(-24, -13 + lift, -9, -13); c.closePath(); paint();
  c.beginPath(); c.roundRect(-12, -26, 24, 17, 8); paint();
  c.beginPath(); c.moveTo(-1, -31); c.lineTo(0, -46); c.lineTo(7, -38); c.lineTo(9, -46); c.lineTo(14, -34);
  c.lineTo(24, -28); c.quadraticCurveTo(25, -23, 19, -23); c.lineTo(5, -21); c.quadraticCurveTo(-3, -23, -1, -31);
  c.closePath(); paint();
  c.fillStyle = color; c.beginPath(); c.arc(11, -31, air && p.vy > 0 ? 2.6 : 2, 0, 7); c.fill();
  c.restore();
}

/** Drawing surface in world units: 640x400, or 460x340 when the box is narrower than NARROW. */
export interface Pen {
  c: CanvasRenderingContext2D;
  W: number;
  H: number;
  px: number; // world units per CSS pixel
  small: boolean;
  moving: boolean; // false in the still
  line(points: [number, number][], color: string, width?: number, dash?: number[]): void;
  label(text: string, x: number, y: number, options?: { size?: number; align?: CanvasTextAlign }): void; // always ink
  ground(y: number): void;
  hero(x: number, y: number, vx: number, vy: number, on: boolean, color: string, t?: number, scale?: number): void;
}

interface Picture {
  slow: number; // 2 = plays at half speed
  length(value: number, on: boolean): number; // seconds, before slowing down
  rest(value: number, on: boolean): number; // the moment shown when still
  say(value: number, on: boolean): string;
  draw(pen: Pen, u: number, value: number, on: boolean, moving: boolean): void;
  start?(value: number, on: boolean, byClick: boolean): number | void; // may return a delay in ms, for sound
  stop?(): void;
}

export const labelFont = (size: number, px: number) => `700 ${size * px}px Franklin, sans-serif`;

function makePen(c: CanvasRenderingContext2D): Pen {
  const pen: Pen = {
    c, W: 640, H: 400, px: 1, small: false, moving: false,
    line(points, color, width = 2, dash = []) {
      c.save();
      c.strokeStyle = color;
      c.lineWidth = thickness(pen.px, color === SUN ? width * 1.4 : width);
      c.setLineDash(dash);
      c.lineCap = 'round';
      c.beginPath();
      points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
      c.stroke();
      c.restore();
    },
    label(text, x, y, { size = 15, align = 'left' } = {}) {
      c.font = labelFont(size, pen.px);
      c.textAlign = align;
      c.textBaseline = 'alphabetic';
      c.fillStyle = INK;
      c.fillText(spoken(c, text), x, y);
      c.textAlign = 'left';
    },
    ground: (y) => pen.line([[0, y], [pen.W, y]], INK),
    hero: (x, y, vx, vy, on, color, t = 0, scale = 1) =>
      drawHero(c, { x, y, vx, vy, on }, color, { t, scale, width: color === SUN ? 2.4 : 1.8 }),
  };
  return pen;
}

/** Makes the canvas fill a stage `width` CSS pixels wide and sharp on its screen, and W by H world units big. Returns the world units per CSS pixel. */
export function sizeCanvas(canvas: HTMLCanvasElement, width: number, W: number, H: number) {
  const px = W / width, d = Math.min(devicePixelRatio || 1, 2), h = Math.round(H / px);
  canvas.style.height = `${h}px`;
  canvas.width = Math.round(width * d);
  canvas.height = h * d;
  canvas.getContext('2d')!.setTransform(d / px, 0, 0, d / px, 0, 0);
  return px;
}

/**
 * Keeps in `paper` the part `at` of what `draw` paints, blurred by about `blur` world units. Gives back a function that puts it in its place.
 * It uses the canvas as scratch paper, so call it before you draw the figure.
 * It adds up moved copies, because Safari has no `filter` for a canvas. A strong blur works on a smaller copy, or the replay would be slow.
 */
export function blurred({ c, W, H }: Pen, paper: HTMLCanvasElement, at: Box, blur: number, draw: () => void) {
  const dots = c.getTransform().a, k = Math.min(dots, 4 / blur), far = blur * k; // k: dots of the paper in one world unit
  const w = (paper.width = Math.ceil(at.w * k)), h = (paper.height = Math.ceil(at.h * k)), p = paper.getContext('2d')!;
  p.imageSmoothingQuality = 'high';
  c.clearRect(0, 0, W, H);
  draw();
  p.drawImage(c.canvas, at.x * dots, at.y * dots, (w / k) * dots, (h / k) * dots, 0, 0, w, h);
  c.save();
  c.resetTransform();
  c.globalAlpha = 0.5;
  c.globalCompositeOperation = 'lighter';
  for (const step of blur ? [0.5, 0.25, 0.125] : []) {
    for (const turn of [0, 1, 2, 3]) {
      const dx = Math.cos((turn * Math.PI) / 4) * far * step, dy = Math.sin((turn * Math.PI) / 4) * far * step;
      c.clearRect(0, 0, w, h);
      c.drawImage(paper, dx, dy);
      c.drawImage(paper, -dx, -dy);
      p.clearRect(0, 0, w, h);
      p.drawImage(c.canvas, 0, 0, w, h, 0, 0, w, h);
    }
  }
  c.restore();
  c.clearRect(0, 0, W, H);
  return () => c.drawImage(paper, at.x, at.y, w / k, h / k);
}

/** Runs a picture that is a pure function of time, so the still and the animation share the code. */
export function timeline(canvas: HTMLCanvasElement, o: DemoOptions, picture: Picture): Demo {
  const c = canvas.getContext('2d')!;
  const pen = makePen(c);
  let value = o.value, on = true, raf = 0, t0 = 0, shown = 0;
  const paint = (u: number) => {
    shown = u;
    pen.moving = raf !== 0;
    c.clearRect(0, 0, pen.W, pen.H);
    c.save();
    picture.draw(pen, u, value, on, pen.moving);
    c.restore();
  };
  const rest = () => {
    cancelAnimationFrame(raf);
    raf = 0;
    picture.stop?.();
    delete o.stage.dataset.playing;
    paint(picture.rest(value, on));
  };
  const tick = (now: number) => {
    const u = Math.max(0, now - t0) / 1000 / picture.slow;
    if (u >= picture.length(value, on)) return rest();
    raf = requestAnimationFrame(tick);
    paint(u);
  };
  const play = (byClick: boolean) => {
    rest();
    const delay = picture.start?.(value, on, byClick) || 0;
    t0 = performance.now() + delay;
    o.stage.dataset.playing = '';
    raf = requestAnimationFrame(tick);
  };
  const size = () => {
    const w = o.stage.clientWidth;
    if (!w) return;
    pen.small = w < NARROW;
    [pen.W, pen.H] = pen.small ? [460, 340] : [640, 400];
    pen.px = sizeCanvas(canvas, w, pen.W, pen.H);
    paint(raf ? shown : picture.rest(value, on)); // resizing clears the bitmap
  };
  const watcher = new ResizeObserver(size);
  watcher.observe(o.stage);
  size();
  o.say(picture.say(value, on));
  document.fonts.ready.then(() => { if (!raf) paint(picture.rest(value, on)); });
  return {
    replay: play,
    set(next) { value = next; o.say(picture.say(value, on)); rest(); },
    toggle(next) { on = next; o.say(picture.say(value, on)); if (o.calm) rest(); else play(false); },
    stop: rest,
  };
}
