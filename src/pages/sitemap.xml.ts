import { pageAddress } from '../lib/address';
import { changeDates, newest } from '../lib/changed';
import { homePath } from '../lib/language';
import { loadSite, type Term } from '../lib/site';

export async function GET() {
  const dates = changeDates();
  const pages: [path: string, files: string[]][] = [];
  for (const [language, folder] of [['en', 'src/content'], ['pt-BR', 'src/content/pt-br']] as const) {
    const site = await loadSite(language);
    const [topics, terms] = [site.topics.filter((t) => !t.foreign), site.terms.filter((t) => !t.foreign)];
    /** A page changes with its text and with its figure. */
    const files = ({ id, data }: Term) => [`${folder}/terms/${id}.yaml`, ...(data.demo ? [`src/demos/${data.demo}.ts`] : [])];
    pages.push(
      [homePath(language), [`${folder}/topics.yaml`]],
      ...topics.map(({ id, href }): [string, string[]] => [href, terms.filter((t) => t.topic.id === id).flatMap(files)]),
      ...terms.map((term): [string, string[]] => [term.href, files(term)]),
    );
  }
  const urls = pages.map(([path, from]) => {
    const date = newest(dates, from);
    return `<url><loc>${pageAddress(path)}</loc>${date ? `<lastmod>${date}</lastmod>` : ''}</url>`;
  }).join('\n');
  return new Response(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`);
}
