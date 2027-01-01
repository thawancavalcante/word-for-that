import { expect, test } from 'vitest';
import { ANSWERS, replies, talkText } from '../../src/demos/branching-dialogue';
import { buffText, DRINK, LASTS, strength } from '../../src/demos/buff';
import { cooldownText, END, left, PRESSES, uses } from '../../src/demos/cooldown';
import { coins, DAYS, NEW, pile, sinkText, START, taken } from '../../src/demos/currency-sink';
import { bout, moment, rows } from '../../src/demos/core-loop';
import { borders, challenge, curveText, DOT, layout, leaves, LEVELS, side, stop } from '../../src/demos/difficulty-curve';
import { beats, BEST, picks, players, strategyText } from '../../src/demos/dominant-strategy';
import { CHESTS, dropText, hasSword, swords } from '../../src/demos/drop-rate';
import { dynamicText, rounds } from '../../src/demos/dynamic-difficulty';
import { BANG, burning, emergentText, LANDS, TUFTS } from '../../src/demos/emergent-gameplay';
import { flowText, jump, minutes, PLAY, shown, WALLS } from '../../src/demos/flow';
import { map, trip, tripTime, way } from '../../src/demos/gating';
import { climb, climbTime } from '../../src/demos/lib/game-design';
import { deathText, levels as columns } from '../../src/demos/permadeath';
import { LUCKY, MOST, pityText, unlucky } from '../../src/demos/pity-system';
import { has, progressText } from '../../src/demos/progression';
import { dangerCoins, plan, riskText, SAFE, takesDanger } from '../../src/demos/risk-and-reward';
import { bandText, gap, LAPS, meters } from '../../src/demos/rubber-banding';
import { count, GREEDY, ORDER, state, treeText } from '../../src/demos/skill-tree';
import { blocks, lead, ROUNDS, snowballText } from '../../src/demos/snowballing';
import { getsAway, moves, telegraphText } from '../../src/demos/telegraphing';

const levels = Array.from({ length: LEVELS }, (_, i) => i);

