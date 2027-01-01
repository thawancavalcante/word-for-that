import { pageValue } from '../lib/prompt';
import { drawEnemy } from './lib/game-dev';
import { box } from './lib/shapes';
import { glide, GREY, INK, LIGHT_GREY, SUN, timeline, ZONE } from './lib/shared';
import type { DemoMeta, DemoModule } from './lib/types';

const SECONDS = 0.8; // until the slice is open
const NARROW_VIEW = 24; // degrees: the slice when nobody chose one
const WIDE = 100; // degrees: from here, things near the edges look stretched
export const ENEMIES = [-42.5, -20, 20, 42.5]; // degrees from straight ahead
const FAR = 0.7, SIZE = 0.0041; // how far away they are, and their scale, as parts of the radius of the world

export const meta: DemoMeta = {
  alt: 'Seen from above: a camera, and the slice of the world that it sees. The coyote is straight ahead, with two enemies on each side. What is inside the slice is black, the rest is gray. A bigger angle opens the slice, and more enemies are inside.',
  replay: 'Replay',
};

/** The angle that is drawn at second u: in the replay, the slice opens up to the value of the control. */
export const angleAt = (u: number, degrees: number, on: boolean) => (on ? degrees : NARROW_VIEW) * glide(u, 0, SECONDS);

/** How many enemies are completely inside the slice, and how many are cut by its edge. */
export function seen(degrees: number) {
  let whole = 0, cut = 0;
  for (const angle of ENEMIES) {
    const a = (Math.abs(angle) * Math.PI) / 180;
    const half = (Math.hypot(22 * Math.cos(a), 16.5 * Math.sin(a)) * SIZE * 180) / FAR / Math.PI; // half of its width, in degrees
    if (Math.abs(angle) + half <= degrees / 2) whole++;
    else if (Math.abs(angle) - half < degrees / 2) cut++;
  }
  return { whole, cut };
}

export function viewText(degrees: number, on: boolean) {
  const all = ENEMIES.length;
  if (!on) return `If nobody chooses the angle, the view can be too narrow, like looking through a pipe. Here, all ${all} enemies are outside.`;
  const { whole, cut } = seen(degrees), start = `The number is an angle. At ${pageValue(degrees, { unit: '°' })}, the camera sees`;
  const what = whole === all ? `all ${all} enemies` : [whole && `${whole} of the ${all} enemies`, cut && `only a part of ${whole ? 'the others' : `${cut} enemies`}`].filter(Boolean).join(' and ');
  return `${start} ${what}.${degrees > WIDE ? ' In the game, things near the edges look stretched.' : ''}`;
}

export const create: DemoModule['create'] = (canvas, options) =>
  timeline(canvas, options, {
    slow: 1,
    length: () => SECONDS + 0.2,
    rest: () => SECONDS,
    say: viewText,
    draw(pen, u, value, on) {
      const { c, W, H, px, line, label, hero } = pen;
      const x = W / 2, y = H - 36 - 20 * px, r = Math.min(W / 2 - 14, y - 14), k = r * SIZE;
      const drawn = angleAt(u, value, on), half = (drawn * Math.PI) / 360, up = -Math.PI / 2;
      const slice = () => { c.beginPath(); c.moveTo(x, y); c.arc(x, y, r, up - half, up + half); c.closePath(); };
      const things = (color: string) => {
        for (const angle of ENEMIES) {
          const a = (angle * Math.PI) / 180;
          drawEnemy(pen, x + Math.sin(a) * r * FAR, y - Math.cos(a) * r * FAR + 16.5 * k, k, 0, false, color);
        }
        hero(x, y - r * FAR + 23 * k, 0, 0, true, color, 0, k);
      };

      // The world around the camera: a half circle. All of it is grey, and what the camera sees is drawn again in black.
      c.beginPath();
      c.arc(x, y, r, Math.PI, 0);
      c.closePath();
      c.strokeStyle = LIGHT_GREY;
      c.lineWidth = 2;
      c.stroke();
      things(GREY);
      c.save();
      slice();
      c.clip();
      c.fillStyle = '#fff';
      c.fill();
      c.fillStyle = on ? ZONE : '#fff';
      c.fill();
      things(INK);
      c.restore();
      const edge = Array.from({ length: 41 }, (_, i): [number, number] => {
        const a = up - half + (i / 40) * 2 * half;
        return [x + Math.cos(a) * r, y + Math.sin(a) * r];
      });
      line([[x, y], ...edge, [x, y]], on ? SUN : INK, 2.6);

      label('seen from above', 12, 10 + 13 * px);
      box(pen, { x: x - 13, y: y + 2, w: 26, h: 20 }, INK, INK, 2, 3); // the camera, from above
      line([[x - 8, y - 3], [x + 8, y - 3]], INK, 5);
      label(on ? `camera: ${pageValue(Math.round(drawn), { unit: '°' })}` : 'camera', x, y + 27 + 14 * px, { align: 'center' });
    },
  });
