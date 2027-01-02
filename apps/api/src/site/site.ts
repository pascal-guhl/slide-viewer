import { resolve } from 'node:path';
import fastifyStatic from '@fastify/static';
import type { FastifyInstance } from 'fastify';
import { SITE_FOLDER, SITE_ROUTE, START_FILE } from './site.constants.ts';

/** Serves the built web app and the architecture site. In development Angular's server does that. */
export const serveSite = (app: FastifyInstance, siteRoot: string): void => {
  const web = resolve(siteRoot, SITE_FOLDER.WEB);
  const architecture = resolve(siteRoot, SITE_FOLDER.ARCHITECTURE);

  app.register(fastifyStatic, { root: web });
  app.get(SITE_ROUTE.SLIDES, (_request, reply) => reply.sendFile(START_FILE, web));

  app.get(SITE_ROUTE.ARCHITECTURE, (_request, reply) =>
    reply.redirect(`${SITE_ROUTE.ARCHITECTURE}/`),
  );
  app.register(
    (site, _options, done) => {
      site.register(fastifyStatic, { root: architecture, decorateReply: false });
      // Its views have addresses that only the LikeC4 router knows.
      site.setNotFoundHandler((_request, reply) => reply.sendFile(START_FILE, architecture));
      done();
    },
    { prefix: SITE_ROUTE.ARCHITECTURE },
  );
};
