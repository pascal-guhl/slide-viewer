import type { LevelSize, Size, SlideGeometry, TileRect } from './levels.types.ts';

/** The level with full resolution. Level 0 is a single pixel. */
export function maxLevel({ width, height }: Size): number {
  return Math.ceil(Math.log2(Math.max(width, height)));
}

/** Image pixels per level pixel. */
export function levelScale(slide: Size, z: number): number {
  return 2 ** (maxLevel(slide) - z);
}

/** The size of a level in its own pixels and in tiles. */
export function levelSize(slide: SlideGeometry, z: number): LevelSize {
  const scale = levelScale(slide, z);
  const width = Math.ceil(slide.width / scale);
  const height = Math.ceil(slide.height / scale);
  return {
    width,
    height,
    columns: Math.ceil(width / slide.tileSize),
    rows: Math.ceil(height / slide.tileSize),
  };
}

export function isWithin(position: number, count: number): boolean {
  return Number.isInteger(position) && position >= 0 && position < count;
}

/** Whether the level has this tile. Its file can still leave it out. */
export function hasTile(slide: SlideGeometry, z: number, x: number, y: number): boolean {
  const { columns, rows } = levelSize(slide, z);
  return isWithin(z, maxLevel(slide) + 1) && isWithin(x, columns) && isWithin(y, rows);
}

/** The error for a tile that hasTile() does not find. */
export function noSuchTile(z: number, x: number, y: number): RangeError {
  return new RangeError(`There is no tile ${z}/${x}/${y}`);
}

/** The size of a tile in level pixels. Tiles at the right and bottom edge are smaller. */
export function tileSize(slide: SlideGeometry, z: number, x: number, y: number): Size {
  const level = levelSize(slide, z);
  return {
    width: Math.min(slide.tileSize, level.width - x * slide.tileSize),
    height: Math.min(slide.tileSize, level.height - y * slide.tileSize),
  };
}

/**
 * The part of the slide that a tile shows. Level sizes are rounded up, so the last tile reaches
 * past the slide and is cut there.
 */
export function tileRect(slide: SlideGeometry, z: number, x: number, y: number): TileRect {
  const span = slide.tileSize * levelScale(slide, z);
  return {
    left: x * span,
    top: y * span,
    right: Math.min((x + 1) * span, slide.width),
    bottom: Math.min((y + 1) * span, slide.height),
  };
}

/** The coarsest level that still has a pixel for every device pixel, or else the highest. */
export function levelForScale(slide: Size, devicePixelsPerImagePixel: number): number {
  const highest = maxLevel(slide);
  const level = Math.ceil(highest + Math.log2(devicePixelsPerImagePixel));
  return Math.min(Math.max(level, 0), highest);
}
