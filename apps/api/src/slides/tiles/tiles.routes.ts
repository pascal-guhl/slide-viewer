import { API_ROUTE, HTTP_STATUS } from '@slide-viewer/api-contract';
import { hasTile } from '@slide-viewer/pyramid';
import type { FastifyInstance } from 'fastify';
import type { Catalog } from '../catalog/catalog.types.ts';
import { CACHE_FOREVER, TILE_PARAMS, TILE_TYPE } from './tiles.constants.ts';
import type { ReadTile, TileParams } from './tiles.types.ts';

export const serveTiles = (app: FastifyInstance, catalog: Catalog, readTile: ReadTile): void => {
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
      if (!hasTile(slide, z, x, y)) {
        return reply
          .code(HTTP_STATUS.BAD_REQUEST)
          .send(new Error(`There is no tile ${z}/${x}/${y}`));
      }
      const tile = await readTile(slide, { z, x, y }, signal);
      reply.header('Cache-Control', CACHE_FOREVER);
      return tile ? reply.type(TILE_TYPE).send(tile) : reply.code(HTTP_STATUS.NO_CONTENT).send();
    },
  );
};
