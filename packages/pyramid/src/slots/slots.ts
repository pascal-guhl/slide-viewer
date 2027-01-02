import { hasTile, isWithin, levelSize } from '../levels/levels.ts';
import type { SlideGeometry } from '../levels/levels.types.ts';
import { ABSENT, WORD_BYTES } from './slots.constants.ts';
import type { ByteRange, Page } from './slots.types.ts';

/**
 * The page of a tile. Pages at the right and bottom edge have fewer columns and rows.
 * Throws if the slide has no such tile, because its slot could belong to another one.
 */
export const pageOf = (slide: SlideGeometry, z: number, x: number, y: number): Page => {
  if (!hasTile(slide, z, x, y)) throw new RangeError(`There is no tile ${z}/${x}/${y}`);
  const { pageTiles } = slide;
  const level = levelSize(slide, z);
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
  // eslint-disable-next-line no-restricted-syntax -- stops at the next present one, often at once
  while (next < extraWord && wordAt(next) === ABSENT) next += 1;
  return { start, length: next === extraWord ? wordAt(extraWord) : wordAt(next) - start };
};
