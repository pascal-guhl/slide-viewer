import { describe, expect, it } from 'vitest';
import { byteRange, pageOf, slotOf, tileSize } from './index.ts';
import { MALARIA, RATPAW } from './test-slides.ts';

const ABSENT = 0xffffffff;

/** The bytes of an index file: one offset per slot, then the extra word. */
const indexFile = (...words: readonly number[]): Uint8Array => {
  const view = new DataView(new ArrayBuffer(words.length * 4));
  words.forEach((word, position) => {
    view.setUint32(position * 4, word, true);
  });
  return new Uint8Array(view.buffer);
};

it.each([
  // The example from the slide format. It is the last tile of its page, so it keeps its slot even
  // when rows and columns are mixed up. Four of the others find that mistake.
  { slide: RATPAW, z: 10, x: 3, y: 1, slot: 187, width: 161, height: 252 },
  { slide: RATPAW, z: 10, x: 1, y: 0, slot: 62, width: 256, height: 256 },
  { slide: RATPAW, z: 10, x: 2, y: 0, slot: 112, width: 256, height: 256 },
  { slide: RATPAW, z: 18, x: 0, y: 0, slot: 12, width: 256, height: 256 },
  { slide: RATPAW, z: 16, x: 232, y: 126, slot: 8062, width: 64, height: 256 },
  { slide: RATPAW, z: 18, x: 928, y: 507, slot: 2887, width: 256, height: 256 },
  { slide: MALARIA, z: 17, x: 0, y: 0, slot: 12, width: 256, height: 256 },
  { slide: MALARIA, z: 14, x: 33, y: 13, slot: 23437, width: 224, height: 256 },
  { slide: MALARIA, z: 14, x: 0, y: 27, slot: 687, width: 256, height: 64 },
])(
  '$slide.name level $z tile ($x, $y) has slot $slot and $width x $height pixels',
  ({ slide, z, x, y, slot, width, height }) => {
    const nominal = slide.focusLevelsUm.indexOf(0);
    expect(slotOf(slide, z, x, y, nominal)).toBe(slot);
    expect(tileSize(slide, z, x, y)).toEqual({ width, height });
  },
);

it('takes tile size, page size and focus levels from the slide', () => {
  // 10 x 7 tiles at full resolution.
  const slide = {
    width: 1000,
    height: 700,
    tileSize: 100,
    pageTiles: 4,
    focusLevelsUm: [-1, 0, 1],
  };
  expect(tileSize(slide, 10, 0, 0)).toEqual({ width: 100, height: 100 });
  expect(pageOf(slide, 10, 9, 6)).toEqual({ px: 2, py: 1, columns: 2, rows: 3 });
  expect(slotOf(slide, 10, 9, 6, 1)).toBe(16);
});

// Without the checks, the row below the level gets slot 62, which belongs to tile (1, 0).
it.each([
  { what: 'a level above the highest', z: 19, x: 0, y: 0, focusIndex: 12 },
  { what: 'a column left of the level', z: 10, x: -1, y: 0, focusIndex: 12 },
  { what: 'a row below the level', z: 10, x: 0, y: 2, focusIndex: 12 },
  { what: 'half a column', z: 10, x: 1.5, y: 0, focusIndex: 12 },
  { what: 'a focus level that indexOf did not find', z: 10, x: 1, y: 0, focusIndex: -1 },
])('slotOf throws for $what', ({ z, x, y, focusIndex }) => {
  expect(() => slotOf(RATPAW, z, x, y, focusIndex)).toThrow(RangeError);
});

describe('pageOf', () => {
  it.each([
    { z: 18, x: 40, y: 0, page: { px: 1, py: 0, columns: 36, rows: 36 } },
    { z: 16, x: 232, y: 126, page: { px: 6, py: 3, columns: 17, rows: 19 } },
  ])('RatPaw level $z tile ($x, $y) lies on page ($page.px, $page.py)', ({ z, x, y, page }) => {
    expect(pageOf(RATPAW, z, x, y)).toEqual(page);
  });
});

describe('byteRange', () => {
  it('ends a tile where the next one starts', () => {
    expect(byteRange(indexFile(0, 700, 1500, 30), 1)).toEqual({ start: 700, length: 800 });
  });

  it('skips absent tiles right behind a present one', () => {
    expect(byteRange(indexFile(0, ABSENT, ABSENT, 700, 30), 0)).toEqual({ start: 0, length: 700 });
  });

  it('takes the length of the last tile from the extra word', () => {
    expect(byteRange(indexFile(0, 700, 30), 1)).toEqual({ start: 700, length: 30 });
  });

  it('does so as well when only absent tiles follow', () => {
    expect(byteRange(indexFile(0, 700, ABSENT, ABSENT, 30), 1)).toEqual({ start: 700, length: 30 });
  });

  it('returns null for an absent tile', () => {
    expect(byteRange(indexFile(0, ABSENT, 700, 30), 1)).toBeNull();
  });

  it('returns null on an empty page, which is a single word', () => {
    expect(byteRange(indexFile(ABSENT), 187)).toBeNull();
  });

  it('throws for a slot outside the file', () => {
    expect(() => byteRange(indexFile(0, 700, 30), 2)).toThrow(RangeError);
    expect(() => byteRange(indexFile(0, 700, 30), 187)).toThrow(RangeError);
    expect(() => byteRange(indexFile(30), 0)).toThrow(RangeError);
  });

  it('reads an index that starts at an odd place in its buffer', () => {
    const file = indexFile(0, 700, 30);
    const buffer = new Uint8Array(file.length + 1);
    buffer.set(file, 1);
    expect(byteRange(buffer.subarray(1), 0)).toEqual({ start: 0, length: 700 });
  });
});
