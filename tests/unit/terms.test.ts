import { expect, test } from 'vitest';
import { attackText } from '../../src/demos/attack';
import { pitchText } from '../../src/demos/pitch-variation';
import { riserText } from '../../src/demos/riser';
import { bloomText, washes } from '../../src/demos/bloom';
import { compressionText } from '../../src/demos/compression';
import { replayText } from '../../src/demos/coyote-time';
import { searches, searchText } from '../../src/demos/debounce';
import { deEsserText } from '../../src/demos/de-esser';
import { curveText, leaves } from '../../src/demos/difficulty-curve';
import { echoText } from '../../src/demos/echo';
import { eqText } from '../../src/demos/eq';
import { filterText } from '../../src/demos/low-pass-filter';
import { gateText } from '../../src/demos/noise-gate';
import { normalizationText } from '../../src/demos/normalization';
import { takesDanger } from '../../src/demos/risk-and-reward';
import type { Control } from '../../src/lib/schema';
import { findTerm, topicWords } from '../../src/lib/topic';
import { terms, topics } from './content';

/** The numbers of a text that have the unit of the control. For a plain count, every number. */
function suggested(text: string, { unit }: Control) {
  const after = { none: '', '%': '%', '°': '°' }[unit as string] ?? ` ${unit}\\b`;
  return [...text.matchAll(new RegExp(`(−?\\d[\\d,]*(?:\\.\\d+)?)${after}`, 'g'))].map((m) => Number(m[1]!.replaceAll(',', '').replace('−', '-')));
}

/** The figures that judge a value, and when they call it good. */
const good: Record<string, (value: number) => boolean> = {
  attack: (v) => attackText(v, true).includes('softly'),
  bloom: (v) => v > 0 && !washes(v) && bloomText(v, true).includes('soft light'),
  compression: (v) => compressionText(v, true).includes('closer now'),
  debounce: (v) => searches(v, true).length === 1 && searchText(v, true).startsWith('One search'),
  'de-esser': (v) => deEsserText(v, true).includes('fits into'),
  'difficulty-curve': (v) => !leaves(v, true) && curveText(v, true).includes('No level is too hard or too easy.'),
  'coyote-time': (v) => replayText(v, true).includes('catches it'),
  echo: (v) => echoText(v, true).includes('on its own'),
  eq: (v) => eqText(v, true).includes('equally well'),
  'low-pass-filter': (v) => v > 0 && !filterText(v, true).includes('too muffled'),
  'noise-gate': (v) => gateText(v, true).includes('pass.'),
  normalization: (v) => normalizationText(v, true).includes('equally loud'),
  'pitch-variation': (v) => pitchText(v, true).includes('the same feet'),
  riser: (v) => riserText(v, true).includes('something is coming'),
  'risk-and-reward': (v) => takesDanger(v, true),
};

for (const { id, data: { control, adjust, demo } } of terms) {
  if (!control || !adjust) continue;
  test(`${id}: the tips name values that the control has and the figure calls good`, () => {
    for (const tip of adjust) {
      for (const value of suggested(tip, control)) { // a tip may have no number
        const steps = (value - control.min) / control.step;
        expect(value, tip).toBeGreaterThanOrEqual(control.min);
        expect(value, tip).toBeLessThanOrEqual(control.max);
        expect(Math.abs(steps - Math.round(steps)), `${tip} is not on a step`).toBeLessThan(1e-6);
        expect(good[demo!]?.(value) ?? true, `the figure calls ${value} wrong: ${tip}`).toBe(true);
      }
    }
  });
}

test('the numbers of a tip are found by the unit of the control', () => {
  const found = (tip: string, unit: Control['unit']) => suggested(tip, { unit } as Control);
  expect(found('Ask for a longer one, like 1,200 ms.', 'ms')).toEqual([1200]);
  expect(found('Ask for the sound to start earlier, like 1.2 s before.', 's')).toEqual([1.2]);
  expect(found('Ask for 5% or 10% per level.', '%')).toEqual([5, 10]);
  expect(found('Ask for fewer, like 20.', 'none')).toEqual([20]);
  expect(found('Ask for a lower level, like −45 dB.', 'dB')).toEqual([-45]);
  expect(found('Ask for a bigger angle, like 30°.', '°')).toEqual([30]);
  expect(found('Ask for a shorter one.', 'ms')).toEqual([]);
});

test('every figure that judges a value belongs to a term', () => {
  for (const demo of Object.keys(good)) expect(terms.some(({ data }) => data.demo === demo && data.control), demo).toBe(true);
});

test('every name of topics.yaml has a term file', () => {
  expect(topics.flatMap((topic) => topicWords(terms, topic).missing.map((name) => `${topic.id}: ${name}`))).toEqual([]);
});

test('the 24 terms of the entry page say how to change it later', () => {
  const first = topics.flatMap((topic) => topic.first.map((name) => findTerm(terms, name, topic.id)!));
  expect(first).toHaveLength(24);
  expect(first.filter(({ data }) => !data.adjust).map(({ id }) => id)).toEqual([]);
});
