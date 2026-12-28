import { resolve } from 'node:path';
import fastifyStatic from '@fastify/static';
import type { FastifyInstance } from 'fastify';

const START_FILE = 'index.html';
const ARCHITECTURE = '/architecture';

/** Serves the built web app and the architecture site. In development Angular's server does that. */
export const serveSite = (app: FastifyInstance, siteRoot: string): void => {
  const web = resolve(siteRoot, 'web');
  const architecture = resolve(siteRoot, 'architecture');

  app.register(fastifyStatic, { root: web });
  // Only the Angular router knows these pages.
  app.get('/slides/*', (_request, reply) => reply.sendFile(START_FILE, web));

  app.get(ARCHITECTURE, (_request, reply) => reply.redirect(`${ARCHITECTURE}/`));
  app.register(
    (site, _options, done) => {
      site.register(fastifyStatic, { root: architecture, decorateReply: false });
      // Its views have addresses that only the LikeC4 router knows.
      site.setNotFoundHandler((_request, reply) => reply.sendFile(START_FILE, architecture));
      done();
    },
    { prefix: ARCHITECTURE },
  );
};
