import { API_ROUTE, HTTP_STATUS } from '@slide-viewer/api-contract';
import Fastify, { type FastifyInstance, type FastifyServerOptions } from 'fastify';
import { serveSite } from '../site/site.ts';
import { serveCatalog } from '../slides/catalog/catalog.routes.ts';
import { createCatalog } from '../slides/catalog/catalog.ts';
import { serveTiles } from '../slides/tiles/tiles.routes.ts';
import { createTiles } from '../slides/tiles/tiles.ts';
import type { S3 } from '../storage/s3-client/s3-client.ts';
import { StorageError } from '../storage/storage-error.ts';

type AppOptions = {
  readonly s3: S3;
  /** Folder with the built sites, set only in production. */
  readonly siteRoot?: string | undefined;
  readonly logger?: FastifyServerOptions['logger'];
};

export const buildApp = ({ s3, siteRoot, logger = false }: AppOptions): FastifyInstance => {
  // The default answers 503 while closing. That would cost requests whenever a new version starts.
  const app = Fastify({ logger, return503OnClosing: false });
  app.setErrorHandler((error, request, reply) => {
    // The browser has moved on. That is no error, and nobody reads the answer.
    if (request.signal.aborted) return reply.hijack();
    if (error instanceof StorageError) reply.code(HTTP_STATUS.UNAVAILABLE);
    return reply.send(error);
  });
  app.get(API_ROUTE.HEALTH, () => ({ status: 'ok' }));
  const catalog = createCatalog(s3, app.log);
  serveCatalog(app, catalog);
  serveTiles(app, catalog, createTiles(s3));
  if (siteRoot !== undefined) serveSite(app, siteRoot);
  return app;
};
