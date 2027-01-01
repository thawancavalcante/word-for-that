import { arrow } from './lib/arrow';
import { drawFireball, drawHeart } from './lib/game-design';
import { clamp, glide, GREY, INK, SUN, timeline } from './lib/shared';
import { readable, textWidth } from './lib/text';
import type { DemoMeta, DemoModule } from './lib/types';

const ROUNDS = 4, HEARTS = 3, FIRST = 3; // fireballs in round 1
const EACH = 1, HOLD = 0.3; // seconds for one round, and at the end

export const meta: DemoMeta = {
  alt: 'Four rounds. Fireballs fall on the coyote, and the hearts it has left decide if the next round has more fireballs or fewer.',
  replay: 'Replay',
  toggle: 'Dynamic difficulty',
};

/** Hearts he has left after a round: he can take 4 fireballs without losing one. */
const heartsLeft = (balls: number) => HEARTS - clamp((balls - 4) * 2, 0, HEARTS);

/** The fireballs and the hearts left of each round. With the effect on, the hearts decide the next round. */
export function rounds(on: boolean) {
  const all = [{ balls: FIRST, left: heartsLeft(FIRST) }];
  while (all.length < ROUNDS) {
    const { balls, left } = all.at(-1)!, next = balls + (on && left < HEARTS ? -2 : 1);
    all.push({ balls: next, left: heartsLeft(next) });
  }
  return all;
}

export const dynamicText = (on: boolean) => (on
  ? 'In round 3 the coyote loses 2 hearts, so round 4 has 2 fewer fireballs. After a round with no heart lost, the next one has 1 more.'
  : 'Without it, each round has 1 more fireball, even when the coyote is losing. In round 4 it loses all its hearts.');

export const create: DemoModule['create'] = (canvas, options) => {
  const length = () => ROUNDS * EACH + HOLD;
  return timeline(canvas, options, {
    slow: 1,
    length,
    rest: length,
    say: (_value, on) => dynamicText(on),
    draw(pen, u, _value, on) {
      const { c, W, H, px, small, line, label, hero } = pen;
      const size = readable(px, small ? 14 : 15), unit = size * px, k = small ? 0.95 : 1.3;
      const wide = W / ROUNDS, r = small ? 7 : 9, heart = small ? 9 : 12;
      const base = H - 12, hearts = base - unit - heart - 4, floor = hearts - heart - 14;
      const top = 10 + unit * 0.8, high = top - unit * 0.36; // the text of the change, and the arrow to it
      const lowest = floor - 46 * k - r - 8, gap = (lowest - top - r * 2.6 - 16) / 2;
      const all = rounds(on);
      all.forEach(({ balls, left }, i) => {
        const x = (i + 0.5) * wide, s = u - i * EACH;
        label(`round ${i + 1}`, x, base, { size, align: 'center' });
        if (s < 0) return;
        const falls = glide(s, 0.25, 0.4), over = s >= 0.65, out = over && left === 0;
        if (on && i > 0) { // what he did in the round before changes this one
          const change = balls - all[i - 1]!.balls, text = change > 0 ? `+${change}` : `\u2212${-change}`, edge = x - wide / 2;
          arrow(pen, [[edge - wide / 2 + heart * 4.7, hearts], [edge, hearts], [edge, high], [x - textWidth(pen, text, size) / 2 - 8, high]], SUN, { width: 3 });
          label(text, x, top, { size, align: 'center' });
        }
        for (let n = 0; n < balls; n++) {
          c.save();
          c.translate(x + (n % 2 ? 1 : -1) * r * 1.8, lowest - Math.floor(n / 2) * gap - (n % 2) * gap * 0.3 - (1 - falls) * H);
          c.rotate(Math.PI / 2);
          drawFireball(c, 0, 0, r);
          c.restore();
        }
        c.save();
        c.translate(x, floor);
        if (out) { // on his back
          c.translate(12 * k, -37 * k);
          c.rotate((-140 * Math.PI) / 180);
        }
        hero(0, 0, 0, 0, true, INK, 0, k);
        c.restore();
        for (let n = 0; n < HEARTS; n++) {
          const full = !over || n < left;
          drawHeart(c, x + (n - 1) * heart * 2.5, hearts, heart, { color: full ? INK : GREY, fill: full ? INK : '#fff' });
        }
      });
      line([[0, floor], [W, floor]], INK, 2);
    },
  });
};
