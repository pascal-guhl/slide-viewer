export const TILE_TYPE = 'image/avif';

/** The revision is part of the address, so a tile never changes. */
export const CACHE_FOREVER = { 'Cache-Control': 'public, max-age=31536000, immutable' } as const;

/** The two files of a page: where its tiles start and end, and the tiles themselves. */
export const PAGE_FILE = { INDEX: '.idx', TILES: '.bin' } as const;

/** Start and length, see PageIndex. */
export const NUMBERS_PER_TILE = 2;

const INTEGER = { type: 'integer' } as const;
/** With this schema, Fastify turns z, x and y into numbers and answers 400 to anything else. */
export const TILE_PARAMS = {
  type: 'object',
  properties: { z: INTEGER, x: INTEGER, y: INTEGER },
} as const;
