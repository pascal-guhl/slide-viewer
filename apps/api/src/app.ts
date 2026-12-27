import Fastify, { type FastifyInstance } from 'fastify';
import { serveSite } from './site.ts';

type AppOptions = {
  /** Folder with the built sites, set only in production. */
  readonly siteRoot?: string | undefined;
};

export const buildApp = ({ siteRoot }: AppOptions = {}): FastifyInstance => {
  const app = Fastify();
  app.get('/healthz', () => ({ status: 'ok' }));
  if (siteRoot !== undefined) serveSite(app, siteRoot);
  return app;
};
