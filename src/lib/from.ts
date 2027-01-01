import { createHash } from 'node:crypto';
import type { TermData } from './schema';

// tools/translations.mjs reads this file with Node alone, so it cannot import another file of the site.
type Texts = Omit<TermData, 'aliases' | 'search' | 'related'> & Partial<Pick<TermData, 'aliases' | 'search' | 'related'>>;

/** A short hash of the English texts of a word. A translation keeps the one it was made from, so a later change shows. */
export function textHash({ name, aliases = [], definition, says, search = [], prompt, code, control, adjust, watch, origin, related = [] }: Texts) {
  const texts = [name, aliases, definition, says, search, prompt, control?.label, adjust, watch.map((w) => [w.title, w.text]), origin, related.map((r) => [r.name, r.text]), ...(code ? [code.without, code.with] : [])];
  return createHash('sha256').update(JSON.stringify(texts)).digest('hex').slice(0, 8);
}
