import type { S3 } from '../storage.types.ts';

export const BUCKET = 'bucket';
export const PREFIX = 'slides/';
/** Requests only carry a path, and URL needs a full address. */
export const ANY_HOST = 'http://storage';

/** What S3 answers. Spelled out like in a test, so that a wrong number in the client shows up. */
export const S3_STATUS = { PARTIAL_CONTENT: 206, NOT_FOUND: 404 } as const;

/** For tests that need no slides. */
export const EMPTY_STORAGE: S3 = {
  folders: () => Promise.resolve([]),
  read: () => Promise.resolve(undefined),
};
