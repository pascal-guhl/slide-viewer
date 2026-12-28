import Fastify, { type FastifyInstance, type FastifyServerOptions } from 'fastify';
import { serveSlides } from './routes.ts';
import type { S3 } from './s3-client.ts';
import { serveSite } from './site.ts';

type AppOptions = {
  readonly s3: S3;
  /** Folder with the built sites, set only in production. */
  readonly siteRoot?: string | undefined;
  readonly logger?: FastifyServerOptions['logger'];
};

export const buildApp = ({ s3, siteRoot, logger = false }: AppOptions): FastifyInstance => {
  // The default answers 503 while closing. That would cost requests whenever a new version starts.
  const app = Fastify({ logger, return503OnClosing: false });
  // close() only ends idle connections. One with a request under way would stay open after the
  // answer, and the old version would run on until Docker kills it.
  app.addHook('onSend', async (_, reply) => {
    if (!app.server.listening) reply.header('Connection', 'close');
  });
  app.get('/healthz', () => ({ status: 'ok' }));
  serveSlides(app, s3);
  if (siteRoot !== undefined) serveSite(app, siteRoot);
  return app;
};