test('each level is harder by the chosen part, with an easier one after each big one', () => {
  for (const value of [5, 10, 30]) {
    const factor = levels.slice(1).map((i) => Math.exp(challenge(i, value, true) - challenge(i - 1, value, true)));
    factor.forEach((f, i) => {
      const easier = i + 2 === 5 || i + 2 === 9;
      expect(f, `level ${i + 2} at ${value}%`).toBeCloseTo(easier ? 1 / (1 + value / 100) : 1 + value / 100);
    });
  }
});
test('without the difficulty curve, and at 0%, every level is the same', () => {
  for (const i of levels) for (const y of [challenge(i, 0, true), challenge(i, 10, false)]) expect(y).toBeCloseTo(0);
});
test('5% to 15% stay in the good zone, and other values leave it', () => {
  const out = (value: number, on = true) => { const o = leaves(value, on); return o && `${o.side} at ${o.level}`; };
  expect([0, 5, 10, 15, 20, 25, 30].map((v) => out(v))).toEqual([
    'too easy at 3', undefined, undefined, undefined, 'too hard at 8', 'too hard at 7', 'too hard at 4',
  ]);
  expect(out(10, false)).toBe('too easy at 3');
});
// The figure from 320 px (1.61 units per pixel) to the widest page.
const sizes = [[460, 340, 1.61, true], [460, 340, 1.07, true], [640, 400, 1.49, false], [640, 400, 0.7, false]] as const;
test('up to the level the text names, every dot is clearly on its side of the borders', () => {
  for (const [W, H, px, small] of sizes) {
    const { y } = layout(W, H, px, small);
    for (const value of [0, 5, 10, 15, 20, 25, 30]) {
      for (let i = 0; i < (leaves(value, true)?.level ?? LEVELS); i++) {
        const at = y(challenge(i, value, true)), { hard, easy } = borders(i);
        expect(Math.min(Math.abs(at - y(hard)), Math.abs(at - y(easy))), `level ${i + 1} at ${value}%, ${W} by ${px}`).toBeGreaterThan(DOT + 3);
      }
    }
  }
});
test('when it is too easy he ends below the good zone, whole', () => {
  expect([0, 10, 20, 30].map((v) => stop(v, true) + 1)).toEqual([10, 10, 8, 4]);
  for (const [W, H, px, small] of sizes) {
    const { x, y, hero } = layout(W, H, px, small), last = LEVELS - 1;
    const tail = last - (25 * hero) / (x(1) - x(0));
    expect(y(0) - 46 * hero - y(borders(last).easy), 'ears').toBeGreaterThan(5);
    expect(y(0) - 27 * hero - y(borders(tail).easy), 'tail').toBeGreaterThan(5);
  }
});
test('the borders rise in step and stay as far apart', () => {
  for (const i of levels) expect(borders(i).hard - borders(i).easy).toBeCloseTo(borders(0).hard - borders(0).easy);
  expect(borders(9).easy).toBeGreaterThan(borders(0).easy);
});
test('the text says "from this level on" only when no later level is back inside', () => {
  for (const value of [0, 5, 10, 15, 20, 25, 30]) {
    const out = leaves(value, true);
    const later = out ? levels.slice(out.level - 1).map((i) => side(i, value, true)) : [];
    expect(curveText(value, true).includes('From level'), `${value}%`).toBe(!!out && later.every((s) => s === out.side));
  }
});
test('the label "too easy" is clear of the axis below it and of the flat line above it', () => {
  for (const [W, H, px, small] of sizes) {
    const { floor, y, text, easyLabel } = layout(W, H, px, small);
    expect(floor - (easyLabel + 0.22 * text * px), 'axis').toBeGreaterThan(3);
    expect(easyLabel - 0.74 * text * px - (y(0) + DOT), 'flat line').toBeGreaterThan(3);
  }
});
test('the difficulty text says where the challenge leaves the borders', () => {
  expect(curveText(10, true)).toBe('Levels get 10% harder, with an easier one after each big one. No level is too hard or too easy.');
  expect(curveText(20, true)).toBe('Levels get 20% harder, with an easier one after each big one. Level 8 is too hard, and players give up.');
  expect(curveText(25, true)).toBe('Levels get 25% harder, with an easier one after each big one. From level 7 on, the game is too hard, and players give up.');
  expect(curveText(30, true)).toBe('Levels get 30% harder, with an easier one after each big one. Level 4 is too hard, and players give up.');
  expect(curveText(0, true)).toBe('At 0% every level is equally hard. From level 3 on, the game is too easy, and players get bored.');
  expect(curveText(10, false)).toBe('Without it, every level is equally hard. From level 3 on, the game is too easy, and players get bored.');
});

test('the dangerous path has the safe coins plus the chosen part', () => {
  expect([0, 50, 100, 150, 200].map((v) => dangerCoins(v, true))).toEqual([4, 6, 8, 10, 12]);
  expect(dangerCoins(100, false)).toBe(0);
});
test('he takes the dangerous path only when it has more coins', () => {
  expect([0, 50, 200].map((v) => takesDanger(v, true))).toEqual([false, true, true]);
  expect(takesDanger(100, false)).toBe(false);
});
test('the risk text counts the coins of the figure', () => {
  expect(riskText(100, true)).toBe('The dangerous path has 8 coins, 100% more than the safe one. Now there is a reason to take it.');
  expect(riskText(0, true)).toBe('The dangerous path has 4 coins, 0% more than the safe one. Nobody has a reason to take it.');
  expect(riskText(100, false)).toBe('Without it, there is only the safe path with 4 coins, so there is nothing to choose.');
});
for (const [W, H, small] of [[640, 400, false], [460, 340, true]] as const) {
  const p = plan(W, H, small);
  test(`both paths share start and end, and he clears the spikes, at ${W}`, () => {
    for (const k of [0, 1]) expect(p.at(k, true)).toEqual(p.at(k, false));
    for (let k = 0; k <= 1; k += 0.002) {
      const { x, y } = p.at(k, true);
      if (p.spikes.some((s) => Math.abs(s - x) < p.stride * 0.28)) expect(p.high - y, `at ${x}`).toBeGreaterThan(17);
    }
  });
  test(`twelve coins fit without touching at ${W}`, () => {
    const row = p.coins(12, true);
    row.slice(1).forEach(({ x }, i) => expect(x - row[i]!.x).toBeGreaterThan(p.r * 2 + 2));
  });
  test(`only the extra coins are marked at ${W}`, () => {
    expect(p.coins(SAFE, false).some((coin) => coin.marked)).toBe(false);
    for (const value of [0, 50, 100, 150, 200]) {
      const marked = p.coins(dangerCoins(value, true), true).map((coin) => coin.marked);
      expect(marked).toEqual(marked.map((_, i) => i >= 4));
    }
  });
}

