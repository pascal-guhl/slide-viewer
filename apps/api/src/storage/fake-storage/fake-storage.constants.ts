import type { S3 } from '../storage.types.ts';

export const BUCKET = 'bucket';
export const PREFIX = 'slides/';
/** Requests only carry a path, and URL needs a full address. */
export const ANY_HOST = 'http://storage';

/** For tests that need no slides. */
export const EMPTY_STORAGE: S3 = {
  folders: () => Promise.resolve([]),
  read: () => Promise.resolve(undefined),
};
