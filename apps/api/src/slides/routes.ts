import { API_ROUTE, HTTP_STATUS } from '@slide-viewer/api-contract';
import { pageOf, type TileId } from '@slide-viewer/pyramid';
import type { FastifyInstance } from 'fastify';
import type { Catalog } from './catalog/catalog.ts';
import type { ReadTile } from './tiles/tiles.ts';

// The revision is part of the address, so a tile never changes.
const CACHE_FOREVER = 'public, max-age=31536000, immutable';

const integer = { type: 'integer' } as const;
const TILE_PARAMS = { type: 'object', properties: { z: integer, x: integer, y: integer } } as const;
type TileParams = TileId & { readonly id: string; readonly revision: string };

export const serveSlides = (app: FastifyInstance, catalog: Catalog, readTile: ReadTile): void => {
  app.get(API_ROUTE.SLIDES, () => catalog.list());

  app.get<{ Params: TileParams }>(
    API_ROUTE.TILE,
    { schema: { params: TILE_PARAMS } },
    async ({ params, signal }, reply) => {
      const { id, revision, z, x, y } = params;
      const slide = await catalog.find(id, revision);
      if (!slide) {
        return reply
          .code(HTTP_STATUS.NOT_FOUND)
          .send(new Error(`There is no slide ${id}/${revision}`));
      }
      try {
        pageOf(slide, z, x, y);
      } catch (error) {
        return reply.code(HTTP_STATUS.BAD_REQUEST).send(error);
      }
      const tile = await readTile(slide, { z, x, y }, signal);
      reply.header('Cache-Control', CACHE_FOREVER);
      return tile ? reply.type('image/avif').send(tile) : reply.code(HTTP_STATUS.NO_CONTENT).send();
    },
  );
};
