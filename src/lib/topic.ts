import type { TermFile } from './check';
import type { TopicData } from './schema';
import { plain } from './text';

/** The page of a term called `name`, when it exists. The same topic wins over the others. */
export function findTerm<T extends TermFile>(terms: T[], name: string, topic?: string) {
  const hits = terms.filter((t) => [t.data.name, ...t.data.aliases, ...(t.also ?? [])].some((n) => plain(n) === plain(name)));
  return hits.find((t) => t.id.startsWith(`${topic}/`)) ?? hits[0];
}

/** What "See also" shows. A term with a page is explained by its own definition, so the two can never differ. Its page in another language does not explain it here. */
export const seeAlso = <T extends TermFile>(terms: T[], { id, data }: TermFile) =>
  data.related.map(({ name, text = '' }) => {
    const page = findTerm(terms, name, id.split('/')[0]);
    return { name, page, text: page && !page.foreign ? page.data.definition : text };
  });

/** The terms of a topic by section, in the order of topics.yaml, and the names that have no file yet. Terms that no section names come last. */
export function topicWords<T extends TermFile>(terms: T[], topic: TopicData, more = 'More') {
  const own = terms.filter((t) => t.id.startsWith(`${topic.id}/`));
  const find = (name: string) => own.find((t) => plain(t.data.name) === plain(name));
  const named = topic.sections.map((s) => ({ name: s.name, terms: s.terms.flatMap((name) => find(name) ?? []) }));
  const rest = own.filter((t) => !named.some((s) => s.terms.includes(t)));
  return {
    count: own.length,
    sections: [...named, { name: more, terms: rest }].filter((s) => s.terms.length),
    missing: topic.sections.flatMap((s) => s.terms).filter((name) => !find(name)),
  };
}
