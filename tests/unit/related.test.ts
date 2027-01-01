import { expect, test } from 'vitest';
import { termSchema } from '../../src/lib/schema';
import { seeAlso } from '../../src/lib/topic';
import { terms } from './content';

const term = (id: string, more: object) => ({ id, data: termSchema.parse({ name: id, kind: 'noun', definition: `About ${id}.`, says: ['One.', 'Two.'], prompt: 'Do it.', watch: [{ title: 'x', text: 'y' }], ...more }) });

test('"See also" shows the definition of the term itself, and the text of the file only without a page', () => {
  const here = term('ui/a', { related: [{ name: 'Modal', text: 'An old text.' }, { name: 'dialog' }, { name: 'Onboarding', text: 'First steps.' }] });
  const modal = term('ui/modal', { name: 'Modal', aliases: ['dialog'] });
  expect(seeAlso([here, modal], here)).toEqual([
    { name: 'Modal', page: modal, text: 'About ui/modal.' },
    { name: 'dialog', page: modal, text: 'About ui/modal.' },
    { name: 'Onboarding', page: undefined, text: 'First steps.' },
  ]);
});
test('some terms link to others', () => expect(terms.some((t) => seeAlso(terms, t).some(({ page }) => page))).toBe(true));
