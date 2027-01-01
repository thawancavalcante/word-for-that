import { pointer } from './lib/pointer';
import { drawEventLines, eventLines } from './lib/programming';
import { box, type Box } from './lib/shapes';
import { clamp, INK, LIGHT_GREY, SUN, thickness, timeline, type Pen } from './lib/shared';
import { textWidth } from './lib/text';
import type { DemoMeta, DemoModule } from './lib/types';

const SLOWER = 4; // how many times slower than real life it plays
const BEFORE = 100, UNTIL = 900, EVERY = 100; // ms: shown before the click and after it, and between two pictures of the screen
const AFTER = 0.15; // seconds: how long the end is shown

export const meta: DemoMeta = {
  alt: 'Small pictures of a screen with a heart, one after the other in time. After a click the heart is full at once, before the server below has answered.',
  toggle: 'Optimistic update',
  replay: 'Replay',
};

/** The heart on the screen, some ms after the click: empty, full before the server has answered, or full and saved. */
export function heartAt(ms: number, server: number, on: boolean) {
  return ms >= server ? 'saved' : on && ms >= 0 ? 'early' : 'empty';
}

export function likeText(server: number, on: boolean) {
  const slow = `Shown ${SLOWER} times slower.`;
  return on
    ? `The heart fills at the click, ${server} ms before the server answers. ${slow}`
    : `Without it, the heart stays empty for ${server} ms, until the server answers. ${slow}`;
}

function heart({ c, px }: Pen, x: number, y: number, r: number, fill: string) {
  c.beginPath();
  c.moveTo(x, y + r);
  c.bezierCurveTo(x - r * 2.1, y - r * 0.35, x - r * 0.85, y - r * 1.5, x, y - r * 0.45);
  c.bezierCurveTo(x + r * 0.85, y - r * 1.5, x + r * 2.1, y - r * 0.35, x, y + r);
  c.closePath();
  c.fillStyle = fill;
  c.fill();
  c.strokeStyle = INK;
  c.lineWidth = thickness(px, 1.8);
  c.stroke();
}

export const create: DemoModule['create'] = (canvas, options) => {
  const length = () => (BEFORE + UNTIL) / 1000 + AFTER;
  return timeline(canvas, options, {
    slow: SLOWER,
    length,
    rest: length,
    say: likeText,
    draw(pen, u, server, on) {
      const { W, H, px, small, line, label } = pen, lines = { ...eventLines(pen), top: H * 0.38, low: H * 0.72 };
      const { start, top, low } = lines, now = u * 1000 - BEFORE;
      const x = (ms: number) => start + ((ms + BEFORE) * (W - start - 14)) / (BEFORE + UNTIL);
      const wide = x(EVERY) - x(0), w = wide * 0.82, h = w * 1.7;
      drawEventLines(pen, lines, 'screen', 'server');
      if (now >= 0) {
        line([[x(0), top - h / 2 - 12], [x(0), low + 12]], INK, 1.6, [2, 6]);
        label('click', x(0), top - h / 2 - 20, { align: 'center' });
        box(pen, { x: x(0), y: low - 12, w: x(clamp(now, 0, server)) - x(0), h: 24 }, LIGHT_GREY, INK);
      }
      for (let ms = -BEFORE; ms < UNTIL && ms <= now; ms += EVERY) {
        const middle = x(ms + EVERY / 2), screen: Box = { x: middle - w / 2, y: top - h / 2, w, h };
        const state = heartAt(ms, server, on);
        box(pen, screen, '#fff', INK, 1.8, 4);
        heart(pen, middle, top - h * 0.08, w * 0.27, state === 'early' ? SUN : state === 'saved' ? INK : '#fff');
      }
      if (now >= 0) pointer(pen, x(EVERY / 2) + 2, top + h * 0.2, [{ x: x(0), y: top - h / 2, w: wide, h }]);
      if (now >= server) {
        const text = 'server answers', size = small ? 14 : 15, half = textWidth(pen, text, size) / 2;
        const under = Math.max(h / 2 + 8, h * 0.2 + 30 * Math.max(1, px * 0.85)); // below the screens and the pointer
        line([[x(server), top + under], [x(server), low + 18]], INK, 1.6, [2, 6]);
        label(text, clamp(x(server), start + half, W - 10 - half), low + 20 + 18 * px, { size, align: 'center' });
      }
    },
  });
};
