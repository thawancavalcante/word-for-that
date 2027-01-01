import { arrow } from './lib/arrow';
import { drawSword } from './lib/game-design';
import { drawEnemy } from './lib/game-dev';
import { box, dot } from './lib/shapes';
import { GREY, INK, SUN, timeline } from './lib/shared';
import { fitted } from './lib/text';
import type { DemoMeta, DemoModule } from './lib/types';

const QUESTION = 'Who are you?';
export const ANSWERS = ['A friend.', 'Your enemy.'];
const ASK = 0.7, CHOOSE = 1.5, REPLY = 2.2, AFTER = 2.9, END = 3.5; // the second at which each part appears, and the end

export const meta: DemoMeta = {
  alt: 'A guard asks the coyote who it is. Two answers lead to two paths: “A friend” opens the door, and “Your enemy” starts a fight. The coyote takes the first path, in yellow.',
  replay: 'Replay',
  toggle: 'Branching dialogue',
};

/** What the guard says to each answer. */
export const replies = (on: boolean) => (on ? ['Then come in.', 'Then we fight.'] : ['Go away.', 'Go away.']);

export const talkText = (on: boolean) => (on
  ? 'The guard asks, and the coyote can choose between two answers. “A\u00a0friend” opens the door. “Your enemy” would start a fight.'
  : 'Without it, the coyote can still choose an answer, but both get the same reply. The door stays closed.');

export const create: DemoModule['create'] = (canvas, options) => timeline(canvas, options, {
  slow: 1,
  length: () => END,
  rest: () => END,
  say: (_value, on) => talkText(on),
  draw(pen, u, _value, on) {
    const { c, W, H, px, small, line, label, hero } = pen;
    const k = small ? 1.05 : 1.3, tall = small ? 38 : 42, wide = small ? 182 : 226, floor = H - 10;
    const top = 8, scene = 56 * k + 12, step = (floor - scene - tall - top) / 2; // from one row of boxes to the next
    const columns = [W * 0.26, W * 0.74], middle = W / 2, chosen = u >= CHOOSE;
    const says = (text: string, x: number, row: number, { color = INK, taken = false } = {}) => {
      const y = top + row * step;
      box(pen, { x: x - wide / 2, y, w: wide, h: tall }, '#fff', taken && on ? SUN : color, taken ? 4.5 : 2, 12);
      const size = fitted(pen, text, small ? 14 : 15, wide - 20);
      label(text, x, y + tall / 2 + size * px * 0.36, { size, align: 'center' });
    };
    const way = (from: number, to: number, row: number, taken: boolean) => {
      const y = top + row * step;
      arrow(pen, [[from, y + tall + 4], [to, y + step - 9]], taken ? (on ? SUN : INK) : GREY, { width: taken ? 3 : 2, head: 9 });
    };
    const door = (x: number, open: boolean) => {
      const w = 42 * k, h = 56 * k;
      box(pen, { x: x - w / 2, y: floor - h, w, h }, '#fff', INK, 2.4);
      if (!open) return dot(pen, x + w * 0.3, floor - h * 0.45, 3, INK);
      c.beginPath(); // the door itself, turned to the left
      for (const [dx, dy] of [[0, 0], [-w * 0.55, 8], [-w * 0.55, h + 6], [0, h]] as const) c.lineTo(x - w / 2 + dx, Math.min(floor, floor - h + dy));
      c.closePath();
      c.lineWidth = 2.4;
      c.strokeStyle = INK;
      c.stroke();
    };

    line([[0, floor], [W, floor]], INK);
    says(QUESTION, middle, 0);
    drawEnemy(pen, middle - wide / 2 - 26 * k, top + tall, small ? 0.95 : 1.15);
    if (u >= ASK) {
      columns.forEach((x, i) => {
        way(middle + (x - middle) * 0.35, x, 0, chosen && i === 0);
        says(ANSWERS[i]!, x, 1, { color: chosen && i ? GREY : INK, taken: chosen && i === 0 });
      });
    }
    if (u >= REPLY) {
      replies(on).forEach((text, i) => {
        const x = on ? columns[i]! : middle;
        way(columns[i]!, on ? x : middle + (columns[i]! - middle) * 0.35, 1, i === 0);
        if (on || i === 0) says(text, x, 2, { color: on && i ? GREY : INK, taken: i === 0 });
      });
    }
    if (u < AFTER) return;
    if (!on) {
      door(middle + 46 * k, false);
      hero(middle - 30 * k, floor, 0, 0, true, INK, 0, k);
      return;
    }
    door(columns[0]!, true);
    hero(columns[0]! - 2, floor, 0, 0, true, INK, 0, k);
    const [, x] = columns as [number, number];
    drawSword(c, x - 26 * k, floor - 14 * k, -0.5, 0, { scale: k, color: GREY });
    hero(x - 42 * k, floor, 0, 0, true, GREY, 0, k);
    drawEnemy(pen, x + 46 * k, floor, k * 1.1, 0, false, GREY);
  },
});
