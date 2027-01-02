import type { Slide } from '@slide-viewer/api-contract';
import { byteRange, pageOf, slotOf, type ByteRange } from '@slide-viewer/pyramid';
import type { S3 } from '../../storage/storage.types.ts';
import type { PageIndex, ReadTile } from './tiles.types.ts';

const readIndex = (slide: Slide, tiles: number, file: Uint8Array): PageIndex => {
  const levels = slide.focusLevelsUm.length;
  const nominal = slide.focusLevelsUm.indexOf(0);
  // The focus levels of a tile lie next to each other.
  const slots = Array.from({ length: tiles }, (_, tile) => tile * levels + nominal);
  const ranges = slots.map((slot) => byteRange(file, slot));
  const broken = ranges.findIndex((range) => range && range.length <= 0);
  if (broken >= 0) throw new RangeError(`Broken index: tile ${broken} has no length`);
  return Uint32Array.from(ranges.flatMap((range) => [range?.start ?? 0, range?.length ?? 0]));
};

export const createTiles = (s3: S3): ReadTile => {
  // A revision never changes, so every index is loaded once and stays. Both slides need about 6 MB.
  const indexes = new Map<string, PageIndex>();

  const read = async (path: string, signal: AbortSignal, range?: ByteRange) => {
    const bytes = await s3.read(path, { range, signal });
    if (!bytes) throw new Error(`${path} is missing`);
    // The browser would keep half a tile for a year.
    if (range && bytes.length !== range.length) throw new Error(`${path} is too short`);
    return bytes;
  };

  const loadIndex = async (slide: Slide, page: string, tiles: number, signal: AbortSignal) => {
    const index = readIndex(slide, tiles, await read(`${page}.idx`, signal));
    indexes.set(page, index);
    return index;
  };

  return async (slide, { z, x, y }, signal) => {
    const { px, py, columns, rows } = pageOf(slide, z, x, y);
    const page = `${slide.id}/${slide.revision}/z${z}/${px}/${py}`;
    const index = indexes.get(page) ?? (await loadIndex(slide, page, columns * rows, signal));
    const tile = slotOf(slide, z, x, y, 0) / slide.focusLevelsUm.length;
    const [start = 0, length = 0] = index.subarray(tile * 2);
    return length ? read(`${page}.bin`, signal, { start, length }) : undefined;
  };
};