const seconds = Array.from({ length: 600 }, (_, i) => i / 100);
const loop = seconds.map((u) => moment(u, true));
test('coins come only while he gets them, and go when the sword gets better', () => {
  loop.slice(1).forEach((m, i) => {
    const before = loop[i]!;
    if (m.coins > before.coins) expect(m.step).toBe(1);
    if (m.coins < before.coins) expect([m.step, m.coins, m.sword]).toEqual([2, 0, before.sword + 1]);
    if (m.sword > before.sword) expect(before.coins).toBe(3);
  });
  expect([...new Set(loop.map((m) => m.sword))]).toEqual([0, 1, 2]);
});
test('two rounds, and it ends on the way from the coins to the next upgrade', () => {
  expect(loop.map((m) => m.step).filter((s, i, all) => s !== all[i - 1])).toEqual([0, 1, 2, 0, 1, 2, 0, 1]);
  expect(loop.at(-1)).toMatchObject({ step: 1, act: 1, sword: 2, coins: 3 });
  expect(loop.at(-1)!.travel).toBeCloseTo(0.5);
});
test('each sword reaches the enemy, and the enemy is hit only then', () => {
  for (const sword of [0, 1, 2]) {
    expect(bout(0, sword).hit).toBe(0);
    expect(bout(1, sword).hit).toBeCloseTo(1);
    for (let swing = 0; swing <= 1; swing += 0.05) {
      const { tip, hit } = bout(swing, sword);
      if (hit > 0) expect(tip).toBeGreaterThan(58 - 22);
    }
  }
});
test('without the loop the coins only pile up and the sword stays the same', () => {
  const off = seconds.map((u) => moment(u, false));
  off.forEach((m, i) => expect(m.coins).toBeGreaterThanOrEqual(off[i - 1]?.coins ?? 0));
  expect(off.at(-1)!.coins).toBe(12);
  expect(off.every((m) => m.sword === 0 && m.travel === 0)).toBe(true);
});
test('the pile has room for every coin', () => {
  for (const coins of [3, 6, 9, 12]) expect(rows(coins).reduce((a, b) => a + b)).toBe(coins);
});

