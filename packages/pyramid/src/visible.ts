import { levelForScale, levelScale, type SlideGeometry } from './levels.ts';

export type Camera = {
  /** The centre of the view, in pixels of the full resolution. */
  readonly centerX: number;
  readonly centerY: number;
  /** Device pixels per image pixel, so 1 is 100 %. */
  readonly zoom: number;
};

export type Viewport = {
  /** Width and height in CSS pixels. */
  readonly width: number;
  readonly height: number;
  readonly devicePixelRatio: number;
};

export type TileId = { readonly z: number; readonly x: number; readonly y: number };

/** The tiles along one axis. A tile that only touches the edge of the view does not count. */
const tilesBetween = (
  start: number,
  end: number,
  slideLength: number,
  span: number,
): readonly number[] => {
  const from = Math.max(start, 0);
  const to = Math.min(end, slideLength);
  if (from >= to) return [];
  const first = Math.floor(from / span);
  return Array.from({ length: Math.ceil(to / span) - first }, (_, step) => first + step);
};

/** All tiles in view, at the one level that suits the zoom. Their order means nothing. */
export const visibleTiles = (
  slide: SlideGeometry,
  { centerX, centerY, zoom }: Camera,
  viewport: Viewport,
): readonly TileId[] => {
  const z = levelForScale(slide, zoom);
  const span = slide.tileSize * levelScale(slide, z);
  // Half the view, in image pixels.
  const halfWidth = (viewport.width * viewport.devicePixelRatio) / zoom / 2;
  const halfHeight = (viewport.height * viewport.devicePixelRatio) / zoom / 2;
  const columns = tilesBetween(centerX - halfWidth, centerX + halfWidth, slide.width, span);
  const rows = tilesBetween(centerY - halfHeight, centerY + halfHeight, slide.height, span);
  return columns.flatMap((x) => rows.map((y) => ({ z, x, y })));
};
