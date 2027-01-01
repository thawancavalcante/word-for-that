import { arrow } from './lib/arrow';
import { drawEnemy } from './lib/game-dev';
import { box, type Box } from './lib/shapes';
import { clamp, drawHero, INK, mix, SUN, timeline } from './lib/shared';
import type { DemoMeta, DemoModule } from './lib/types';

type Mode = 'patrol' | 'chase' | 'return';
/** Places, as parts of the width: where the guard walks up and down, where he comes back from, and where the coyote stops. */
export const POST = { left: 0.66, right: 0.86 };
const FROM = 0.4, STOP = 0.34;
const BACK = 1.1, WALK = 1.9, CHASE = 0.75; // seconds of each mode
const SEEN = BACK + WALK, END = SEEN + CHASE;
const AWAY = 0.17; // how far the coyote has run when the figure stops

export const meta: DemoMeta = {
  alt: 'A guard walks back to his place, patrols there, sees the coyote and chases it. Below, three boxes with arrows between them: patrol, chase and return. Only the box of his mode is yellow. Without a state machine, patrol and chase are both on, and the guard stands still between two directions.',
  replay: 'Replay',
  toggle: 'State machine',
};

/** Where the guard and the coyote are at a moment, which way they look (1 is right), and the mode of the guard. */
export function scene(t: number): { mode: Mode; guard: number; looks: 1 | -1; coyote: number; flees: boolean } {
  const { left, right } = POST, coyote = mix(-0.1, STOP, clamp((t - BACK - 0.7) / (SEEN - BACK - 0.7)));
  if (t < BACK) return { mode: 'return', guard: mix(FROM, left, t / BACK), looks: 1, coyote, flees: false };
  if (t < SEEN) { // one time to the right end and back
    const k = (t - BACK) / WALK;
    return { mode: 'patrol', guard: mix(left, right, 1 - Math.abs(2 * k - 1)), looks: k < 0.5 ? 1 : -1, coyote, flees: false };
  }
  const k = clamp((t - SEEN) / CHASE);
  return { mode: 'chase', guard: mix(left, left - 0.2, k), looks: -1, coyote: STOP - AWAY * k, flees: true };
}

const stateText = (on: boolean) => (on
  ? 'The guard is in one mode at a time, the yellow one. Only the arrows can switch it: when he sees the coyote, he goes from patrol to chase.'
  : 'Without it, patrol and chase can both be on. The guard wants to go both ways, so he stays where he is.');

export const create: DemoModule['create'] = (canvas, options) =>
  timeline(canvas, options, {
    slow: 1,
    length: (_value, on) => (on ? END : 1.2) + 0.1,
    rest: (_value, on) => (on ? END : 1.2),
    say: (_value, on) => stateText(on),
    draw(pen, u, _value, on) {
      const { c, W, H, px, small, label, ground } = pen;
      const now = Math.min(u, END), { mode, guard, looks, coyote, flees } = scene(now);
      const k = small ? 1.15 : 1.5, floor = small ? 92 : 112;

      ground(floor);
      const shake = on ? 0 : Math.sin(Math.min(u, 1.2) / 1.2 * Math.PI * 6) * 5;
      const gx = on ? guard * W : W * 0.6 + shake;
      c.save();
      c.translate(gx, floor);
      c.scale(on ? -looks : 1, 1); // the enemy of the lib looks left
      drawEnemy(pen, 0, 0, k);
      c.restore();
      const hx = on ? coyote * W : W * 0.2;
      drawHero(c, { x: hx, y: floor, vx: on ? 300 : 0, vy: 0, on: true }, INK, { t: now, dir: flees ? -1 : 1, scale: k });
      if (!on) for (const [side, wish] of [[-1, 'chase'], [1, 'patrol']] as const) {
        const x = gx + side * 30 * k, y = floor - 14 * k;
        arrow(pen, [[x, y], [x + side * 46, y]], INK, { width: 3 });
        label(wish, x, y - 9 - 8 * px, { align: side < 0 ? 'right' : 'left' });
      }

      // The modes. Patrol and chase above, return below.
      const w = on ? 20 + 50 * px : 30 + 72 * px, h = 16 + 15 * px, side = small ? 12 : 60, top = floor + (small ? 36 : 50), low = H - h - 14;
      const at: Record<Mode, Box> = {
        patrol: { x: side, y: top, w, h }, chase: { x: W - side - w, y: top, w, h }, return: { x: (W - w) / 2, y: low, w, h },
      };
      const active = (name: Mode) => (on ? name === mode : name !== 'return');
      for (const name of ['patrol', 'chase', 'return'] as const) {
        const b = at[name];
        box(pen, b, on && active(name) ? SUN : '#fff', INK, active(name) ? 4.5 : 2, 8);
        label(on ? name : `${name}: ${active(name) ? 'on' : 'off'}`, b.x + w / 2, b.y + h / 2 + 5 * px, { align: 'center' });
      }
      if (!on) return;
      const pw = at.patrol.x + w / 2, cx = at.chase.x + w / 2, my = top + h / 2, ly = low + h / 2;
      const taken = mode === 'chase' ? SUN : INK; // the arrow that the guard has just used
      arrow(pen, [[side + w + 8, my], [at.chase.x - 9, my]], taken, { width: taken === SUN ? 4 : 2 });
      arrow(pen, [[cx, top + h + 8], [cx, ly], [at.return.x + w + 9, ly]], INK);
      arrow(pen, [[at.return.x - 8, ly], [pw, ly], [pw, top + h + 9]], INK);
      label('sees the coyote', W / 2 - 6 * px, my - 7 - 8 * px, { align: 'center' });
      label('loses the coyote', cx - 10, (top + h + ly) / 2 + 5 * px, { align: 'right' });
      label('is back', pw + 10, (top + h + ly) / 2 + 5 * px);
    },
  });
