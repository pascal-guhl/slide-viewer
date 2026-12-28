import type { FastifyInstance } from 'fastify';
import { createCatalog } from './catalog.ts';
import { StorageError, type S3 } from './s3-client.ts';

const STATUS = { UNAVAILABLE: 503 } as const;

export const serveSlides = (app: FastifyInstance, s3: S3): void => {
  const catalog = createCatalog(s3, app.log);

  app.setErrorHandler((error, _, reply) => {
    if (error instanceof StorageError) reply.code(STATUS.UNAVAILABLE);
    return reply.send(error);
  });

  app.get('/api/slides', () => catalog.list());
};
