import type { IncomingMessage, ServerResponse } from 'node:http';

export function text(bytes?: Uint8Array): string | undefined {
  return bytes && Buffer.from(bytes).toString();
}

/** The answer of a storage that has too much to do. The SDK asks again. */
export function busy(_: IncomingMessage, response: ServerResponse): void {
  response.writeHead(503).end('<Error><Code>ServiceUnavailable</Code></Error>');
}
