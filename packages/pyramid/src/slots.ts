import { levelSize, maxLevel, type SlideGeometry } from './levels.ts';

const ABSENT = 0xffffffff;
const WORD_BYTES = 4;

type Page = {
  readonly px: number;
  readonly py: number;
  readonly columns: number;
  readonly rows: number;
};

/** The bytes of a tile in the .bin file. */
export type ByteRange = { readonly start: number; readonly length: number };

const isWithin = (position: number, count: number): boolean =>
  Number.isInteger(position) && position >= 0 && position < count;

/**
 * The page of a tile. Pages at the right and bottom edge have fewer columns and rows.
 * Throws if the slide has no such tile, because its slot could belong to another one.
 */
export const pageOf = (slide: SlideGeometry, z: number, x: number, y: number): Page => {
  const { pageTiles } = slide;
  const level = levelSize(slide, z);
  if (
    !isWithin(z, maxLevel(slide) + 1) ||
    !isWithin(x, level.columns) ||
    !isWithin(y, level.rows)
  ) {
    throw new RangeError(`There is no tile ${z}/${x}/${y}`);
  }
  const px = Math.floor(x / pageTiles);
  const py = Math.floor(y / pageTiles);
  return {
    px,
    py,
    columns: Math.min(pageTiles, level.columns - px * pageTiles),
    rows: Math.min(pageTiles, level.rows - py * pageTiles),
  };
};

/** The place of a tile in the index of its page. Slots run column by column. */
export const slotOf = (
  slide: SlideGeometry,
  z: number,
  x: number,
  y: number,
  focusIndex: number,
): number => {
  const { pageTiles, focusLevelsUm } = slide;
  const page = pageOf(slide, z, x, y);
  if (!isWithin(focusIndex, focusLevelsUm.length)) {
    throw new RangeError(`There is no focus level at index ${focusIndex}`);
  }
  const tile = (x % pageTiles) * page.rows + (y % pageTiles);
  return tile * focusLevelsUm.length + focusIndex;
};

/** Reads the index of a page. The result is null if the tile is absent. */
export const byteRange = (index: Uint8Array, slot: number): ByteRange | null => {
  // Little-endian words that can start anywhere in their buffer. A Uint32Array would need a
  // multiple of four.
  const view = new DataView(index.buffer, index.byteOffset, index.byteLength);
  const wordAt = (position: number) => view.getUint32(position * WORD_BYTES, true);
  const extraWord = index.byteLength / WORD_BYTES - 1;

  // The index of an empty page is one absent word.
  if (extraWord === 0 && wordAt(0) === ABSENT) return null;
  const start = wordAt(slot);
  if (start === ABSENT) return null;

  // A tile ends where the next present one starts. The extra word is the length of the last one.
  let next = slot + 1;
  while (next < extraWord && wordAt(next) === ABSENT) next += 1;
  return { start, length: next === extraWord ? wordAt(extraWord) : wordAt(next) - start };
};
