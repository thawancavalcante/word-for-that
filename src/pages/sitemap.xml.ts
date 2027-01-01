import { pageAddress } from '../lib/address';
import { loadSite } from '../lib/site';

export async function GET() {
  const { topics, terms } = await loadSite();
  const paths = ['/', ...topics.map(({ id }) => `/${id}`), ...terms.map(({ href }) => href)];
  const urls = paths.map((path) => `<url><loc>${pageAddress(path)}</loc></url>`).join('\n');
  return new Response(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`);
}
