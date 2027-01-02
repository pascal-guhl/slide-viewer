import { API_ROUTE, HEALTH_STATUS, HTTP_STATUS } from '@slide-viewer/api-contract';
import Fastify, { type FastifyInstance } from 'fastify';
import { serveSite } from '../site/site.routes.ts';
import { serveCatalog } from '../slides/catalog/catalog.routes.ts';
import { createCatalog } from '../slides/catalog/catalog.ts';
import { serveTiles } from '../slides/tiles/tiles.routes.ts';
import { createTiles } from '../slides/tiles/tiles.ts';
import { StorageError } from '../storage/storage-error.ts';
import { LOG_LEVEL } from './app.constants.ts';
import type { AppOptions } from './app.types.ts';

export const buildApp = ({ s3, siteRoot, log }: AppOptions): FastifyInstance => {
  const app = Fastify({
    logger: log ? { level: LOG_LEVEL, stream: log } : false,
    // The default answers 503 while closing. That would cost requests whenever a new version starts.
    return503OnClosing: false,
  });
  app.setErrorHandler((error, request, reply) => {
    // The browser has moved on. That is no error, and nobody reads the answer.
    if (request.signal.aborted) return reply.hijack();
    if (error instanceof StorageError) reply.code(HTTP_STATUS.UNAVAILABLE);
    return reply.send(error);
  });
  app.get(API_ROUTE.HEALTH, () => ({ status: HEALTH_STATUS.OK }));
  const catalog = createCatalog(s3, (message) => app.log.warn(message));
  serveCatalog(app, catalog);
  serveTiles(app, catalog, createTiles(s3));
  if (siteRoot !== undefined) serveSite(app, siteRoot);
  return app;
};
