import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://wordforthat.dev',
  output: 'static',
  trailingSlash: 'never',
  build: { format: 'file' }, // ui/modal.html, which Cloudflare serves at /ui/modal with no redirect
  devToolbar: { enabled: false },
  prerenderConflictBehavior: 'error', // also for two topics with the same id, where the last one would win
});
