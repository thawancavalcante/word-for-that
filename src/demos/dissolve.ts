import { box } from './lib/shapes';
import { clamp, drawHero, INK, LIGHT_GREY, mix, timeline, type Pen } from './lib/shared';
import type { DemoMeta, DemoModule } from './lib/types';
import { frame } from './lib/video';
import { apart, chance, putBack, SUN_RGB } from './lib/visual-effects';

const WIDE = 60, HIGH = 52, FINE = 10; // the coyote's own drawing, and dots of the picture for each unit of it
const GLOW = 0.15; // the glowing edge, as a part of the coyote
const START = 0.3, WHOLE = 1.6; // seconds before the first hole, and until nothing is left
const PALE = 0.4; // what is left of him without the effect

export const meta: DemoMeta = {
  alt: 'The coyote is full of uneven holes, and the wall behind it shows through them. The edges of the holes glow.',
  replay: 'Replay',
};

/** Soft random hills: neighbours are alike, so holes open in patches. */
export function noise(x: number, y: number) {
  const layer = (size: number, seed: number) => {
    const i = Math.floor(x / size), j = Math.floor(y / size), soft = (k: number) => k * k * (3 - 2 * k);
    const at = (a: number, b: number) => chance(a + b * 57 + seed), kx = soft(x / size - i), ky = soft(y / size - j);
    return mix(mix(at(i, j), at(i + 1, j), kx), mix(at(i, j + 1), at(i + 1, j + 1), kx), ky);
  };
  return layer(7, 0) + 0.45 * layer(2.6, 900);
}

/** The place of each number in the order from small to big, from 0 to 1. So a cut at 0.4 always takes 40% of them. */
export function ranks(values: number[]) {
  const place = new Float32Array(values.length);
  values.map((_, i) => i).sort((a, b) => values[a]! - values[b]!).forEach((i, n) => { place[i] = n / values.length; });
  return place;
}

/** What a dot of the coyote is when the part `gone` of him is gone. */
export const dotAt = (rank: number, gone: number) => (rank < gone ? 'gone' : gone && rank < gone + GLOW ? 'glow' : 'whole');

export function dissolveText(value: number, on: boolean) {
  if (!on) return 'Without it, the coyote only gets paler, the same all over, like a ghost.';
  if (!value) return 'At 0%, the coyote is whole and nothing glows.';
  if (value === 100) return 'At 100%, nothing is left of the coyote, not even the glow.';
  if (value >= 80) return `${value}% of the coyote is gone, so it is hard to see what it was.`;
  return `${value}% of the coyote is gone, in uneven patches. The edges of the holes glow.`;
}

/** Gives a function that draws the coyote with a part of him gone. */
function burning() {
  const paper = document.createElement('canvas');
  paper.width = WIDE * FINE;
  paper.height = HIGH * FINE;
  const p = paper.getContext('2d', { willReadFrequently: true })!;
  p.scale(FINE, FINE);
  drawHero(p, { x: WIDE / 2, y: HIGH - 2, vx: 0, vy: 0, on: true }, INK);
  const whole = p.getImageData(0, 0, paper.width, paper.height);
  const dots = Array.from({ length: whole.data.length / 4 }, (_, i) => i).filter((i) => whole.data[i * 4 + 3]);
  const place = ranks(dots.map((i) => noise((i % paper.width) / FINE, Math.floor(i / paper.width) / FINE)));
  const now = p.createImageData(paper.width, paper.height);
  return ({ c }: Pen, x: number, floor: number, k: number, gone: number) => {
    now.data.set(whole.data);
    for (let n = 0; n < dots.length; n++) {
      const what = dotAt(place[n]!, gone), at = dots[n]! * 4;
      if (what === 'gone') now.data[at + 3] = 0;
      if (what === 'glow') for (let i = 0; i < 3; i++) now.data[at + i] = SUN_RGB[i]!;
    }
    p.putImageData(now, 0, 0);
    c.drawImage(paper, x - (WIDE / 2) * k, floor - (HIGH - 2) * k, WIDE * k, HIGH * k);
  };
}

export const create: DemoModule['create'] = (canvas, options) => {
  const burn = burning(), paper = document.createElement('canvas');
  const length = (value: number, on: boolean) => START + WHOLE * (on ? value / 100 : 1 - PALE);
  return timeline(canvas, options, {
    slow: 1,
    length,
    rest: length,
    say: dissolveText,
    draw(pen, u, value, on) {
      const { c, W, H, line } = pen, at = { x: 20, y: 20, w: W - 40, h: H - 40 };
      const floor = at.y + at.h * 0.88, k = at.h / 62, x = W * 0.5, gone = clamp((u - START) / WHOLE);
      frame(pen, at, () => {
        box(pen, { x: 0, y: floor, w: W, h: H }, '#fff');
        line([[0, floor], [W, floor]], INK);
        if (on) return burn(pen, x, floor, k, Math.min(gone, value / 100));
        apart(pen, paper, (p) => drawHero(p, { x, y: floor, vx: 0, vy: 0, on: true }, INK, { scale: k }));
        c.globalAlpha = Math.max(PALE, 1 - gone);
        putBack(pen, paper);
        c.globalAlpha = 1;
      }, LIGHT_GREY);
    },
  });
};
