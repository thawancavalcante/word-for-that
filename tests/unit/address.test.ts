import { expect, test } from 'vitest';
import { pageAddress, shareImage } from '../../src/lib/address';

test.each([
  ['/', 'https://wordforthat.dev/'],
  ['/index.html', 'https://wordforthat.dev/'],
  ['/ui.html', 'https://wordforthat.dev/ui'],
  ['/ui/modal', 'https://wordforthat.dev/ui/modal'],
  ['/ui/modal/', 'https://wordforthat.dev/ui/modal'],
  ['/ui/modal.html', 'https://wordforthat.dev/ui/modal'],
])('%s has one address', (path, address) => expect(pageAddress(path)).toBe(address));

test.each([
  ['/', 'https://wordforthat.dev/share/home.png'],
  ['/ui.html', 'https://wordforthat.dev/share/ui.png'],
  ['/ui/modal.html', 'https://wordforthat.dev/share/ui/modal.png'],
])('the share image of %s', (path, address) => expect(shareImage(path)).toBe(address));