test('a press works only when the wait after the last use is over', () => {
  expect(uses(4, true)).toEqual([0, 5.2, 10.4]);
  expect(uses(10, true)).toEqual([0, 10.4]);
  for (const all of [uses(0, true), uses(4, false)]) expect(all).toEqual(PRESSES);
});
test('at every value the icon is seen ready before the next use, and that is the first press that can work', () => {
  for (const wait of [2, 4, 6, 8, 10]) {
    uses(wait, true).slice(1).forEach((s, i) => {
      const ready = s - uses(wait, true)[i]! - wait;
      expect(ready, `${wait} s`).toBeGreaterThan(0.35);
      expect(ready, `${wait} s`).toBeLessThan(1.3);
      expect(left(s - 0.05, wait, true)).toBe(0);
    });
  }
});
test('the icon counts from the whole wait down to zero', () => {
  expect([0, 1, 3.5, 4, 5].map((u) => left(u, 4, true))).toEqual([4, 3, 0.5, 0, 0]);
  for (let u = 0; u <= END; u += 0.5) for (const none of [left(u, 0, true), left(u, 4, false)]) expect(none).toBe(0);
});
test('at every value the still is in the middle of a wait', () => {
  for (const wait of [2, 4, 6, 8, 10]) {
    expect(left(END, wait, true)).toBeGreaterThan(0);
    expect(left(END, wait, true)).toBeLessThan(wait);
  }
});
test('the cooldown text counts the presses of the figure', () => {
  expect(cooldownText(4, true)).toBe('Each use empties the icon, and it takes 4 s to fill again. Only 3 of 10 presses work. Shown 3 times faster.');
  expect(cooldownText(0, true)).toBe('At 0 s there is no wait: all 10 presses work, and nobody needs another power. Shown 3 times faster.');
  expect(cooldownText(4, false)).toBe('Without it, all 10 presses work, and nobody needs another power. Shown 3 times faster.');
});

test('each point buys a new upgrade that is open at that moment', () => {
  expect(new Set(ORDER.map(({ branch, step }) => `${branch}-${step}`)).size).toBe(9);
  ORDER.forEach((upgrade, i) => expect(state(upgrade, ORDER.slice(0, i), true), `point ${i + 1}`).toBe('open'));
});
test('without the skill tree the strongest upgrades are open from the start', () => {
  for (const upgrade of GREEDY.slice(0, 3)) {
    expect(state(upgrade, [], false)).toBe('open');
    expect(state(upgrade, [], true)).toBe('closed');
  }
});
test('without the skill tree each point still buys one upgrade, never a weaker one before a stronger one', () => {
  expect(new Set(GREEDY.map(({ branch, step }) => `${branch}-${step}`)).size).toBe(9);
  GREEDY.slice(1).forEach(({ step }, i) => expect(step).toBeLessThanOrEqual(GREEDY[i]!.step));
  expect(treeText(4, false)).toBe('Without it, all 9 upgrades are open from the start. The 4 points buy the 4 strongest, and the player skips the others.');
  expect(treeText(1, false)).toContain('The 1 point buys the strongest one, and the player skips the others.');
  expect(treeText(0, false)).toContain('With 0 points the player buys nothing.');
  expect(treeText(9, false)).toContain('The 9 points buy them all, the strongest first.');
});
test('the skill tree text counts the upgrades of the figure', () => {
  for (let points = 0; points <= 9; points++) {
    expect(count(points, 'bought')).toBe(points);
    expect(count(points, 'bought') + count(points, 'open') + count(points, 'closed')).toBe(9);
  }
  expect(treeText(0, true)).toBe('With 0 points nothing is bought. 3 upgrades are open, and 6 are still closed.');
  expect(treeText(1, true)).toBe('1 point buys 1 upgrade. 3 more are open, and 5 are still closed.');
  expect(treeText(4, true)).toBe('4 points buy 4 upgrades. 2 more are open, and 3 are still closed.');
  expect(treeText(7, true)).toBe('7 points buy 7 upgrades. 1 more is open, and 1 is still closed.');
  expect(treeText(8, true)).toBe('8 points buy 8 upgrades. 1 more is open.');
  expect(treeText(9, true)).toBe('9 points buy all 9 upgrades, so there is nothing left to choose.');
});

test('a climb stands on every step in order and ends on the last one', () => {
  const steps = [{ x: 0, y: 100 }, { x: 50, y: 60 }, { x: 100, y: 90 }];
  const seen = Array.from({ length: 101 }, (_, n) => climb(steps, (n / 100) * climbTime(3)));
  expect([...new Set(seen.filter((p) => p.on).map((p) => p.x))]).toEqual([0, 50, 100]);
  expect(seen.at(-1)).toMatchObject({ i: 2, x: 100, y: 90, on: true });
  seen.slice(1).forEach((p, n) => expect(p.x).toBeGreaterThanOrEqual(seen[n]!.x));
});

