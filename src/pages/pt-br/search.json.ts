import { searchTerms } from '../../lib/search';
import { loadSite } from '../../lib/site';

/** The words of the search in Portuguese. Those without a translation are there by their name. */
export const GET = async () => Response.json(searchTerms((await loadSite('pt-BR')).terms));
