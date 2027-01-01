import { clamp, GREY, INK, SUN, timeline, type Pen } from './lib/shared';
import type { DemoMeta, DemoModule } from './lib/types';
import { view, waiting } from './lib/video';

export const SECONDS = 2.5; // the whole figure, left to right
export const JUMP = { from: 0.5, to: 1.4 };
const FAR = 120, HIGH = 34; // the size of the jump, in units of the coyote

export const meta: DemoMeta = {
  alt: 'Two pictures of one jump. Shot 1, from far, ends when the coyote is in the air. Shot 2, from close, goes on from the same point until the coyote lands. Below, a line cuts the path of the jump in the middle.',
  replay: 'Replay',
  toggle: 'Cut on action',
};

/** When shot two begins: early in the jump, or when he stands still again. */
export const cutAt = (on: boolean) => (on ? JUMP.from + (JUMP.to - JUMP.from) * 0.38 : JUMP.to + 0.35);

/** The part of the jump that is done at second s, from 0 to 1. */
export const done = (s: number) => clamp((s - JUMP.from) / (JUMP.to - JUMP.from));

/** Where he is at second s. Both shots show the same jump. */
export function pose(s: number) {
  const k = done(s);
  return { x: k * FAR, y: -4 * HIGH * k * (1 - k), vy: k < 0.5 ? -1 : 1, on: k === 0 || k === 1 };
}

const cutOnActionText = (on: boolean) =>
  on
    ? 'The cut comes while the coyote is in the air, and shot 2 goes on from the same point. You follow the jump, not the cut.'
    : 'Without it, the cut waits until the coyote stands still. Nothing moves, so everybody sees the picture change.';

/** The jump from second `from` to second s: a pale coyote where it starts, his path, and where he is now. */
function jump({ line, hero }: Pen, from: number, s: number) {
  line([[-300, 0], [400, 0]], INK);
  for (const [x, y] of [[-60, 13], [-12, 22], [40, 11], [84, 20], [128, 12], [176, 21]] as const) line([[x, y], [x + 13, y]], INK, 1.6);
  const a = pose(from), b = pose(s);
  if (a.x !== b.x) {
    line(Array.from({ length: 25 }, (_, i) => pose(from + ((s - from) * i) / 24)).map(({ x, y }) => [x, y - 18] as [number, number]), INK, 2, [2, 7]);
    hero(a.x, a.y, 0, a.vy, a.on, GREY);
  }
  hero(b.x, b.y, 0, b.vy, b.on, INK);
}

export const create: DemoModule['create'] = (canvas, options) =>
  timeline(canvas, options, {
    slow: 1,
    length: () => SECONDS,
    rest: () => SECONDS,
    say: (_, on) => cutOnActionText(on),
    draw(pen, u, _, on, moving) {
      const { W, H, px, small, line, label, hero } = pen;
      const size = small ? 14 : 15, text = 8 + size * px, gap = small ? 16 : 24, cut = cutAt(on);
      const w = (W - 24 - gap) / 2, h = w / 1.5, tall = small ? 62 : 80;
      const top = (H - h - 2 * text - 16 - tall) / 2, one = { x: 12, y: top, w, h }, two = { ...one, x: W - 12 - w };
      view(pen, one, { x: 60, y: -62, wide: 290 }, (p) => jump(p, 0, Math.min(u, cut)));
      if (u < cut) waiting(pen, two);
      else view(pen, two, { x: on ? 82 : 100, y: -40, wide: 146 }, (p) => jump(p, cut, u));
      label('shot 1: far', 12 + w / 2, top + h + text, { size, align: 'center' });
      label('shot 2: close', two.x + w / 2, top + h + text, { size, align: 'center' });

      // The whole jump, from left to right in time.
      const x = (s: number) => 12 + (s / SECONDS) * (W - 24), floor = top + h + text + 16 + tall, scale = tall / 84;
      const feet = (s: number) => floor + pose(s).y * scale;
      line([[12, floor], [W - 12, floor]], INK);
      line(Array.from({ length: 31 }, (_, i) => JUMP.from + ((JUMP.to - JUMP.from) * i) / 30).map((s) => [x(s), feet(s) - 18 * scale] as [number, number]), INK, 2, [2, 7]);
      for (const s of [0.2, 0.62, 1.12, 2.15]) hero(x(s), feet(s), 0, pose(s).vy, pose(s).on, INK, 0, scale);
      if (moving) line([[x(u), floor - tall], [x(u), floor]], INK, 2);
      line([[x(cut), floor - tall], [x(cut), floor + 5]], on ? SUN : GREY, on ? 5 : 3);
      label('cut', x(cut), floor + text, { size, align: 'center' });
    },
  });
