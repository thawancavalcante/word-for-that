import { drawCoin } from './lib/game-design';
import { flag, spikes } from './lib/shapes';
import { clamp, hop, INK, mix, timeline } from './lib/shared';
import type { DemoMeta, DemoModule } from './lib/types';

export const SAFE = 4; // coins on the safe path
const HOPS = 3;
const GO = 0.35, ARRIVE = 2.75, END = 3.5; // seconds: he leaves, he arrives, the play ends

export const meta: DemoMeta = {
  alt: 'Two paths from the same start to the same flag. The safe one below has four coins. The one above goes over spikes and has more.',
  replay: 'Replay',
};

/** Coins on the dangerous path. Without the effect there is no such path. */
export const dangerCoins = (value: number, on: boolean) => (on ? SAFE + Math.round((SAFE * value) / 100) : 0);

export function riskText(value: number, on: boolean) {
  if (!on) return `Without it, there is only the safe path with ${SAFE} coins, so there is nothing to choose.`;
  const coins = dangerCoins(value, on);
  if (!value) return `The dangerous path has ${coins} coins, 0% more than the safe one. Nobody has a reason to take it.`;
  return `The dangerous path has ${coins} coins, ${value}% more than the safe one. Now there is a reason to take it.`;
}

/** He takes the dangerous path only when it pays more. */
export const takesDanger = (value: number, on: boolean) => dangerCoins(value, on) > SAFE;

interface Spot { x: number; y: number; air: number } // air: 1 going up, -1 coming down, 0 on the ground

/** The ground of the figure, and where the coyote is on it. Both paths share the start and the end. */
export function plan(W: number, H: number, small: boolean) {
  const start = W * 0.075, ledge = W * 0.15, slab = W * (small ? 0.25 : 0.28);
  const middle = H * 0.61, high = H * 0.42, low = H * 0.86, jump = 44;
  const path = (level: number): [number, number][] =>
    [[0, middle], [ledge, middle], [slab, level], [W - slab, level], [W - ledge, middle], [W, middle]];
  const stride = (W - 2 * slab) / HOPS;
  /** The way along a path, k from 0 (start) to 1 (flag). */
  const at = (k: number, danger: boolean): Spot => {
    const x = mix(start, W - start - (small ? 26 : 38), clamp(k)), level = danger ? high : low;
    if (x <= ledge || x >= W - ledge) return { x, y: middle, air: 0 };
    if (x < slab) return { x, y: mix(middle, level, (x - ledge) / (slab - ledge)), air: 0 };
    if (x > W - slab) return { x, y: mix(level, middle, (x - W + slab) / (slab - ledge)), air: 0 };
    if (!danger) return { x, y: level, air: 0 };
    const f = ((x - slab) / stride) % 1;
    return { x, y: level - jump * hop(f), air: f < 0.5 ? 1 : -1 };
  };
  const gap = (W - 2 * slab) / dangerCoins(200, true);
  /** A centered row. The distance is the same on both paths, so the longer row is the bigger prize. The extra coins are marked. */
  const coins = (count: number, danger: boolean) =>
    Array.from({ length: count }, (_, i) => ({
      x: W / 2 + (i - (count - 1) / 2) * gap, y: danger ? high - 46 : low - 23, marked: i >= SAFE,
    }));
  const spikes = Array.from({ length: HOPS }, (_, i) => slab + (i + 0.5) * stride);
  return { start, middle, high, low, stride, path, at, coins, spikes, r: small ? 7.8 : 10 };
}

export const create: DemoModule['create'] = (canvas, options) =>
  timeline(canvas, options, {
    slow: 1,
    length: () => END,
    rest: () => 0,
    say: riskText,
    draw(pen, u, value, on) {
      const { c, W, H, px, small, line, label, hero } = pen;
      const p = plan(W, H, small), size = small ? 14 : 15;
      const k = clamp((u - GO) / (ARRIVE - GO));
      const danger = takesDanger(value, on), now = p.at(k, danger);
      const taken = (x: number, path: boolean) => path === danger && x <= now.x + 8;

      line(p.path(p.low), INK, 2);
      p.coins(SAFE, false).forEach(({ x, y }) => { if (!taken(x, false)) drawCoin(c, x, y, p.r); });
      label(`safe: ${SAFE} coins`, W / 2, p.low + 12 + size * px, { size, align: 'center' });

      if (on) {
        line(p.path(p.high), INK, 2);
        for (const middle of p.spikes) spikes(pen, middle, p.high, p.stride * 0.56, 17);
        const count = dangerCoins(value, on);
        p.coins(count, true).forEach(({ x, y, marked }) => { if (!taken(x, true)) drawCoin(c, x, y, p.r, { marked }); });
        label(`dangerous: ${count} coins`, W / 2, 10 + size * px, { size, align: 'center' });
      }

      // The flag, at the end of both paths.
      flag(pen, W - p.start + 6, p.middle, 66, 24);

      const moving = k > 0 && k < 1;
      hero(now.x, now.y, moving ? 250 : 0, -now.air * 100, !now.air, INK, u * 0.8, small ? 0.95 : 1.15);
    },
  });
