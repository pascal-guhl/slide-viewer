import type { Slide } from '@slide-viewer/api-contract';
import type { TileId } from '@slide-viewer/pyramid';

/** Start and length of every tile of a page on the nominal focus level. Length 0: absent. */
export type PageIndex = Uint32Array;

/** The AVIF bytes of a tile, or undefined if it is absent. */
export type ReadTile = (
  slide: Slide,
  tile: TileId,
  signal: AbortSignal,
) => Promise<Uint8Array | undefined>;

export type TileParams = TileId & { readonly id: string; readonly revision: string };
