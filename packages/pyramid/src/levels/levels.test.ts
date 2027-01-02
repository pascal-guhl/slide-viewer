import { describe, expect, it } from 'vitest';
import { hasTile, levelForScale, levelSize, maxLevel, tileRect } from '../index.ts';
import { MALARIA, RATPAW } from '../slides.test-data.ts';

it.each([
  { slide: 'RatPaw', width: 237824, height: 130048, level: 18 },
  { slide: 'Malaria', width: 69376, height: 55808, level: 17 },
])('full resolution of $slide is level $level', ({ width, height, level }) => {
  expect(maxLevel({ width, height })).toBe(level);
});

describe('levelSize', () => {
  it.each([
    { z: 0, width: 1, height: 1, columns: 1, rows: 1 },
    { z: 8, width: 233, height: 127, columns: 1, rows: 1 },
    { z: 10, width: 929, height: 508, columns: 4, rows: 2 },
  ])('RatPaw level $z has $width x $height pixels', ({ z, ...size }) => {
    expect(levelSize(RATPAW, z)).toEqual(size);
  });
});

describe('hasTile', () => {
  it.each([
    { z: 10, x: 3, y: 1, has: true },
    { z: 10, x: 4, y: 0, has: false },
    { z: 10, x: 0, y: 2, has: false },
    { z: 19, x: 0, y: 0, has: false },
    { z: -1, x: 0, y: 0, has: false },
  ])('RatPaw has tile $z/$x/$y: $has', ({ z, x, y, has }) => {
    expect(hasTile(RATPAW, z, x, y)).toBe(has);
  });
});

describe('tileRect', () => {
  it('cuts the last tile at the edge of the slide', () => {
    expect(tileRect(RATPAW, 8, 0, 0)).toEqual({ left: 0, top: 0, right: 237824, bottom: 130048 });
  });

  it('leaves the other tiles whole', () => {
    expect(tileRect(RATPAW, 10, 1, 0)).toEqual({
      left: 65536,
      top: 0,
      right: 131072,
      bottom: 65536,
    });
  });
});

describe('levelForScale', () => {
  it.each([
    { slide: RATPAW, scale: 1, level: 18 },
    { slide: MALARIA, scale: 1, level: 17 },
    { slide: RATPAW, scale: 0.51, level: 18 },
    { slide: RATPAW, scale: 0.5, level: 17 },
    // Nothing is finer than the full resolution, nothing coarser than level 0.
    { slide: RATPAW, scale: 4, level: 18 },
    { slide: RATPAW, scale: 1e-9, level: 0 },
  ])('$slide.name at scale $scale needs level $level', ({ slide, scale, level }) => {
    expect(levelForScale(slide, scale)).toBe(level);
  });
});
