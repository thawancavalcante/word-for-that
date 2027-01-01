import { pageValue } from '../lib/prompt';
import { box, type Box } from './lib/shapes';
import { clamp, glide, INK, mix, timeline, type Pen } from './lib/shared';
import { timeStrip } from './lib/time';
import type { DemoMeta, DemoModule } from './lib/types';
import { desert, house, view } from './lib/video';

export const SECONDS = 4; // the strip, left to right
export const CUT = 2; // the middle of the change
const BACK = 0.7; // seconds to go back to the middle, where the still is
const PICTURES = 6; // small pictures on the strip

export const meta: DemoMeta = {
  alt: 'A big picture shows two shots at once, both pale: the face of the coyote and a house. Below it, six small pictures go from the face to the house, and a mark shows how long both are visible.',
  replay: 'Replay',
};

/** When both shots are visible. Without the effect, the change takes no time. */
export const both = (seconds: number, on: boolean) => (on ? { from: CUT - seconds / 2, to: CUT + seconds / 2 } : { from: CUT, to: CUT });

/** How much of shot two is in the picture at second s, from 0 to 1. The rest is shot one. */
export function share(s: number, seconds: number, on: boolean) {
  const { from, to } = both(seconds, on);
  return to > from ? clamp((s - from) / (to - from)) : s < CUT ? 0 : 1;
}

/** The second of the strip that the big picture shows. */
export const momentAt = (u: number) => (u <= SECONDS ? u : mix(SECONDS, CUT, glide(u, SECONDS, BACK)));

/** The seconds of the small pictures: the middle of the part of the strip below each one. */
export const MOMENTS = Array.from({ length: PICTURES }, (_, i) => ((i + 0.5) * SECONDS) / PICTURES);

function dissolveText(seconds: number, on: boolean) {
  if (!on) return 'Without it, the picture changes at once. The face is gone, and the house is there.';
  const time = pageValue(seconds, { unit: 's' });
  if (seconds < 1) return `Both shots are visible for only ${time}. It feels almost like a plain cut.`;
  const start = `For ${time} you see both shots: the face fades out while the house fades in.`;
  return seconds > 2 ? `${start} That is slow.` : start;
}

/** Both shots in one picture. `two` is how much of it is shot two. */
function mixed(pen: Pen, at: Box, two: number) {
  const { c } = pen;
  view(pen, at, { x: 9, y: -32, wide: 68 }, desert);
  c.globalAlpha = two;
  view(pen, at, { x: 0, y: -40, wide: 190 }, (scene) => {
    scene.line([[-200, 0], [200, 0]], INK);
    house(scene, -40, true);
  });
  c.globalAlpha = 1;
  box(pen, at, 'transparent', INK, 2, 6); // the border does not fade
}

export const create: DemoModule['create'] = (canvas, options) =>
  timeline(canvas, options, {
    slow: 1,
    length: () => SECONDS + BACK,
    rest: () => SECONDS + BACK,
    say: dissolveText,
    draw(pen, u, value, on) {
      const { W, H, px, small, label } = pen;
      const size = small ? 14 : 15, x = (s: number) => mix(12, W - 12, s / SECONDS), now = momentAt(u);
      const names = H - 10, strip = names - 18 - size * px, w = (W - 24) / PICTURES, h = w * 0.58, top = strip - 20 - h;
      const high = top - 16 - 10, wide = high * 1.72;
      mixed(pen, { x: (W - wide) / 2, y: 10, w: wide, h: high }, share(now, value, on));
      MOMENTS.forEach((s) => mixed(pen, { x: x(s) - w / 2 + 3, y: top, w: w - 6, h }, share(s, value, on)));
      const { from, to } = both(value, on);
      timeStrip(pen, { x0: x(0), x1: x(SECONDS), y: strip, from: x(from), to: x(to), now: x(now) });
      label('shot 1', x(0), names, { size });
      label(on ? 'both' : 'cut', x(CUT), names, { size, align: 'center' });
      label('shot 2', x(SECONDS), names, { size, align: 'right' });
    },
  });
