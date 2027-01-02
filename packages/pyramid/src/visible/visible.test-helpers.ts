import { visibleTiles, type Camera, type Viewport } from '../index.ts';
import { RATPAW } from '../slides.test-data.ts';

/** Sorted, because the order of the tiles means nothing. */
export function keysInView(camera: Camera, viewport: Viewport): readonly string[] {
  return visibleTiles(RATPAW, camera, viewport)
    .map(({ z, x, y }) => `${z}/${x}/${y}`)
    .sort();
}
