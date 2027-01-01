import { searchTerms } from '../lib/search';
import { loadSite } from '../lib/site';

/** The words of the search, in one file that the search box gets when someone is about to use it. */
export const GET = async () => Response.json(searchTerms((await loadSite()).terms));