test('the buff works only for its seconds, and then he is as strong as before', () => {
  expect([0, DRINK - 0.1, DRINK, DRINK + LASTS - 0.1, DRINK + LASTS, 18].map((u) => strength(u, 50, true))).toEqual([1, 1, 1.5, 1.5, 1, 1]);
  for (const u of [0, 10, 18]) for (const none of [strength(u, 0, true), strength(u, 50, false)]) expect(none).toBe(1);
});
test('the buff text says how much and how long', () => {
  expect(buffText(50, true)).toBe('The drink makes the coyote 50% stronger for 10 s. Then it is back to normal. Shown 5 times faster.');
  expect(buffText(0, true)).toBe('At 0% the drink changes nothing, and the coyote hits as hard as before. Shown 5 times faster.');
  expect(buffText(50, false)).toBe('Without it, the drink changes nothing, and the coyote hits as hard as before. Shown 5 times faster.');
});

test('after a death the new one starts at the level that the text says', () => {
  for (const on of [true, false]) {
    const [dies, next] = [columns(on)[3], columns(on)[4]];
    expect(deathText(on)).toContain(`dies at level ${dies}`);
    expect(deathText(on)).toContain(on ? `starts at level ${next}` : `comes back at level ${next}`);
  }
});

test('each level adds one thing and keeps the others, and without progression nothing is added', () => {
  for (const level of [2, 3, 4]) {
    expect(has(level, true).slice(0, -1)).toEqual(has(level - 1, true));
    expect(has(level, false)).toEqual(has(1, false));
  }
  for (const thing of has(4, true)) expect(progressText(true)).toContain(thing);
});

for (const small of [false, true]) {
  const m = map(small);
  const crosses = (on: boolean) => {
    const all = Array.from({ length: 400 }, (_, n) => trip((n / 399) * tripTime(small, on), small, on));
    return all.find(({ path }) => path.at(-1)![0] > m.wall)!;
  };
  test(`he passes the door only after he has the key, ${small ? 'small' : 'wide'} map`, () => {
    expect(crosses(true).done).toBe(3);
    expect(crosses(true).path).toContainEqual(m.key);
    expect(crosses(false).path).not.toContainEqual(m.key);
  });
  test(`his way goes through the openings, not through walls, ${small ? 'small' : 'wide'} map`, () => {
    for (const on of [true, false]) for (const part of way(small, on)) part.slice(1).forEach(([x, y], i) => {
      const [fx, fy] = part[i]!;
      if ((fy - m.floor) * (y - m.floor) < 0) expect(x > m.gap[0] && x < m.gap[1]).toBe(true);
      if ((fx - m.wall) * (x - m.wall) < 0) expect(y > m.door[0] && y < m.door[1]).toBe(true);
    });
  });
}

test('a higher drop rate always gives more swords, and never exactly the promised number', () => {
  const counts = [0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50].map((value) => ({ value, n: swords(value) }));
  counts.slice(1).forEach(({ value, n }, i) => {
    expect(n, `${value}%`).toBeGreaterThan(counts[i]!.n);
    expect(n, `${value}%`).not.toBe(value);
    expect(Math.abs(n - value), `${value}%`).toBeLessThan(5);
  });
  expect(swords(0)).toBe(0);
});
test('at 10% the first ten chests are empty, and without a drop rate every chest has the sword', () => {
  expect(Array.from({ length: 10 }, (_, i) => hasSword(i, 10, true))).not.toContain(true);
  expect(Array.from({ length: CHESTS }, (_, i) => hasSword(i, 10, false))).not.toContain(false);
});
test('the drop rate text has the chance and the number of swords in the figure', () => {
  expect(dropText(10, true)).toBe('Each chest has a 10% chance of a sword. Here 12 of 100 have one. The next 100 can have more or fewer.');
});

