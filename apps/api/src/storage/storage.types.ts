import type { ByteRange } from '@slide-viewer/pyramid';

export type ReadOptions = {
  readonly range?: ByteRange | undefined;
  readonly signal?: AbortSignal | undefined;
};

/** Read access to the slides. All paths start below S3_PREFIX. */
export type S3 = {
  /** The names of the folders in a folder. Its path is empty or ends with a slash. */
  readonly folders: (path: string) => Promise<readonly string[]>;
  /** The bytes of a file or of a part of it, undefined if there is no such file. */
  readonly read: (path: string, options?: ReadOptions) => Promise<Uint8Array | undefined>;
};
