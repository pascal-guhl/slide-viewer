/** The settings of the storage, see .env.example. */
export const S3_SETTING = {
  BUCKET: 'S3_BUCKET',
  PREFIX: 'S3_PREFIX',
  ENDPOINT: 'S3_ENDPOINT',
  REGION: 'S3_REGION',
  ACCESS_KEY_ID: 'S3_ACCESS_KEY_ID',
  SECRET_ACCESS_KEY: 'S3_SECRET_ACCESS_KEY',
} as const;
/** On the server the keys are files, see compose.yaml. The names of these settings end like this. */
export const FILE_SUFFIX = '_FILE';

/** Stands between the folders of a path. */
export const DELIMITER = '/';
/** The storage is not from AWS and does not know the newer checksums. */
export const CHECKSUMS = 'WHEN_REQUIRED';
/** The answer to a request for a part of a file. */
export const PARTIAL_CONTENT = 206;

export const MAX_CONNECTIONS = 64;
export const TIME_LIMIT_MS = 5_000;
