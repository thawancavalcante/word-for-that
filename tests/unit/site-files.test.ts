import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import config from '../../astro.config.mjs';
import { SITE_URL } from '../../src/config';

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
