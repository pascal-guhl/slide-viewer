import type { RequestListener } from 'node:http';

export const text = (bytes?: Uint8Array): string | undefined =>
  bytes && Buffer.from(bytes).toString();

/** The answer of a storage that has too much to do. The SDK asks again. */
export const busy: RequestListener = (_, response) => {
  response.writeHead(503).end('<Error><Code>ServiceUnavailable</Code></Error>');
};
