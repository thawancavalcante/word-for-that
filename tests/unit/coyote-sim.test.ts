import { describe, expect, test } from 'vitest';
import { LEVELS, RUN, scripted, Sim } from '../../src/demos/lib/coyote-sim';

describe.each(Object.entries(LEVELS))('%s level', (_, level) => {
  const edge = level.ground[0]!.x + level.ground[0]!.w;

  test('without the window, a jump 90 ms late falls', () => expect(scripted(level, 0, 90).ok).toBe(false));
  test('a 60 ms window is too short for it', () => expect(scripted(level, 60, 90).ok).toBe(false));
  test.each([100, 120, 200, 250])('a %i ms window catches it', (ms) => expect(scripted(level, ms, 90).ok).toBe(true));
  test.each([20, 60, 120, 180])('a 200 ms window catches a jump %i ms late', (late) => expect(scripted(level, 200, late).ok).toBe(true));
  test('later than the window falls', () => expect(scripted(level, 120, 140).ok).toBe(false));

  test('the drawn press is 90 ms past the edge', () => {
    const press = scripted(level, 120).press!;
    expect(Math.abs(((press.x - edge) / RUN) * 1000 - 90)).toBeLessThan(2);
  });
  test('no second jump in the air after a normal jump', () => {
    const sim = new Sim(level, 250);
    sim.step(0, true);
    for (let i = 0; i < 20; i++) {
      sim.step(0, i === 5);
      expect(sim.ev?.type).not.toBe('jump');
    }
  });
  test('the late jump works once per fall', () => {
    const sim = new Sim(level, 250);
    let jumps = 0;
    for (let i = 0; i < 300 && !sim.dead; i++) {
      sim.step(1, sim.off !== null || (sim.jumped && i % 5 === 0));
      if (sim.ev?.type === 'jump') jumps++;
      if (sim.on && jumps) break;
    }
    expect(jumps).toBe(1);
  });
});
