import { timeline } from './lib/shared';
import type { DemoMeta, DemoModule } from './lib/types';
import { scene } from './lib/visual-effects';

const FOG = '#ffe08a'; // paler than the yellow of the site, so black lines fade into it softly

export const meta: DemoMeta = {
  alt: 'The coyote in front of two rows of hills. The near hills are a little faded, and the far hills and the sky are almost one flat color. The coyote is clear.',
};

/** How much one coat of fog hides, from 0 to 1. The near hills lie under one coat and the far hills under two, which hide `value` percent together. */
export const coat = (value: number) => 1 - Math.sqrt(1 - value / 100);

export function fogText(value: number, on: boolean) {
  const same = 'nothing fades, so the far hills look as close as the near ones.';
  if (!on) return `Without it, ${same}`;
  if (!value) return `At 0%, ${same}`;
  if (value === 100) return 'At 100%, everything behind the coyote is gone.';
  return `The far hills are ${value}% faded${value >= 90 ? ', so they are almost gone.' : ' and the near hills less, so you see which are farther away.'} The coyote stays clear.`;
}

export const create: DemoModule['create'] = (canvas, options) =>
  timeline(canvas, options, {
    slow: 1,
    length: () => 0,
    rest: () => 0,
    say: fogText,
    draw(pen, _, value, on) {
      const { c, W, H } = pen;
      scene(pen, { x: 20, y: 20, w: W - 40, h: H - 40 }, (draw, layer) => {
        draw();
        if (!on || layer === 'coyote') return;
        c.save();
        c.globalAlpha = coat(value);
        c.fillStyle = FOG;
        c.fillRect(0, 0, W, H);
        c.restore();
      });
    },
  });
