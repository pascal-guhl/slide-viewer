export const TILE_TYPE = 'image/avif';

// The revision is part of the address, so a tile never changes.
export const CACHE_FOREVER = 'public, max-age=31536000, immutable';

const INTEGER = { type: 'integer' } as const;
/** With this schema, Fastify turns z, x and y into numbers and answers 400 to anything else. */
export const TILE_PARAMS = {
  type: 'object',
  properties: { z: INTEGER, x: INTEGER, y: INTEGER },
} as const;
