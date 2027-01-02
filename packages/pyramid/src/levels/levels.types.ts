export type Size = { readonly width: number; readonly height: number };

/** The fields of slide.json that place the tiles. */
export type SlideGeometry = Size & {
  readonly tileSize: number;
  readonly pageTiles: number;
  readonly focusLevelsUm: readonly number[];
};

export type LevelSize = Size & { readonly columns: number; readonly rows: number };

/** Edges in pixels of the full resolution. */
export type TileRect = {
  readonly left: number;
  readonly top: number;
  readonly right: number;
  readonly bottom: number;
};
