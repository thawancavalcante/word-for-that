import { existsSync, readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import config from '../../astro.config.mjs';
import { REPO_URL, SITE_URL } from '../../src/config';

const read = (file: string) => readFileSync(file, 'utf8');

test('the files that cannot import SITE_URL have the same address', () => {
  expect(config.site).toBe(SITE_URL);
  expect(read('public/robots.txt')).toContain(`\nSitemap: ${SITE_URL}/sitemap.xml\n`);
  const { routes } = JSON.parse(read('wrangler.jsonc').replace(/^\s*\/\/.*$/gm, '')); // it may have comments
  expect(routes).toEqual([{ pattern: new URL(SITE_URL).host, custom_domain: true }]);
});

test('every page has the security headers, and the files with a hash in their name stay in the cache', () => {
  const headers = Object.fromEntries(read('public/_headers').trim().split(/\n\n+/).map((block) => {
    const [path, ...lines] = block.split('\n');
    return [path, lines.map((line) => line.trim())];
  }));
  expect(headers['/*']).toEqual(expect.arrayContaining([
    'X-Content-Type-Options: nosniff', 'Referrer-Policy: strict-origin-when-cross-origin', "Content-Security-Policy: frame-ancestors 'none'",
  ]));
  // Without the line that starts with !, Cloudflare joins its own value to ours.
  expect(headers['/_astro/*']).toEqual(['! Cache-Control', 'Cache-Control: public, max-age=31536000, immutable']);
});

test('every link in the README goes to a page or a file that is there, and the words have the name of their page', () => {
  const links = [...read('README.md').matchAll(/\[([^\[\]]+)\]\(([^)\s]+)\)/g)].map(([, name, to]) => ({ name: name!, to: to! }));
  const words = links.filter(({ to }) => to.startsWith(`${SITE_URL}/`) && to.split('/').length === 5);
  expect(words.length).toBeGreaterThan(20);
  for (const { name, to } of words) expect(read(`src/content/terms${to.slice(SITE_URL.length)}.yaml`), to).toMatch(new RegExp(`^name: "?${name}"?\\r?$`, 'm'));
  const topics = links.filter(({ to }) => to.startsWith(`${SITE_URL}/`) && to.split('/').length === 4).map(({ to }) => to.split('/')[3]);
  expect(topics).toEqual(['pt-br', ...[...read('src/content/topics.yaml').matchAll(/^- id: (\S+)/gm)].map(([, id]) => id)]);
  for (const { to } of links.filter(({ to }) => !/^https?:/.test(to))) expect(existsSync(to), to).toBe(true);
});

test('the site is built with the whole history, or the sitemap has no dates', () => {
  const build = read('.github/workflows/deploy.yml').match(/^  build:[\s\S]*?(?=^  \w+:)/m)?.[0];
  expect(build).toContain('fetch-depth: 0');
});

test('the guides send people to the same repo as the site', () => {
  for (const file of ['CONTRIBUTING.md', 'CONTRIBUTING.pt-BR.md', '.github/ISSUE_TEMPLATE/config.yml']) {
    const repos = [...read(file).matchAll(/https:\/\/github\.com\/[\w-]+\/word-for-that/g)].map(([repo]) => repo);
    expect(new Set(repos.filter((repo) => !repo.includes('/YOUR-NAME/'))), file).toEqual(new Set([REPO_URL]));
  }
});
