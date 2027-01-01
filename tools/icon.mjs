// Usage: node tools/icon.mjs <file.svg>. Makes the three icon files in public/ from one square SVG.
import { chromium } from '@playwright/test';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';

const file = process.argv[2];
if (!file) throw new Error('say which drawing: node tools/icon.mjs <file.svg>');
const svg = readFileSync(file);
const browser = await chromium.launch();
const page = await browser.newPage();

/** The drawing as a PNG of `size` px, with `margin` px around it. */
async function png(size, margin = 0, background = 'transparent') {
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(`<body style="margin:${margin}px;background:${background}"><img style="display:block" width="${size - 2 * margin}" src="data:image/svg+xml;base64,${svg.toString('base64')}">`);
  await page.locator('img').evaluate((img) => img.decode());
  return page.screenshot({ omitBackground: true });
}

const small = await png(32);
const touch = await png(180, 22, '#ffc629'); // a phone cuts the corners and paints what is transparent black
await browser.close();

// An ICO file with one picture: 6 bytes of header, 16 bytes about the picture, then the PNG.
const head = Buffer.alloc(22);
head.writeUInt16LE(1, 2); // icon
head.writeUInt16LE(1, 4); // one picture
head.writeUInt8(32, 6); // width
head.writeUInt8(32, 7); // height
head.writeUInt16LE(1, 10); // color planes
head.writeUInt16LE(small[24] * { 2: 3, 6: 4 }[small[25]], 12); // bits per pixel, as the PNG says: bits of a color times its colors, with or without transparency
head.writeUInt32LE(small.length, 14);
head.writeUInt32LE(head.length, 18); // where the PNG starts

mkdirSync('public', { recursive: true });
writeFileSync('public/favicon.svg', svg);
writeFileSync('public/favicon.ico', Buffer.concat([head, small]));
writeFileSync('public/apple-touch-icon.png', touch);
