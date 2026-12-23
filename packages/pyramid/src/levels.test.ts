import { expect, it } from 'vitest';
import { maxLevel } from './index.ts';

it.each([
  { slide: 'RatPaw', width: 237824, height: 130048, level: 18 },
  { slide: 'Malaria', width: 69376, height: 55808, level: 17 },
])('full resolution of $slide is level $level', ({ width, height, level }) => {
  expect(maxLevel({ width, height })).toBe(level);
});
