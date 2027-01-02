import type { FastifyServerOptions } from 'fastify';
import type { S3 } from '../storage/storage.types.ts';

export type AppOptions = {
  readonly s3: S3;
  /** Folder with the built sites, set only in production. */
  readonly siteRoot?: string | undefined;
  readonly logger?: FastifyServerOptions['logger'];
};
