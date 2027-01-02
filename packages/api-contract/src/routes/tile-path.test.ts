import { expect, it } from 'vitest';
import { tilePath } from '../index.ts';

it.each([
  ['Paw', 'r1', '/api/slides/Paw/r1/tiles/9/0/1'],
  ['Paw 50%', 'r/1', '/api/slides/Paw%2050%25/r%2F1/tiles/9/0/1'],
])('puts %s, %s and the tile into the address', (id, revision, path) => {
  expect(tilePath({ id, revision }, { z: 9, x: 0, y: 1 })).toBe(path);
});
