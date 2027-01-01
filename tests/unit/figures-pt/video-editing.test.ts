import { expect, test } from 'vitest';
import { checkFigures } from '../figure-check';

test('every text of a figure has a translation, and every translation is used', async () => expect(await checkFigures('video-editing')).toEqual([]), 180_000);
