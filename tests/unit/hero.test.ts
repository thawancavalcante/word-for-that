import { expect, test } from 'vitest';
import { drawHero } from '../../src/demos/lib/shared';

/** How far below the ground (y = 0) each leg ends, with its round end: the legs are the first two lines. */
function feet(vx: number, options: { width?: number; scale?: number; t?: number }) {
  const ends: number[] = [];
  const c = new Proxy({} as Record<string, unknown>, {
    get: (own, key) => own[key as string] ?? ((...at: number[]) => { if (key === 'lineTo') ends.push(at[1]!); }),
  });
  drawHero(c as unknown as CanvasRenderingContext2D, { x: 0, y: 0, vx, vy: 0, on: true }, '#000', options);
  const { width = 1.8, scale = 1 } = options;
  return ends.slice(0, 2).map((y) => (y + width / 2) * scale);
}

test.each([[1.8, 1], [1.8, 1.7], [2.4, 1.7], [1.8, 2]])('he stands on the ground: line %s, scale %s', (width, scale) => {
  for (const y of feet(0, { width, scale })) expect(y).toBeCloseTo(0);
});
test('when he runs, one foot is always on the ground and none is below it', () => {
  for (let t = 0; t < 1; t += 0.02) expect(Math.max(...feet(300, { t, scale: 1.7 }))).toBeCloseTo(0);
});
