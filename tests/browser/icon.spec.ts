import { expect, test } from '@playwright/test';

const ICONS = [
  { rel: 'icon', href: '/favicon.ico', type: /^image\/(x-icon|vnd\.microsoft\.icon)/ },
  { rel: 'icon', href: '/favicon.svg', type: /^image\/svg\+xml/ },
  { rel: 'apple-touch-icon', href: '/apple-touch-icon.png', type: /^image\/png/ },
];

test('the icon files answer with the right type', async ({ request }) => {
  for (const { href, type } of ICONS) {
    const answer = await request.get(href);
    expect(answer.status(), href).toBe(200);
    expect(answer.headers()['content-type'], href).toMatch(type);
  }
});

for (const path of ['/', '/game-dev/coyote-time']) {
  test(`the head of ${path} has the icon links`, async ({ page }) => {
    await page.goto(path);
    await expect(page.locator('head link[rel=icon], head link[rel=apple-touch-icon]')).toHaveCount(ICONS.length);
    for (const { rel, href } of ICONS) await expect(page.locator(`head link[rel=${rel}][href="${href}"]`)).toHaveCount(1);
  });
}
