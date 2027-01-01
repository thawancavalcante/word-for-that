import { drawFireball, drawHeart, drawSword, SWORDS } from './lib/game-design';
import { box, dot } from './lib/shapes';
import { clamp, GREY, INK, mix, SUN, timeline } from './lib/shared';
import type { DemoMeta, DemoModule } from './lib/types';

const STEP = 0.45, HOLD = 0.5; // seconds for each point, and at the end
const BRANCHES = 3, STEPS = 3, ALL = BRANCHES * STEPS;

interface Upgrade { branch: number; step: number }
/** What each point buys, in this order: a whole branch first, then a part of the second. */
export const ORDER: Upgrade[] = [[0, 0], [0, 1], [1, 0], [0, 2], [2, 0], [1, 1], [1, 2], [2, 1], [2, 2]].map(([branch, step]) => ({ branch: branch!, step: step! }));
/** What each point buys without the tree: the strongest first, with nothing before it. */
export const GREEDY: Upgrade[] = [2, 1, 0].flatMap((step) => [0, 1, 2].map((branch) => ({ branch, step })));

export const meta: DemoMeta = {
  alt: 'Nine upgrades in three branches: swords, hearts and fireballs. Lines join each upgrade to the next, and the ones that are bought light up.',
  replay: 'Replay',
  toggle: 'Skill tree',
};

const has = (list: Upgrade[], { branch, step }: Upgrade) => list.some((u) => u.branch === branch && u.step === step);

type State = 'bought' | 'open' | 'closed';
/** An upgrade is open when the one before it is bought. Without the tree, all are open. */
export function state(upgrade: Upgrade, bought: Upgrade[], on: boolean): State {
  if (has(bought, upgrade)) return 'bought';
  return !on || upgrade.step === 0 || has(bought, { ...upgrade, step: upgrade.step - 1 }) ? 'open' : 'closed';
}

export const count = (points: number, wanted: State) =>
  ORDER.filter((upgrade) => state(upgrade, ORDER.slice(0, points), true) === wanted).length;

export function treeText(points: number, on: boolean) {
  if (!on) {
    const start = `Without it, all ${ALL} upgrades are open from the start.`;
    if (points === 0) return `${start} With 0 points the player buys nothing.`;
    if (points === ALL) return `${start} The ${ALL} points buy them all, the strongest first.`;
    return `${start} The ${points} ${points === 1 ? 'point buys the strongest one' : `points buy the ${points} strongest`}, and the player skips the others.`;
  }
  const open = count(points, 'open'), closed = count(points, 'closed');
  if (points === 0) return `With 0 points nothing is bought. ${open} upgrades are open, and ${closed} are still closed.`;
  if (points === ALL) return `${points} points buy all ${ALL} upgrades, so there is nothing left to choose.`;
  const now = `${points} ${points === 1 ? 'point buys 1 upgrade' : `points buy ${points} upgrades`}.`;
  const next = `${open} more ${open === 1 ? 'is' : 'are'} open`;
  return `${now} ${next}${closed ? `, and ${closed} ${closed === 1 ? 'is' : 'are'} still closed` : ''}.`;
}

export const create: DemoModule['create'] = (canvas, options) => {
  const plan = (points: number, on: boolean) => (on ? ORDER : GREEDY).slice(0, points);
  const length = (points: number, on: boolean) => plan(points, on).length * STEP + HOLD;
  return timeline(canvas, options, {
    slow: 1,
    length,
    rest: length,
    say: treeText,
    draw(pen, u, points, on) {
      const { c, W, H, small, line, hero } = pen;
      const side = small ? 78 : 92, k = small ? 1.25 : 1.7;
      const root = { x: small ? 40 : 66, y: H / 2 };
      const at = ({ branch, step }: Upgrade) => ({
        x: mix(small ? 162 : 230, W - side / 2 - (small ? 16 : 30), step / (STEPS - 1)),
        y: H / 2 + (branch - 1) * (small ? 104 : 124),
      });
      const buys = plan(points, on), done = Math.floor(u / STEP + 1e-6);
      const bought = buys.slice(0, done), next = buys[done];
      /** Both ends of the line that leads to an upgrade. */
      const link = (upgrade: Upgrade) => {
        const to = at(upgrade), from = upgrade.step ? at({ ...upgrade, step: upgrade.step - 1 }) : null;
        const start = from ? { x: from.x + side / 2, y: from.y } : { x: root.x + 34 * k, y: root.y };
        return [start, { x: to.x - side / 2, y: to.y }] as const;
      };

      if (on) {
        for (const upgrade of [...ORDER].reverse()) { // so that the bought ones are on top
          const [a, b] = link(upgrade), now = state(upgrade, bought, on);
          line([[a.x, a.y], [b.x, b.y]], now === 'bought' ? SUN : now === 'open' ? INK : GREY, now === 'bought' ? 4 : 2, now === 'closed' ? [3, 7] : []);
        }
      }
      hero(root.x, root.y + 27 * k, 0, 0, true, INK, 0, k);
      for (const upgrade of ORDER) {
        const { x, y } = at(upgrade), now = state(upgrade, bought, on), color = now === 'closed' ? GREY : INK;
        const square = { x: x - side / 2, y: y - side / 2, w: side, h: side };
        box(pen, square, now === 'bought' && on ? SUN : '#fff', color, now === 'bought' ? 5 : 2.4, 14);
        const size = (upgrade.step + 1) / STEPS;
        if (upgrade.branch === 0) {
          const half = (SWORDS[upgrade.step]!.long - 3) / 2 * Math.SQRT1_2; // from the hand to the middle of the sword
          drawSword(c, x - half, y + half, -Math.PI / 4, upgrade.step, { color });
        } else if (upgrade.branch === 1) drawHeart(c, x, y, side * mix(0.08, 0.28, size), { color });
        else {
          const r = side * mix(0.05, 0.18, size);
          drawFireball(c, x + r * 0.8, y, r, { color });
        }
      }
      // The point on its way to the next upgrade.
      if (on && next) {
        const [a, b] = link(next), way = clamp((u / STEP) % 1);
        dot(pen, mix(a.x, b.x, way), mix(a.y, b.y, way), 9, INK);
        dot(pen, mix(a.x, b.x, way), mix(a.y, b.y, way), 6.5, SUN);
      }
    },
  });
};
