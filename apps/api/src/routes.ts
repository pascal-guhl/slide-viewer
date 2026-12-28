import { pageOf, type TileId } from '@slide-viewer/pyramid';
import type { FastifyInstance } from 'fastify';
import type { Catalog } from './catalog.ts';
import type { ReadTile } from './tiles.ts';

const STATUS = { NO_CONTENT: 204, BAD_REQUEST: 400, NOT_FOUND: 404 } as const;
// The revision is part of the address, so a tile never changes.
const CACHE_FOREVER = 'public, max-age=31536000, immutable';

const integer = { type: 'integer' } as const;
const TILE_PARAMS = { type: 'object', properties: { z: integer, x: integer, y: integer } } as const;
type TileParams = TileId & { readonly id: string; readonly revision: string };

export const serveSlides = (app: FastifyInstance, catalog: Catalog, readTile: ReadTile): void => {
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
