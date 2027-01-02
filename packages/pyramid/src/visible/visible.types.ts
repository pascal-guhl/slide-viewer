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
