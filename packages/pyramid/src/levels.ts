type SlideSize = { readonly width: number; readonly height: number };

/** The level with full resolution. Level 0 is a single pixel. */
export const maxLevel = ({ width, height }: SlideSize): number =>
  Math.ceil(Math.log2(Math.max(width, height)));
