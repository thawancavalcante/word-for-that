import { arrow } from './lib/arrow';
import { GREY, INK, LIGHT_GREY, SUN, timeline, type Pen } from './lib/shared';
import type { DemoMeta, DemoModule } from './lib/types';
import { frame } from './lib/video';

export const LENGTH = (8 * Math.PI) / 13; // seconds: his legs are together again at the end, as in the still
const RUN = 0.5, START = 0.88; // how far the ground moves, and where the three trees start, as parts of the width

/** From far to near. `top`, `wave` and `tall` are parts of the height: the top of the hill, the height of its waves, and the tree. */
const LAYERS = [
  { away: 1, top: 0.28, wave: 0.025, tall: 0.1, arrow: 0.365, fill: '#efefef' },
  { away: 0.5, top: 0.54, wave: 0.018, tall: 0.14, arrow: 0.625, fill: LIGHT_GREY },
  { away: 0, top: 0.84, wave: 0, tall: 0.17, arrow: 0.92, fill: '#fff' },
];

export const meta: DemoMeta = {
  alt: 'The coyote runs past three trees that started in one line. Arrows show how far each one has moved: the tree on the ground the most, the tree on the near hills less, and the tree on the far hills hardly at all.',
  replay: 'Replay',
};

/** How far a layer moves while the ground moves 1. */
export const speed = (away: number, value: number) => 1 - (away * value) / 100;

export function parallaxText(value: number, on: boolean) {
  const flat = 'the hills move as fast as the ground, so everything looks like one flat picture.';
  if (!on) return `Without it, ${flat}`;
  if (!value) return `At 0%, ${flat}`;
  if (value === 100) return 'At 100%, the far hills do not move at all, as if they were painted on the sky.';
  return `The far hills move ${value}% slower than the ground and the near hills ${value / 2}% slower, so ${value < 40 ? 'they still look close' : 'you see which are farther away'}.`;
}

/** A tree that stands at x, y. */
function tree({ c, line }: Pen, x: number, y: number, tall: number) {
  line([[x, y], [x, y - tall * 0.5]], INK, 3);
  c.beginPath();
  c.ellipse(x, y - tall * 0.66, tall * 0.24, tall * 0.34, 0, 0, 7);
  c.fillStyle = '#fff'; c.fill();
  c.strokeStyle = INK; c.lineWidth = 2; c.stroke();
}

export const create: DemoModule['create'] = (canvas, options) =>
  timeline(canvas, options, {
    slow: 1,
    length: () => LENGTH,
    rest: () => LENGTH,
    say: parallaxText,
    draw(pen, u, value, on) {
      const { c, W, H, px, line, label, hero } = pen, at = { x: 20, y: 20, w: W - 40, h: H - 40 };
      const Y = (k: number) => at.y + k * at.h, start = at.x + START * at.w, strength = on ? value : 0;
      frame(pen, at, () => {
        const moved = LAYERS.map(({ away }) => RUN * at.w * speed(away, strength) * (u / LENGTH));
        LAYERS.forEach(({ top, wave, fill }, i) => {
          const x = start - moved[i]!;
          c.beginPath();
          c.moveTo(0, H);
          // The tree stands on the top of a wave.
          for (let k = 0; k <= W; k += 4) c.lineTo(k, Y(top + wave * (1 - Math.cos(((k - x) / at.w) * 4 * Math.PI))));
          c.lineTo(W, H);
          c.fillStyle = fill; c.fill();
          c.strokeStyle = INK; c.lineWidth = 2; c.stroke();
        });
        line([[start, Y(0.05) + 18 * px], [start, Y(0.96)]], GREY, 2, [5, 6]);
        label('start', start, Y(0.05) + 11 * px, { align: 'center' });
        LAYERS.forEach(({ top, tall }, i) => tree(pen, start - moved[i]!, Y(top), tall * at.h)); // over the dashed line
        LAYERS.forEach(({ arrow: y }, i) => {
          if (moved[i]! > 6) arrow(pen, [[start, Y(y)], [start - moved[i]!, Y(y)]], strength ? SUN : GREY, { width: 4, head: 11 });
        });
        hero(at.x + at.w * 0.16, Y(0.84), 100, 0, true, INK, u, at.h / 125);
      });
    },
  });
