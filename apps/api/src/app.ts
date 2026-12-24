import Fastify, { type FastifyInstance } from 'fastify';

export const buildApp = (): FastifyInstance => {
  const app = Fastify();
  app.get('/healthz', () => ({ status: 'ok' }));
  return app;
};
