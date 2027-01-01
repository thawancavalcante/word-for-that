import { expect, test } from 'vitest';
import type { TermFile } from '../../src/lib/check';
import type { TopicData } from '../../src/lib/schema';
import { findTerm, topicWords } from '../../src/lib/topic';

const file = (id: string, name: string) => ({ id, data: { name, aliases: [] as string[] } }) as TermFile;
const topic = {
  id: 'game-dev',
  sections: [{ name: 'Movement', terms: ['Dash', 'Coyote time'] }, { name: 'Camera', terms: ['Field of view'] }, { name: 'Hits', terms: ['Hit stop'] }],
} as TopicData;

test('terms follow the sections, a file in no section comes last, and an empty section is left out', () => {
  const { count, sections, missing } = topicWords(
    [file('game-dev/a', 'Zoom'), file('game-dev/b', 'Coyote-time'), file('game-dev/c', 'Dash'), file('game-dev/d', 'Hit stop'), file('ui/a', 'Field of view')],
    topic,
  );
  expect(count).toBe(4);
  expect(sections.map((s) => [s.name, ...s.terms.map((t) => t.data.name)])).toEqual([['Movement', 'Dash', 'Coyote-time'], ['Hits', 'Hit stop'], ['More', 'Zoom']]);
  expect(missing).toEqual(['Field of view']);
});

test('without a file outside the sections there is no "More"', () => {
  expect(topicWords([file('game-dev/a', 'Dash')], topic).sections.map((s) => s.name)).toEqual(['Movement']);
});

test('a term of the same topic wins over the same name in another topic', () => {
  const terms = [file('animation/timing', 'Timing'), file('sound/timing', 'Timing')];
  expect(findTerm(terms, 'timing', 'sound')?.id).toBe('sound/timing');
  expect(findTerm(terms, 'timing', 'ui')?.id).toBe('animation/timing');
});
