import type { S3 } from '../storage/storage.types.ts';

/** Takes the log line by line, such as process.stdout. */
export type LogTarget = { readonly write: (line: string) => void };

export type AppOptions = {
  readonly s3: S3;
  /** Folder with the built sites, set only in production. */
  readonly siteRoot?: string | undefined;
  /** Without it, the API logs nothing. */
  readonly log?: LogTarget;
};
