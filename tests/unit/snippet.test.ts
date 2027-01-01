import { expect, test } from 'vitest';
import { asJson, LONGEST, termSnippet, topicSnippet } from '../../src/lib/snippet';
import { newest, readLog } from '../../src/lib/changed';
import { terms, topics } from './content';

test('the text for a search starts with the definition, and goes on with what a person would say', () => {
  const t = { definition: 'The jump still counts.', says: ['I fall at the edge.', 'The jump feels unfair.'] };
  expect(termSnippet(t)).toBe('The jump still counts. You might say: “I fall at the edge.” “The jump feels unfair.”');
  expect(termSnippet({ ...t, says: [t.says[0]!, 'x'.repeat(LONGEST)] })).toBe('The jump still counts. You might say: “I fall at the edge.”');
  expect(termSnippet({ ...t, says: ['x'.repeat(LONGEST)] })).toBe(t.definition);
});

test('the text of every word and topic is its own, is not too short, and fits', () => {
  const texts = [...terms.map(({ data }) => termSnippet(data)), ...topics.map((topic) => topicSnippet(topic, topic.sections.flatMap((s) => s.terms)))];
  expect(new Set(texts).size).toBe(texts.length);
  expect(texts.filter((text) => text.length < 70 || text.length > LONGEST)).toEqual([]);
});

test('data for search engines cannot close its own script', () => {
  expect(asJson({ name: '</script><b>' })).not.toContain('<');
  expect(JSON.parse(asJson({ name: '</script>' }))).toEqual({ name: '</script>' });
});

test('the date of a file is the one of its last commit', () => {
  const dates = readLog('@2027-03-02\n\na.yaml\nb.yaml\n@2027-01-01\n\na.yaml\nc.yaml\n');
  expect(Object.fromEntries(dates)).toEqual({ 'a.yaml': '2027-03-02', 'b.yaml': '2027-03-02', 'c.yaml': '2027-01-01' });
  expect(newest(dates, ['c.yaml', 'b.yaml', 'new.yaml'])).toBe('2027-03-02');
  expect(newest(dates, ['new.yaml'])).toBeUndefined();
});
