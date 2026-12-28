import { pageOf, type TileId } from '@slide-viewer/pyramid';
import type { FastifyInstance } from 'fastify';
import { createCatalog } from './catalog.ts';
import { StorageError, type S3 } from './s3-client.ts';
import { createTiles } from './tiles.ts';

const STATUS = { NO_CONTENT: 204, BAD_REQUEST: 400, NOT_FOUND: 404, UNAVAILABLE: 503 } as const;
// The revision is part of the address, so a tile never changes.
const CACHE_FOREVER = 'public, max-age=31536000, immutable';

const integer = { type: 'integer' } as const;
const TILE_PARAMS = { type: 'object', properties: { z: integer, x: integer, y: integer } } as const;
type TileParams = TileId & { readonly id: string; readonly revision: string };

export const serveSlides = (app: FastifyInstance, s3: S3): void => {
  const catalog = createCatalog(s3, app.log);
  const readTile = createTiles(s3);

  app.setErrorHandler((error, request, reply) => {
    // The browser has moved on. That is no error, and nobody reads the answer.
    if (request.signal.aborted) return reply.hijack();
    if (error instanceof StorageError) reply.code(STATUS.UNAVAILABLE);
    return reply.send(error);
  });

  app.get('/api/slides', () => catalog.list());

  app.get<{ Params: TileParams }>(
    '/api/slides/:id/:revision/tiles/:z/:x/:y',
    { schema: { params: TILE_PARAMS } },
    async ({ params, signal }, reply) => {
      const { id, revision, z, x, y } = params;
      const slide = await catalog.find(id, revision);
      if (!slide) {
        return reply.code(STATUS.NOT_FOUND).send(new Error(`There is no slide ${id}/${revision}`));
      }
      try {
        pageOf(slide, z, x, y);
      } catch (error) {
        return reply.code(STATUS.BAD_REQUEST).send(error);
      }
      const tile = await readTile(slide, { z, x, y }, signal);
      reply.header('Cache-Control', CACHE_FOREVER);
      return tile ? reply.type('image/avif').send(tile) : reply.code(STATUS.NO_CONTENT).send();
    },
  );
};