test('the coyote gets away only when the warning is long enough, and the text agrees', () => {
  for (let ms = 0; ms <= 900; ms += 100) {
    expect(getsAway(ms, true), `${ms} ms`).toBe(ms >= 400);
    expect(moves(ms / 1000, ms, true).away === 1, `${ms} ms, at the hit`).toBe(ms >= 400);
    expect(telegraphText(ms, true).includes('in time') || telegraphText(ms, true).includes('long before'), `${ms} ms`).toBe(ms >= 400);
  }
  expect(getsAway(900, false)).toBe(false);
});
test('the sword lands at the end of the warning and is up before it', () => {
  for (const ms of [100, 300, 600, 900]) {
    expect(moves(ms / 1000, ms, true).down).toBe(1);
    expect(moves(ms / 1000 - 0.06, ms, true).down).toBeCloseTo(0);
  }
  expect(moves(0.6 - 0.1, 600, true).up).toBe(1);
  for (let s = -0.4; s < 0.5; s += 0.05) expect(moves(s, 600, false).up, 'no warning').toBe(0);
});

test('the clock runs on only at the wall that is just right', () => {
  expect(WALLS.map(({ right }) => Math.round(minutes(PLAY, right)))).toEqual([10, 50, 10]);
  expect(shown(false).map(({ name }) => name)).toEqual(['too easy', 'too hard']);
  expect(flowText(true)).toContain('50 minutes');
  expect(flowText(false)).not.toContain('50');
});
test('he never jumps through a wall, and the still is above the one that is just right', () => {
  for (const { high, right } of WALLS) {
    for (let u = 0; u <= PLAY; u += 0.02) {
      const { side, up } = jump(u, high, right);
      if (Math.abs(side) < 0.1) expect(up, `${high} at ${u}`).toBeGreaterThan(high);
    }
  }
  expect(jump(PLAY, 0.85, true).up).toBeCloseTo(1);
});

test('the hearts he has left decide the next round, only with dynamic difficulty', () => {
  expect(rounds(true)).toEqual([{ balls: 3, left: 3 }, { balls: 4, left: 3 }, { balls: 5, left: 1 }, { balls: 3, left: 3 }]);
  expect(rounds(false)).toEqual([{ balls: 3, left: 3 }, { balls: 4, left: 3 }, { balls: 5, left: 1 }, { balls: 6, left: 0 }]);
  expect(dynamicText(true)).toContain('In round 3 the coyote loses 2 hearts, so round 4 has 2 fewer fireballs.');
});

test('with a dominant strategy all the players end at one weapon, and without it each keeps three', () => {
  expect(picks(0, true)).toEqual([3, 3, 3]);
  expect(picks(9, true)).toEqual([0, 9, 0]);
  expect(picks(9, false)).toEqual([3, 3, 3]);
  expect(strategyText(true)).toContain('all 9 players');
});
test('no two players end in the same place', () => {
  for (const on of [true, false]) expect(new Set(players(on).map(({ to, newSeat }) => `${to} ${newSeat}`)).size).toBe(9);
});
test('only the dominant weapon is never beaten', () => {
  const beaten = (on: boolean) => new Set(beats(on).map(([, loser]) => loser));
  expect([...beaten(true)].sort()).toEqual([0, 2]);
  expect(beaten(true).has(BEST)).toBe(false);
  expect(beaten(false).size).toBe(3);
});

test('the fire reaches the bomb only over all of the grass, and only with both rules', () => {
  expect(burning(LANDS - 0.01, true)).toEqual({ tufts: 0, bang: false });
  expect(burning(LANDS, true)).toEqual({ tufts: 1, bang: false });
  expect(burning(BANG - 0.01, true)).toEqual({ tufts: TUFTS, bang: false });
  expect(burning(BANG, true)).toEqual({ tufts: TUFTS, bang: true });
  expect(burning(99, false)).toEqual({ tufts: 0, bang: false });
  expect(emergentText(true)).toContain('two rules');
});

