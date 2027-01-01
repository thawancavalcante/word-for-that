import { pageAddress } from '../lib/address';
import { changeDates, newest } from '../lib/changed';
import { loadSite, type Term } from '../lib/site';

export async function GET() {
  const { topics, terms } = await loadSite();
  const dates = changeDates();
  /** A page changes with its text and with its figure. */
  const files = ({ id, data }: Term) => [`src/content/terms/${id}.yaml`, ...(data.demo ? [`src/demos/${data.demo}.ts`] : [])];
  const pages: [path: string, files: string[]][] = [
    ['/', ['src/content/topics.yaml']],
    ...topics.map(({ id }): [string, string[]] => [`/${id}`, terms.filter((t) => t.topic.id === id).flatMap(files)]),
    ...terms.map((term): [string, string[]] => [term.href, files(term)]),
  ];
  const urls = pages.map(([path, from]) => {
    const date = newest(dates, from);
    return `<url><loc>${pageAddress(path)}</loc>${date ? `<lastmod>${date}</lastmod>` : ''}</url>`;
  }).join('\n');
  return new Response(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`);
}
