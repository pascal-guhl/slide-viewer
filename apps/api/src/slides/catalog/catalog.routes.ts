import { API_ROUTE } from '@slide-viewer/api-contract';
import type { FastifyInstance } from 'fastify';
import type { Catalog } from './catalog.types.ts';

export const serveCatalog = (app: FastifyInstance, catalog: Catalog): void => {
  app.get(API_ROUTE.SLIDES, () => catalog.list());
};
