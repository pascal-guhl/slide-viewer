type Size = { readonly width: number; readonly height: number };

/** The fields of slide.json that place the tiles. */
export type SlideGeometry = Size & {
  readonly tileSize: number;
  readonly pageTiles: number;
  readonly focusLevelsUm: readonly number[];
};

type LevelSize = Size & { readonly columns: number; readonly rows: number };

/** Edges in pixels of the full resolution. */
export type TileRect = {
  readonly left: number;
  readonly top: number;
  readonly right: number;
  readonly bottom: number;
};

/** The level with full resolution. Level 0 is a single pixel. */
export const maxLevel = ({ width, height }: Size): number =>
  Math.ceil(Math.log2(Math.max(width, height)));

/** Image pixels per level pixel. */
export const levelScale = (slide: Size, z: number): number => 2 ** (maxLevel(slide) - z);

/** The size of a level in its own pixels and in tiles. */
export const levelSize = (slide: SlideGeometry, z: number): LevelSize => {
  const scale = levelScale(slide, z);
  const width = Math.ceil(slide.width / scale);
  const height = Math.ceil(slide.height / scale);
  return {
    width,
    height,
    columns: Math.ceil(width / slide.tileSize),
    rows: Math.ceil(height / slide.tileSize),
  };
};

/** The size of a tile in level pixels. Tiles at the right and bottom edge are smaller. */
export const tileSize = (slide: SlideGeometry, z: number, x: number, y: number): Size => {
  const level = levelSize(slide, z);
  return {
    width: Math.min(slide.tileSize, level.width - x * slide.tileSize),
    height: Math.min(slide.tileSize, level.height - y * slide.tileSize),
  };
};

/**
 * The part of the slide that a tile shows. Level sizes are rounded up, so the last tile reaches
 * past the slide and is cut there.
 */
export const tileRect = (slide: SlideGeometry, z: number, x: number, y: number): TileRect => {
  const span = slide.tileSize * levelScale(slide, z);
  return {
    left: x * span,
    top: y * span,
    right: Math.min((x + 1) * span, slide.width),
    bottom: Math.min((y + 1) * span, slide.height),
  };
};

/** The coarsest level that still has a pixel for every device pixel, or else the highest. */
export const levelForScale = (slide: Size, devicePixelsPerImagePixel: number): number => {
  const highest = maxLevel(slide);
  const level = Math.ceil(highest + Math.log2(devicePixelsPerImagePixel));
  return Math.min(Math.max(level, 0), highest);
};
