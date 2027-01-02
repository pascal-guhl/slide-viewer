import type { Slide } from '@slide-viewer/api-contract';
import { byteRange, pageOf, slotOf, type ByteRange, type TileId } from '@slide-viewer/pyramid';
import type { S3 } from '../../storage/s3-client/s3-client.ts';

/** Start and length of every tile of a page on the nominal focus level. Length 0: absent. */
type PageIndex = Uint32Array;

const readIndex = (slide: Slide, tiles: number, file: Uint8Array): PageIndex => {
  const levels = slide.focusLevelsUm.length;
  const nominal = slide.focusLevelsUm.indexOf(0);
  const index = new Uint32Array(tiles * 2);
  for (let tile = 0; tile < tiles; tile += 1) {
    // The focus levels of a tile lie next to each other.
    const range = byteRange(file, tile * levels + nominal);
    if (!range) continue;
    if (range.length <= 0) throw new RangeError(`Broken index: tile ${tile} has no length`);
    index.set([range.start, range.length], tile * 2);
  }
  return index;
};

export const createTiles = (s3: S3) => {
  // A revision never changes, so every index is loaded once and stays. Both slides need about 6 MB.
  const indexes = new Map<string, PageIndex>();

  const read = async (path: string, signal: AbortSignal, range?: ByteRange) => {
    const bytes = await s3.read(path, { range, signal });
    if (!bytes) throw new Error(`${path} is missing`);
    // The browser would keep half a tile for a year.
    if (range && bytes.length !== range.length) throw new Error(`${path} is too short`);
    return bytes;
  };

  /** The AVIF bytes of a tile, or undefined if it is absent. */
  return async (slide: Slide, { z, x, y }: TileId, signal: AbortSignal) => {
    const { px, py, columns, rows } = pageOf(slide, z, x, y);
    const page = `${slide.id}/${slide.revision}/z${z}/${px}/${py}`;
    let index = indexes.get(page);
    if (!index) {
      index = readIndex(slide, columns * rows, await read(`${page}.idx`, signal));
      indexes.set(page, index);
    }
    const tile = slotOf(slide, z, x, y, 0) / slide.focusLevelsUm.length;
    const [start = 0, length = 0] = index.subarray(tile * 2);
    return length ? read(`${page}.bin`, signal, { start, length }) : undefined;
  };
};

export type ReadTile = ReturnType<typeof createTiles>;