test('the sure win is on the try of the control, after one empty chest less, and the text says so', () => {
  for (let limit = 4; limit <= 20; limit += 2) {
    const finds = unlucky(limit, true);
    expect(finds.indexOf(true) + 1, `limit ${limit}`).toBe(limit);
    expect(finds.filter((sword) => !sword)).toHaveLength(limit - 1);
    expect(pityText(limit, true)).toContain(`${limit - 1} empty chests, so try ${limit} is a sure win`);
    expect(LUCKY, 'the lucky one never needs the sure win').toBeLessThan(limit);
  }
  expect(unlucky(10, false)).toEqual(Array(MOST).fill(false));
});

test('the coins that come in are the ones that stay and the ones that leave', () => {
  for (let value = 0; value <= 100; value += 10) {
    expect(taken(value, true)).toBe(value / 10);
    for (let day = 1; day <= DAYS; day++) {
      const { here, gone, done } = pile(day, 99, value, true);
      expect({ here, gone, done }).toEqual({ here: coins(day, value, true), gone: value / 10, done: true });
      expect(here + gone).toBe(coins(day - 1, value, true) + NEW);
    }
  }
  expect(coins(DAYS, 100, true)).toBe(START);
  expect(coins(DAYS, 70, false)).toBe(40);
});
test('the text of the currency sink has the coins and the price of the figure', () => {
  expect(sinkText(70, true)).toBe('Repairs take 70% of new coins out of the game: 7 of 10 each day. Coins keep more value: on day 3 a sword costs 19, not 40.');
  expect(sinkText(0, true)).toContain('from 10 to 40 in 3 days');
  expect(sinkText(100, true)).toContain('still costs 10');
});

test('rubber banding closes the gap a little less in each lap, and never puts the one behind in front', () => {
  for (let value = 10; value < 100; value += 10) {
    const gaps = [1, 2, 3].map((lap) => gap(lap, value, true)), closed = [gaps[0]! - gaps[1]!, gaps[1]! - gaps[2]!];
    expect(closed[0], `${value}%`).toBeCloseTo((40 * value) / 100);
    expect(closed[1]).toBeLessThan(closed[0]!);
    expect(gaps[2]).toBeGreaterThan(0);
    expect(bandText(value, true)).toContain(`only ${meters(gaps[2]!)} after lap 3`);
  }
  expect(gap(2, 100, true)).toBe(0);
  expect([gap(LAPS, 0, true), gap(LAPS, 40, false)]).toEqual([40, 40]);
  expect(bandText(40, true), 'the help starts after the first lap').toMatch(/^From lap 2, the help closes 40% of the gap in each lap\./);
});

test('the lead grows faster in each round with snowballing, and stays the same without it', () => {
  for (let value = 10; value <= 50; value += 10) {
    const leads = [0, 1, 2, 3, 4].map((round) => lead(round, value, true)), steps = leads.slice(1).map((now, i) => now - leads[i]!);
    steps.forEach((step, i) => expect(step, `${value}%, round ${i + 1}`).toBeGreaterThan(i ? steps[i - 1]! : 0));
    expect(blocks(value, true)[2]! / blocks(value, true)[1]!).toBeCloseTo(1 + value / 100);
  }
  expect([lead(ROUNDS, 0, true), lead(ROUNDS, 20, false)]).toEqual([10, 10]);
  expect(snowballText(20, true)).toContain('grows from 10 coins to 34.');
});

test('each answer has its own reply only with branching dialogue, and the line names both answers', () => {
  expect(new Set(replies(true)).size).toBe(ANSWERS.length);
  expect(new Set(replies(false)).size).toBe(1);
  for (const answer of ANSWERS) expect(talkText(true)).toContain(`“${answer.replace('.', '').replace('A ', 'A\u00a0')}”`);
});
