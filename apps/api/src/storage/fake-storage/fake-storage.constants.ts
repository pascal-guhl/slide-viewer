import type { S3 } from '../storage.types.ts';

export const HOST = '127.0.0.1';
export const BUCKET = 'bucket';
export const PREFIX = 'slides/';
/** All settings but the endpoint, which has another port every time. No real storage accepts them. */
export const SETTINGS = {
  S3_REGION: 'test',
  S3_BUCKET: BUCKET,
  S3_PREFIX: PREFIX,
  S3_ACCESS_KEY_ID: 'invented-key-id',
  S3_SECRET_ACCESS_KEY: 'invented-secret',
} as const;

/** Requests only carry a path, and URL needs a full address. */
export const ANY_HOST = 'http://storage';
/** What a request for a list has in its address. */
export const QUERY = { LIST: 'list-type', PREFIX: 'prefix', PAGE: 'continuation-token' } as const;
/** What S3 answers. Spelled out like in a test, so that a wrong number in the client shows up. */
export const S3_STATUS = {
  PARTIAL_CONTENT: 206,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  UNAVAILABLE: 503,
} as const;

/** For tests that need no slides. */
export const EMPTY_STORAGE: S3 = {
  folders: () => Promise.resolve([]),
  read: () => Promise.resolve(undefined),
};
