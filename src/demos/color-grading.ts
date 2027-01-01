import { pageValue } from '../lib/prompt';
import { glide, GREY, LIGHT_GREY, SUN, timeline, type Pen } from './lib/shared';
import type { DemoMeta, DemoModule } from './lib/types';
import { desert, view } from './lib/video';

const START = 0.4; // seconds with the colors of the camera
const CHANGE = 1.2; // seconds until the grade is complete
const LENGTH = START + CHANGE + 0.4;

export const meta: DemoMeta = {
  alt: 'The same picture of the coyote in the desert, twice. The first is covered in yellow and looks warm. The second is covered in gray and looks gloomy.',
  replay: 'Replay',
};

/** How strong the color is at second u, from 0 to 1. */
export const strength = (u: number, value: number, on: boolean) => (on ? (value / 100) * glide(u, START, CHANGE) : 0);

const ALL = 'Real color grading can use every color.';

export function gradingText(value: number, on: boolean) {
  if (!on) return `Without it, both pictures look the way the camera filmed them, with no special mood. ${ALL}`;
  const amount = pageValue(value, { unit: '%' });
  if (!value) return `At ${amount} strength, nothing changes: both pictures look the way the camera filmed them. ${ALL}`;
  return `One picture, two moods, at ${amount} strength: yellow feels warm, gray feels gloomy. ${ALL}`;
}

/** The scene with a color over all of it. The lines stay black, because the color only makes things darker. */
function graded(pen: Pen, color: string, amount: number) {
  const { c } = pen;
  c.fillStyle = LIGHT_GREY;
  c.fillRect(-400, 0, 800, 200);
  desert(pen);
  c.globalCompositeOperation = 'multiply';
  c.globalAlpha = amount;
  c.fillStyle = color;
  c.fillRect(-400, -300, 800, 600);
  c.globalAlpha = 1;
  c.globalCompositeOperation = 'source-over';
}

export const create: DemoModule['create'] = (canvas, options) =>
  timeline(canvas, options, {
    slow: 1,
    length: () => LENGTH,
    rest: () => LENGTH,
    say: gradingText,
    draw(pen, u, value, on) {
      const { W, H, px, small, label } = pen;
      const size = small ? 14 : 15, gap = small ? 20 : 28, w = (W - 24 - gap) / 2, h = w / 1.2, top = (H - h - 10 - size * px) / 2;
      const looks = [['warm', SUN], ['gloomy', GREY]] as const;
      looks.forEach(([name, color], i) => {
        const at = { x: 12 + i * (w + gap), y: top, w, h };
        view(pen, at, { x: 40, y: -24, wide: 160 }, (scene) => graded(scene, color, strength(u, value, on)));
        label(on && value ? name : 'as filmed', at.x + w / 2, top + h + 10 + size * px, { size, align: 'center' });
      });
    },
  });
