import { pageValue } from '../lib/prompt';
import { box } from './lib/shapes';
import { glide, GREY, INK, LIGHT_GREY, mix, SUN, thickness, timeline, type Pen } from './lib/shared';
import type { DemoMeta, DemoModule } from './lib/types';
import { house, view, type Camera } from './lib/video';

export const FRAME = 1.6; // width of the picture for a height of 1
const MOVE = 1.1; // seconds the camera takes
const HOLD = 0.4; // seconds before and after

export const meta: DemoMeta = {
  alt: 'A picture of the coyote in front of a house, where the ground and the house are slanted. Below it, the camera from behind: it leans to the right, and the angle is marked.',
  replay: 'Replay',
};

/** What the camera sees: the coyote at 0 and the house beside him. */
export const SCENE: Camera = { x: 32, y: -38, wide: 216 };

/** How far the camera leans at second u, in degrees. */
export function leanAt(u: number, degrees: number, on: boolean) {
  const k = glide(u, HOLD, MOVE);
  return on ? mix(0, degrees, k) : mix(degrees, 0, k);
}

function dutchText(degrees: number, on: boolean) {
  if (!on) return 'Without it, the camera is level. The ground is flat, the house stands straight, and the scene feels calm.';
  const start = `The camera leans ${pageValue(degrees, { unit: '°' })}, so the ground and the house look slanted.`;
  if (degrees < 15) return `${start} Such a small lean can look like a mistake.`;
  return `${start} ${degrees > 30 ? 'Such a strong lean makes you notice the camera first.' : 'The scene feels uneasy.'}`;
}

function scene(pen: Pen) {
  const { c, line, hero } = pen;
  c.fillStyle = LIGHT_GREY;
  c.fillRect(-400, 0, 800, 400);
  line([[-400, 0], [400, 0]], INK);
  house(pen, 38, true);
  hero(0, 0, 0, 0, true, INK);
}

/** The camera from behind. Its screen leans with it, and the world on the screen does not. */
function cameraBehind(pen: Pen, x: number, y: number, k: number, lean: number) {
  const { c } = pen;
  c.save();
  c.translate(x, y);
  c.rotate((lean * Math.PI) / 180);
  box(pen, { x: -17 * k, y: -36 * k, w: 34 * k, h: 14 * k }, '#fff', INK, 2, 4);
  box(pen, { x: -42 * k, y: -25 * k, w: 84 * k, h: 50 * k }, '#fff', INK, 2, 7);
  view(pen, { x: -30 * k, y: -18.5 * k, w: 60 * k, h: 37 * k }, { ...SCENE, lean }, scene);
  c.restore();
}

export const create: DemoModule['create'] = (canvas, options) =>
  timeline(canvas, options, {
    slow: 1,
    length: () => MOVE + 2 * HOLD,
    rest: () => MOVE + 2 * HOLD,
    say: dutchText,
    draw(pen, u, value, on) {
      const { c, W, H, px, small, line, label } = pen;
      const size = small ? 14 : 15, k = small ? 0.95 : 1.1, lean = leanAt(u, value, on), level = lean < 0.5;
      const x = W / 2, y = H - 62 * k, h = y - 56 * k - 10, w = h * FRAME;
      view(pen, { x: (W - w) / 2, y: 10, w, h }, { ...SCENE, lean }, scene);

      const long = 78 * k, a = (lean * Math.PI) / 180;
      line([[x - long, y], [x + long, y]], GREY, 1.6, [5, 6]); // level
      if (on && !level) {
        line([[x, y], [x + Math.cos(a) * long, y + Math.sin(a) * long]], SUN, 2.4);
        c.beginPath();
        c.arc(x, y, 62 * k, 0, a);
        c.strokeStyle = SUN;
        c.lineWidth = thickness(px, 5);
        c.stroke();
      }
      cameraBehind(pen, x, y, k, lean);
      const beside = x + long + 10;
      label(level ? 'level' : pageValue(Math.round(lean), { unit: '°' }), beside, y + 5 * px, { size });
      label('the camera', 12, y - 2 * px, { size });
      label('from behind', 12, y + 15 * px, { size });
    },
  });
