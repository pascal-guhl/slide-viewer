import { expect, it } from 'vitest';
import { visibleTiles, type Camera, type Viewport } from './index.ts';
import { RATPAW } from './test-slides.ts';

const CAMERA = { centerX: 450, centerY: 384, zoom: 1 };
const WINDOW = { width: 300, height: 200, devicePixelRatio: 1 };

/** Sorted, because the order of the tiles means nothing. */
const keysInView = (camera: Camera, viewport: Viewport): readonly string[] =>
  visibleTiles(RATPAW, camera, viewport)
    .map(({ z, x, y }) => `${z}/${x}/${y}`)
    .sort();

it('finds the tiles in view', () => {
  // The view covers 300 to 600 across and 284 to 484 down.
  expect(keysInView(CAMERA, WINDOW)).toEqual(['18/1/1', '18/2/1']);
});

it('counts device pixels, so a sharper screen shows more of the slide', () => {
  // 150 to 750 across and 184 to 584 down.
  expect(keysInView(CAMERA, { ...WINDOW, devicePixelRatio: 2 })).toEqual([
    '18/0/0',
    '18/0/1',
    '18/0/2',
    '18/1/0',
    '18/1/1',
    '18/1/2',
    '18/2/0',
    '18/2/1',
    '18/2/2',
  ]);
});

it('takes a coarser level when zoomed out', () => {
  // The same part of the slide, but a tile of level 17 covers 512 pixels.
  expect(keysInView({ ...CAMERA, zoom: 0.5 }, WINDOW)).toEqual([
    '17/0/0',
    '17/0/1',
    '17/1/0',
    '17/1/1',
  ]);
});

it('leaves out tiles that only touch the edge of the view', () => {
  // 256 to 512 in both directions, exactly one tile.
  const tileWindow = { width: 256, height: 256, devicePixelRatio: 1 };
  expect(keysInView({ centerX: 384, centerY: 384, zoom: 1 }, tileWindow)).toEqual(['18/1/1']);
});

it('ends with the last tile of the slide', () => {
  expect(keysInView({ centerX: 237824, centerY: 130048, zoom: 1 }, WINDOW)).toEqual(['18/928/507']);
});

it('finds every tile of the level when the whole slide is in view', () => {
  const largeWindow = { width: 1000, height: 600, devicePixelRatio: 1 };
  expect(keysInView({ centerX: 118912, centerY: 65024, zoom: 1 / 256 }, largeWindow)).toEqual([
    '10/0/0',
    '10/0/1',
    '10/1/0',
    '10/1/1',
    '10/2/0',
    '10/2/1',
    '10/3/0',
    '10/3/1',
  ]);
});

it('finds nothing before the window has a size', () => {
  expect(keysInView(CAMERA, { ...WINDOW, width: 0, height: 0 })).toEqual([]);
});
