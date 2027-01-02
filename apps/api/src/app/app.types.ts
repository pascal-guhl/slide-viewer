import type { S3 } from '../storage/storage.types.ts';

/** Takes the log line by line. */
export type LogTarget = { readonly write: (line: string) => void };

export type AppOptions = {
  readonly s3: S3;
  /** Folder with the built sites, set only in production. */
  readonly siteRoot?: string | undefined;
  /**
   * For tests. Without it, the log goes to stdout in a way that survives when nobody reads it any
   * more. process.stdout itself would end the API then.
   */
  readonly log?: LogTarget;
};
